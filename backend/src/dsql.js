'use strict';

const {STSClient, GetCallerIdentityCommand} = require('@aws-sdk/client-sts');
const {AuroraDSQLPool} = require('@aws/aurora-dsql-node-postgres-connector');

let poolPromise;
const sts = new STSClient({region: process.env.AWS_REGION || process.env.DSQL_REGION || 'us-east-1'});

function log(level, event, details = {}) {
  const entry = JSON.stringify({
    timestamp: new Date().toISOString(),
    level,
    event,
    ...details,
  });
  if (level === 'error') console.error(entry);
  else console.log(entry);
}

function errorDetails(error) {
  return {
    errorName: error?.name || 'UnknownError',
    errorMessage: error?.message || String(error),
    ...(error?.code ? {errorCode: error.code} : {}),
    ...(error?.stack ? {errorStack: error.stack} : {}),
  };
}

function connectionErrorDetails(error) {
  return {
    ...errorDetails(error),
    ...(error?.severity ? {errorSeverity: error.severity} : {}),
    ...(error?.detail ? {errorDetail: error.detail} : {}),
    ...(error?.hint ? {errorHint: error.hint} : {}),
    ...(error?.where ? {errorWhere: error.where} : {}),
    ...(error?.routine ? {errorRoutine: error.routine} : {}),
    ...(error?.position ? {errorPosition: error.position} : {}),
  };
}

async function getPool(requestId) {
  if (!poolPromise) {
    poolPromise = (async () => {
      const endpoint = process.env.DSQL_ENDPOINT;
      const region = process.env.DSQL_REGION || 'us-east-1';
      const database = process.env.DATABASE_NAME || 'postgres';

      if (!endpoint) throw new Error('DSQL_ENDPOINT is required.');
      log('info', 'dsql_pool_initializing', {requestId, region, database, user: 'dorkar_app'});

      let callerIdentity = {};
      try {
        const identity = await sts.send(new GetCallerIdentityCommand({}));
        callerIdentity = {
          callerAccount: identity.Account,
          callerArn: identity.Arn,
          callerUserId: identity.UserId,
        };
        log('info', 'lambda_aws_identity', {
          requestId,
          ...callerIdentity,
        });
      } catch (error) {
        // Keep diagnostics from blocking the actual DSQL connection attempt.
        log('error', 'lambda_aws_identity_check_failed', {requestId, ...errorDetails(error)});
      }

      const pool = new AuroraDSQLPool({
        host: endpoint,
        region,
        database,
        user: 'admin',
        max: 2,
        idleTimeoutMillis: 10000,
        connectionTimeoutMillis: 10000,
      });

      try {
        await pool.query('SELECT 1');
        log('info', 'dsql_connection_established', {
          requestId,
          region,
          database,
          user: 'dorkar_app',
        });
        return pool;
      } catch (error) {
        log('error', 'dsql_connection_failed', {
          requestId,
          region,
          database,
          user: 'dorkar_app',
          ...callerIdentity,
          ...connectionErrorDetails(error),
        });
        await pool.end().catch(() => {});
        throw error;
      }
    })();
  }

  try {
    return await poolPromise;
  } catch (error) {
    poolPromise = undefined;
    throw error;
  }
}

module.exports = {getPool};
