'use strict';

const {getPool} = require('./dsql');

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
    errorName: error?.name,
    errorMessage: error?.message,
    errorCode: error?.code,
    errorDetail: error?.detail,
    errorHint: error?.hint,
    errorSeverity: error?.severity,
    errorWhere: error?.where,
    errorStack: error?.stack,
  };
}

const STATUSES = new Set([
  'NEW', 'CONTACTED', 'VERIFIED', 'SEARCHING', 'FOUND', 'CONNECTED',
  'DISCUSSION', 'CONFIRMED', 'COMPLETED', 'CANCELLED',
]);

function respond(statusCode, body) {
  return {statusCode, headers: {'content-type': 'application/json'}, body: JSON.stringify(body)};
}

function corsHeaders() {
  return {
    'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGIN || '*',
    'Access-Control-Allow-Headers': 'Content-Type,Authorization',
    'Access-Control-Allow-Methods': 'GET,POST,PUT,PATCH,OPTIONS',
  };
}

function parseBody(event) {
  try {
    return JSON.parse(event.body || '{}');
  } catch {
    throw Object.assign(new Error('Request body must be valid JSON.'), {statusCode: 400});
  }
}

function normalizeCategoryDetails(value) {
  if (value == null) return {};
  if (typeof value !== 'object' || Array.isArray(value)) {
    throw Object.assign(new Error('Category details must be an object.'), {statusCode: 400});
  }

  const entries = Object.entries(value);
  if (entries.length > 20) {
    throw Object.assign(new Error('Too many category-specific fields.'), {statusCode: 400});
  }

  const details = {};
  for (const [key, fieldValue] of entries) {
    if (!/^[A-Za-z][A-Za-z0-9_]{0,49}$/.test(key) || typeof fieldValue !== 'string') {
      throw Object.assign(new Error('Category details contain an invalid field.'), {statusCode: 400});
    }
    const trimmedValue = fieldValue.trim();
    if (trimmedValue) details[key] = trimmedValue.slice(0, 500);
  }
  return details;
}

function readCategoryDetails(value) {
  if (value && typeof value === 'object' && !Array.isArray(value)) return value;
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value);
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
    } catch {
      return {};
    }
  }
  return {};
}

function claimsFor(event) {
  return event.requestContext?.authorizer?.jwt?.claims || {};
}

function isAdmin(claims) {
  const groups = claims['cognito:groups'];
  if (Array.isArray(groups)) return groups.includes('Admin');
  const normalized = String(groups || '')
    .replaceAll('[', '')
    .replaceAll(']', '')
    .replaceAll('"', '')
    .replaceAll("'", '')
    .split(',')
    .map(value => value.trim());
  return normalized.includes('Admin');
}

function normalizeRequirement(row) {
  return {
    id: row.id,
    publicId: row.public_id || `REQ-${String(row.id).slice(0, 8).toUpperCase()}`,
    category: row.category,
    name: row.name,
    mobile: row.mobile,
    location: row.location,
    requirement: row.requirement,
    quantity: row.quantity,
    categoryDetails: readCategoryDetails(row.category_details),
    budget: row.budget === null ? null : Number(row.budget),
    description: row.description,
    status: row.status,
    createdAt: row.created_at,
    date: new Date(row.created_at).toLocaleDateString('en-IN', {day: '2-digit', month: 'short', year: 'numeric'}),
  };
}

async function ensureProfile(db, claims) {
  const subject = claims.sub;
  if (!subject) throw Object.assign(new Error('Sign in is required.'), {statusCode: 401});
  const name = String(claims.name || claims.given_name || 'Dorkar User').slice(0, 120);
  const mobile = String(claims.phone_number || '').slice(0, 20);
  const admin = isAdmin(claims);
  await db.query(
    `INSERT INTO users (cognito_sub, name, mobile, is_admin)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (cognito_sub) DO UPDATE SET
       name = CASE WHEN users.name = 'Dorkar User' THEN EXCLUDED.name ELSE users.name END,
       mobile = COALESCE(NULLIF(users.mobile, ''), EXCLUDED.mobile),
       is_admin = EXCLUDED.is_admin,
       updated_at = now()`,
    [subject, name, mobile, admin],
  );
  return subject;
}

async function getRequirement(db, id, owner) {
  const result = await db.query(
    'SELECT * FROM requirements WHERE id = $1 AND user_sub = $2 AND deleted_at IS NULL',
    [id, owner],
  );
  return result.rowCount ? normalizeRequirement(result.rows[0]) : null;
}

