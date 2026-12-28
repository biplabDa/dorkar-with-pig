'use strict';

const fs = require('node:fs');
const path = require('node:path');
const https = require('node:https');
const {Buffer} = require('node:buffer');
const {AuroraDSQLPool} = require('@aws/aurora-dsql-node-postgres-connector');

function sendCloudFormationResponse(event, context, status, reason, physicalResourceId) {
  const response = JSON.stringify({
    Status: status,
    Reason: reason || `See CloudWatch log stream: ${context.logStreamName}`,
    PhysicalResourceId: physicalResourceId || context.logStreamName,
    StackId: event.StackId,
    RequestId: event.RequestId,
    LogicalResourceId: event.LogicalResourceId,
    NoEcho: false,
    Data: {SchemaVersion: '1'},
  });
  const destination = new URL(event.ResponseURL);
  return new Promise((resolve, reject) => {
    const request = https.request({
      hostname: destination.hostname,
      path: `${destination.pathname}${destination.search}`,
      method: 'PUT',
      headers: {'content-type': '', 'content-length': Buffer.byteLength(response)},
    }, result => {
      result.resume();
      result.on('end', resolve);
    });
    request.on('error', reject);
    request.write(response);
    request.end();
  });
}

async function applySchema(properties) {
  const pool = new AuroraDSQLPool({
    host: properties.DsqlEndpoint,
    region: process.env.DSQL_REGION || 'us-east-1',
    database: properties.DatabaseName || 'postgres',
    user: 'admin',
    max: 1,
    connectionTimeoutMillis: 5000,
  });
  try {
    const statements = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8')
      .split(';')
      .map(statement => statement.trim())
      .filter(Boolean);
    for (const statement of statements) {
      const result = await pool.query(statement);
      const jobId = result.rows?.[0]?.job_id;
      if (/^CREATE\s+(?:UNIQUE\s+)?INDEX\s+ASYNC\b/i.test(statement) && jobId) {
        const completed = await pool.query('SELECT sys.wait_for_job($1) AS completed', [jobId]);
        if (completed.rows[0]?.completed !== true) {
          throw new Error(`Aurora DSQL index job ${jobId} did not complete successfully.`);
        }
      }
    }

    const role = await pool.query("SELECT 1 FROM pg_roles WHERE rolname = 'dorkar_app'");
    if (!role.rowCount) await pool.query('CREATE ROLE dorkar_app WITH LOGIN');

    const roleArn = properties.ApiDatabaseRoleArn.replaceAll("'", "''");
    const mapping = await pool.query(
      'SELECT 1 FROM sys.iam_pg_role_mappings WHERE pg_role_name = $1 AND arn = $2',
      ['dorkar_app', properties.ApiDatabaseRoleArn],
    );
    if (!mapping.rowCount) {
      await pool.query(`AWS IAM GRANT dorkar_app TO '${roleArn}'`);
    }

    await pool.query('GRANT USAGE ON SCHEMA public TO dorkar_app');
    await pool.query('GRANT SELECT, INSERT, UPDATE ON ALL TABLES IN SCHEMA public TO dorkar_app');
    await pool.query('GRANT DELETE ON pig_expenses TO dorkar_app');
    await pool.query('GRANT DELETE ON pig_income TO dorkar_app');
    await pool.query('GRANT DELETE ON pig_investments TO dorkar_app');
  } finally {
    await pool.end();
  }
}

exports.handler = async (event, context) => {
  const physicalResourceId = event.PhysicalResourceId || 'dorkar-postgres-schema-v1';
  try {
    if (event.RequestType !== 'Delete') {
      let lastError;
      for (let attempt = 0; attempt < 12; attempt += 1) {
        try {
          await applySchema(event.ResourceProperties);
          lastError = null;
          break;
        } catch (error) {
          lastError = error;
          await new Promise(resolve => setTimeout(resolve, 5000));
        }
      }
      if (lastError) throw lastError;
    }
    await sendCloudFormationResponse(event, context, 'SUCCESS', undefined, physicalResourceId);
  } catch (error) {
    console.error('Database schema migration failed:', error.name || 'UnknownError');
    await sendCloudFormationResponse(event, context, 'FAILED', error.message, physicalResourceId);
  }
};