exports.handler = async event => {
  const method = event.requestContext?.http?.method || 'GET';
  if (method === 'OPTIONS') {
    return {statusCode: 204, headers: corsHeaders(), body: ''};
  }

  const path = event.rawPath || '/';
  const requestId = event.requestContext?.requestId || event.requestContext?.awsRequestId || 'unknown';
  let operation = 'request';
  let db;
  try {
    db = await getPool(requestId);
    const claims = claimsFor(event);
    operation = 'ensure_profile';
    const subject = await ensureProfile(db, claims);
    const pathParameters = event.pathParameters || {};

    if (path === '/me' && method === 'GET') {
      operation = 'get_profile';
      log('info', 'me_request_started', {requestId, method});
      const result = await db.query(
        'SELECT name, mobile, location, created_at, is_admin FROM users WHERE cognito_sub = $1', [subject],
      );
      if (!result.rows[0]) {
        log('error', 'me_profile_missing_after_upsert', {requestId, method});
        return respond(500, {error: 'Profile could not be loaded.'});
      }
      log('info', 'me_request_succeeded', {requestId, method, database: 'connected'});
      return respond(200, {...result.rows[0], role: result.rows[0].is_admin ? 'ADMIN' : 'CUSTOMER'});
    }

    if (path === '/me' && method === 'PUT') {
      const body = parseBody(event);
      const name = typeof body.name === 'string' ? body.name.trim().slice(0, 120) : '';
      const location = typeof body.location === 'string' ? body.location.trim().slice(0, 200) : '';
      const rawMobile = typeof body.mobile === 'string' ? body.mobile.replace(/\D/g, '') : null;
      if (rawMobile && !/^\d{10}$/.test(rawMobile) && !/^91\d{10}$/.test(rawMobile)) {
        return respond(400, {error: 'Mobile number must contain 10 digits.'});
      }
      const mobile = rawMobile === null ? null : rawMobile.slice(-10);
      if (!name) return respond(400, {error: 'Name is required.'});
      const result = await db.query(
        `UPDATE users SET name = $2, location = $3,
           mobile = COALESCE($4, mobile), updated_at = now()
         WHERE cognito_sub = $1 RETURNING name, mobile, location, created_at, is_admin`,
        [subject, name, location, mobile],
      );
      return respond(200, {...result.rows[0], role: result.rows[0].is_admin ? 'ADMIN' : 'CUSTOMER'});
    }

    if (path === '/requirements' && method === 'GET') {
      const result = await db.query(
        `SELECT * FROM requirements WHERE user_sub = $1 AND deleted_at IS NULL
         ORDER BY created_at DESC LIMIT 100`, [subject],
      );
      return respond(200, {items: result.rows.map(normalizeRequirement)});
    }

    if (path === '/requirements' && method === 'POST') {
      const body = parseBody(event);
      const category = String(body.category || 'অন্যান্য').trim().slice(0, 100);
      const requirement = String(body.requirement || '').trim().slice(0, 1000);
      const location = String(body.location || '').trim().slice(0, 200);
      const name = String(body.name || claims.name || '').trim().slice(0, 120);
      const mobile = String(body.mobile || claims.phone_number || '').replace(/\D/g, '').slice(-10);
      const quantity = String(body.quantity || '').trim().slice(0, 100);
      const description = String(body.description || '').trim().slice(0, 3000);
      const categoryDetails = normalizeCategoryDetails(body.categoryDetails);
      const budget = body.budget === '' || body.budget == null ? null : Number(String(body.budget).replace(/[^\d.]/g, ''));
      if (!name || !/^\d{10}$/.test(mobile) || !location || !requirement) {
        return respond(400, {error: 'Name, valid 10-digit mobile, location, and requirement are required.'});
      }
      if (budget !== null && (!Number.isFinite(budget) || budget < 0 || budget > 999999999)) {
        return respond(400, {error: 'Budget must be a valid positive amount.'});
      }
      const client = await db.connect();
      try {
        await client.query('BEGIN');
        const result = await client.query(
          `INSERT INTO requirements
             (user_sub, category, name, mobile, location, requirement, quantity, budget, description, category_details)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10::jsonb) RETURNING *`,
          [subject, category, name, mobile, location, requirement, quantity, budget, description, JSON.stringify(categoryDetails)],
        );
        await client.query(
          `INSERT INTO notifications (user_sub, requirement_id, title, message, status)
           VALUES ($1,$2,$3,$4,$5)`,
          [subject, result.rows[0].id, 'Requirement Submitted', 'Your requirement was submitted successfully.', 'NEW'],
        );
        await client.query('COMMIT');
        return respond(201, {item: normalizeRequirement(result.rows[0])});
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      } finally {
        client.release();
      }
    }

    if ((path === '/admin/requirements' || path === '/admin/stats') && !isAdmin(claims)) {
      return respond(403, {error: 'Administrator access is required.'});
    }

    if (path === '/admin/requirements' && method === 'GET') {
      const status = event.queryStringParameters?.status;
      if (status && !STATUSES.has(status.toUpperCase())) {
        return respond(400, {error: 'Invalid status filter.'});
      }
      const result = status
        ? await db.query(
          'SELECT * FROM requirements WHERE deleted_at IS NULL AND status = $1 ORDER BY created_at DESC',
          [status.toUpperCase()],
        )
        : await db.query('SELECT * FROM requirements WHERE deleted_at IS NULL ORDER BY created_at DESC');
      return respond(200, {items: result.rows.map(normalizeRequirement)});
    }

    if (path === '/admin/stats' && method === 'GET') {
      const result = await db.query(
        `SELECT
           (SELECT count(*)::int FROM requirements WHERE deleted_at IS NULL) AS total_requirements,
           (SELECT count(*)::int FROM requirements WHERE deleted_at IS NULL AND status = 'NEW') AS new_requirements,
           (SELECT count(*)::int FROM users WHERE is_admin = false) AS customer_count`,
      );
      return respond(200, result.rows[0]);
    }

    const isRequirementDetailRoute = /^\/requirements\/[^/]+$/.test(path);
    if (isRequirementDetailRoute && pathParameters.id) {
      const current = await getRequirement(db, pathParameters.id, subject);
      if (!current) return respond(404, {error: 'Requirement not found.'});
      if (method === 'GET') return respond(200, {item: current});
      if (method === 'PATCH') {
        const body = parseBody(event);
        if (body.status !== 'CANCELLED') return respond(400, {error: 'Only cancellation is available to customers.'});
        if (['COMPLETED', 'CANCELLED'].includes(current.status)) {
          return respond(409, {error: 'This requirement can no longer be cancelled.'});
        }
        const result = await db.query(
          `UPDATE requirements SET status = 'CANCELLED', updated_at = now()
           WHERE id = $1 AND user_sub = $2 RETURNING *`, [pathParameters.id, subject],
        );
        return respond(200, {item: normalizeRequirement(result.rows[0])});
      }
    }

    if (path.endsWith('/status') && pathParameters.id && method === 'PATCH') {
      if (!isAdmin(claims)) return respond(403, {error: 'Administrator access is required.'});
      const body = parseBody(event);
      const status = String(body.status || '').toUpperCase();
      if (!STATUSES.has(status)) return respond(400, {error: 'Invalid requirement status.'});
      const client = await db.connect();
      try {
        await client.query('BEGIN');
        const result = await client.query(
          `UPDATE requirements SET status = $2, updated_at = now()
           WHERE id = $1 AND deleted_at IS NULL RETURNING *`, [pathParameters.id, status],
        );
        if (!result.rowCount) {
          await client.query('ROLLBACK');
          return respond(404, {error: 'Requirement not found.'});
        }
        await client.query(
          `INSERT INTO notifications (user_sub, requirement_id, title, message, status)
           VALUES ($1,$2,$3,$4,$5)`,
          [result.rows[0].user_sub, result.rows[0].id, 'Requirement update', `Your requirement status changed to ${status}.`, status],
        );
        await client.query('COMMIT');
        return respond(200, {item: normalizeRequirement(result.rows[0])});
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      } finally {
        client.release();
      }
    }

    if (path === '/notifications' && method === 'GET') {
      const result = await db.query(
        `SELECT id, requirement_id, title, message, status, is_read, created_at
         FROM notifications WHERE user_sub = $1 ORDER BY created_at DESC LIMIT 100`, [subject],
      );
      return respond(200, {items: result.rows.map(row => ({
        id: row.id,
        requirementId: row.requirement_id,
        title: row.title,
        message: row.message,
        status: row.status,
        read: row.is_read,
        createdAt: row.created_at,
      }))});
    }

    if (path.endsWith('/read-all') && method === 'POST') {
      await db.query('UPDATE notifications SET is_read = true WHERE user_sub = $1', [subject]);
      return respond(200, {message: 'Notifications marked as read.'});
    }

    if (pathParameters.id && path.endsWith('/read') && method === 'PATCH') {
      const result = await db.query(
        `UPDATE notifications SET is_read = true WHERE id = $1 AND user_sub = $2 RETURNING id`,
        [pathParameters.id, subject],
      );
      return result.rowCount ? respond(200, {id: result.rows[0].id, read: true}) : respond(404, {error: 'Notification not found.'});
    }

    return respond(404, {error: 'Route not found.'});
  } catch (error) {
    if (error.statusCode) return respond(error.statusCode, {error: error.message});
    log('error', 'api_request_failed', {
      requestId,
      method,
      path,
      operation,
      ...errorDetails(error),
    });
    return respond(500, {error: 'The request could not be completed.'});
  }
};
