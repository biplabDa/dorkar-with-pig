'use strict';

const {getPool} = require('../dsql');

const DEFAULT_EXPENSE_CATEGORIES = [
  'Feed', 'Piglets', 'Veterinary', 'Medicine', 'Labor', 'Utilities',
  'Equipment', 'Transport', 'Maintenance', 'Other',
];
const PAYMENT_METHODS = new Set(['Cash', 'UPI', 'Bank', 'Card', 'Other']);
const INCOME_SOURCES = new Set(['Pig sale', 'Manure', 'Breeding', 'Other']);

function respond(statusCode, body) {
  return {
    statusCode,
    headers: {
      'content-type': 'application/json',
      'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGIN || '*',
      'Access-Control-Allow-Headers': 'Content-Type,Authorization',
      'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
    },
    body: JSON.stringify(body),
  };
}

function claimsFor(event) {
  return event.requestContext?.authorizer?.jwt?.claims || {};
}

function isAdmin(claims) {
  const groups = claims['cognito:groups'];
  const values = Array.isArray(groups) ? groups : String(groups || '')
    .replaceAll('[', '')
    .replaceAll(']', '')
    .replaceAll('"', '')
    .replaceAll("'", '')
    .split(',')
    .map(value => value.trim());
  return values.includes('Admin');
}

function parseBody(event) {
  try {
    return JSON.parse(event.body || '{}');
  } catch {
    throw Object.assign(new Error('Request body must be valid JSON.'), {statusCode: 400});
  }
}

function validDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function expenseInput(body) {
  const category = typeof body.category === 'string' ? body.category.trim() : '';
  const amount = Number(body.amount);
  const expenseDate = body.expenseDate;
  const vendor = typeof body.vendor === 'string' ? body.vendor.trim() : '';
  const notes = typeof body.notes === 'string' ? body.notes.trim() : '';
  const paymentMethod = typeof body.paymentMethod === 'string' ? body.paymentMethod : '';

  if (!category || category.length > 24) throw Object.assign(new Error('Choose an expense category of up to 24 characters.'), {statusCode: 400});
  if (!Number.isFinite(amount) || amount <= 0 || amount > 999999999 || Math.round(amount * 100) !== amount * 100) {
    throw Object.assign(new Error('Amount must be a positive value with up to two decimal places.'), {statusCode: 400});
  }
  if (!validDate(expenseDate)) {
    throw Object.assign(new Error('Expense date must be a valid YYYY-MM-DD date.'), {statusCode: 400});
  }
  if (vendor.length > 120 || notes.length > 1000 || !PAYMENT_METHODS.has(paymentMethod)) {
    throw Object.assign(new Error('Vendor, notes, or payment method is invalid.'), {statusCode: 400});
  }
  return {category, amount, expenseDate, vendor, paymentMethod, notes};
}

function expenseCategoryInput(body) {
  const name = typeof body.name === 'string' ? body.name.trim().replace(/\s+/g, ' ') : '';
  if (!name || name.length > 24) {
    throw Object.assign(new Error('Category name is required and must be 24 characters or fewer.'), {statusCode: 400});
  }
  return name;
}

async function ensureDefaultExpenseCategories(db, owner) {
  for (const name of DEFAULT_EXPENSE_CATEGORIES) {
    await db.query(
      'INSERT INTO pig_expense_categories (user_sub, name) VALUES ($1, $2) ON CONFLICT (user_sub, name) DO NOTHING',
      [owner, name],
    );
  }
}

async function requireExpenseCategory(db, owner, name) {
  const result = await db.query(
    'SELECT id FROM pig_expense_categories WHERE user_sub = $1 AND name = $2 AND is_active = true LIMIT 1',
    [owner, name],
  );
  if (!result.rowCount) throw Object.assign(new Error('Choose an active expense category.'), {statusCode: 400});
}

function normalizeExpense(row) {
  return {
    id: row.id,
    category: row.category,
    amount: Number(row.amount),
    expenseDate: row.expense_date instanceof Date
      ? row.expense_date.toISOString().slice(0, 10)
      : String(row.expense_date).slice(0, 10),
    vendor: row.vendor,
    paymentMethod: row.payment_method,
    notes: row.notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function incomeInput(body) {
  const source = typeof body.source === 'string' ? body.source.trim() : '';
  const amount = Number(body.amount);
  const incomeDate = body.incomeDate;
  const buyer = typeof body.buyer === 'string' ? body.buyer.trim() : '';
  const notes = typeof body.notes === 'string' ? body.notes.trim() : '';
  if (!INCOME_SOURCES.has(source)) throw Object.assign(new Error('Choose a valid income source.'), {statusCode: 400});
  if (!Number.isFinite(amount) || amount <= 0 || amount > 999999999 || Math.round(amount * 100) !== amount * 100) throw Object.assign(new Error('Amount must be positive with up to two decimal places.'), {statusCode: 400});
  if (!validDate(incomeDate) || buyer.length > 120 || notes.length > 1000) throw Object.assign(new Error('Income date, buyer, or notes are invalid.'), {statusCode: 400});
  return {source, amount, incomeDate, buyer, notes};
}

function normalizeIncome(row) {
  return {id: row.id, source: row.source, amount: Number(row.amount), incomeDate: row.income_date instanceof Date ? row.income_date.toISOString().slice(0, 10) : String(row.income_date).slice(0, 10), buyer: row.buyer, notes: row.notes, createdAt: row.created_at, updatedAt: row.updated_at};
}

function investmentInput(body) {
  const partnerName = typeof body.partnerName === 'string' ? body.partnerName.trim() : '';
  const amount = Number(body.amount);
  const contributionDate = body.contributionDate;
  const notes = typeof body.notes === 'string' ? body.notes.trim() : '';
  if (!partnerName || partnerName.length > 120) throw Object.assign(new Error('Partner name is required (up to 120 characters).'), {statusCode: 400});
  if (!Number.isFinite(amount) || amount <= 0 || amount > 999999999 || Math.round(amount * 100) !== amount * 100) throw Object.assign(new Error('Amount must be positive with up to two decimal places.'), {statusCode: 400});
  if (!validDate(contributionDate) || notes.length > 1000) throw Object.assign(new Error('Contribution date or notes are invalid.'), {statusCode: 400});
  return {partnerName, amount, contributionDate, notes};
}

function normalizeInvestment(row) {
  return {id: row.id, partnerName: row.partner_name, amount: Number(row.amount), contributionDate: row.contribution_date instanceof Date ? row.contribution_date.toISOString().slice(0, 10) : String(row.contribution_date).slice(0, 10), notes: row.notes, createdAt: row.created_at, updatedAt: row.updated_at};
}

function csvDate(value) {
  return value instanceof Date ? value.toISOString().slice(0, 10) : String(value).slice(0, 10);
}

function validMonth(month) {
  return typeof month === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(month) && Number(month.slice(0, 4)) > 0;
}

function monthBounds(month) {
  const [year, monthNumber] = month.split('-').map(Number);
  const nextMonth = monthNumber === 12
    ? `${year + 1}-01-01`
    : `${year}-${String(monthNumber + 1).padStart(2, '0')}-01`;
  return [`${month}-01`, nextMonth];
}

const EXPORT_HEADERS = {
  Expenses: ['Date', 'Category', 'Amount', 'Vendor', 'Payment method', 'Notes'],
  Income: ['Date', 'Source', 'Amount', 'Buyer', 'Notes'],
  'Partner investments': ['Date', 'Partner', 'Amount', 'Notes'],
};

exports.handler = async event => {
  const method = event.requestContext?.http?.method || 'GET';
  if (method === 'OPTIONS') return respond(204, {});

  const claims = claimsFor(event);
  if (!claims.sub) return respond(401, {error: 'Sign in is required.'});
  if (!isAdmin(claims)) return respond(403, {error: 'Administrator access is required.'});

  const path = event.rawPath || '/';
  const owner = claims.sub;
  const pathParameters = event.pathParameters || {};
  if (path === '/pig/export' && method === 'GET' && !validMonth(event.queryStringParameters?.month)) {
    return respond(400, {error: 'Month must use YYYY-MM format.'});
  }

  try {
    const db = await getPool(event.requestContext?.requestId || 'pig-api');

    if (path === '/pig/export' && method === 'GET') {
      const month = event.queryStringParameters?.month;
      const [from, until] = monthBounds(month);
      const [expenses, income, investments] = await Promise.all([
        db.query('SELECT category, amount, expense_date, vendor, payment_method, notes FROM pig_expenses WHERE user_sub = $1 AND expense_date >= $2::date AND expense_date < $3::date ORDER BY expense_date ASC, created_at ASC', [owner, from, until]),
        db.query('SELECT source, amount, income_date, buyer, notes FROM pig_income WHERE user_sub = $1 AND income_date >= $2::date AND income_date < $3::date ORDER BY income_date ASC, created_at ASC', [owner, from, until]),
        db.query('SELECT partner_name, amount, contribution_date, notes FROM pig_investments WHERE user_sub = $1 AND contribution_date >= $2::date AND contribution_date < $3::date ORDER BY contribution_date ASC, created_at ASC', [owner, from, until]),
      ]);
      return respond(200, {
        filename: `pig-farm-ledger-${month}.xlsx`,
        headers: EXPORT_HEADERS,
        sheets: {
          Expenses: expenses.rows.map(row => ({Date: csvDate(row.expense_date), Category: row.category, Amount: Number(row.amount), Vendor: row.vendor || '', 'Payment method': row.payment_method, Notes: row.notes || ''})),
          Income: income.rows.map(row => ({Date: csvDate(row.income_date), Source: row.source, Amount: Number(row.amount), Buyer: row.buyer || '', Notes: row.notes || ''})),
          'Partner investments': investments.rows.map(row => ({Date: csvDate(row.contribution_date), Partner: row.partner_name, Amount: Number(row.amount), Notes: row.notes || ''})),
        },
      });
    }

    if (path === '/pig/categories' && method === 'GET') {
      await ensureDefaultExpenseCategories(db, owner);
      const result = await db.query(
        'SELECT id, name FROM pig_expense_categories WHERE user_sub = $1 AND is_active = true ORDER BY name ASC',
        [owner],
      );
      return respond(200, {items: result.rows.map(row => ({id: row.id, name: row.name}))});
    }

    if (path === '/pig/categories' && method === 'POST') {
      const name = expenseCategoryInput(parseBody(event));
      const existing = await db.query(
        'SELECT id, name, is_active FROM pig_expense_categories WHERE user_sub = $1 AND lower(name) = lower($2) LIMIT 1',
        [owner, name],
      );
      if (existing.rowCount && existing.rows[0].is_active) {
        return respond(409, {error: 'That expense category already exists.'});
      }
      if (existing.rowCount) {
        const result = await db.query(
          'UPDATE pig_expense_categories SET name = $3, is_active = true, updated_at = now() WHERE id = $1 AND user_sub = $2 RETURNING id, name',
          [existing.rows[0].id, owner, name],
        );
        return respond(200, {item: result.rows[0]});
      }
      const result = await db.query(
        'INSERT INTO pig_expense_categories (user_sub, name) VALUES ($1, $2) RETURNING id, name',
        [owner, name],
      );
      return respond(201, {item: result.rows[0]});
    }

    if (/^\/pig\/categories\/[^/]+$/.test(path) && pathParameters.id) {
      if (method === 'PUT') {
        const name = expenseCategoryInput(parseBody(event));
        const current = await db.query(
          'SELECT id, name FROM pig_expense_categories WHERE id = $1 AND user_sub = $2 AND is_active = true',
          [pathParameters.id, owner],
        );
        if (!current.rowCount) return respond(404, {error: 'Expense category not found.'});
        const duplicate = await db.query(
          'SELECT id FROM pig_expense_categories WHERE user_sub = $1 AND lower(name) = lower($2) AND id <> $3 LIMIT 1',
          [owner, name, pathParameters.id],
        );
        if (duplicate.rowCount) return respond(409, {error: 'That expense category already exists.'});
        const result = await db.query(
          'UPDATE pig_expense_categories SET name = $3, updated_at = now() WHERE id = $1 AND user_sub = $2 RETURNING id, name',
          [pathParameters.id, owner, name],
        );
        if (current.rows[0].name !== name) {
          await db.query(
            'UPDATE pig_expenses SET category = $3, updated_at = now() WHERE user_sub = $1 AND category = $2',
            [owner, current.rows[0].name, name],
          );
        }
        return respond(200, {item: result.rows[0]});
      }
      if (method === 'DELETE') {
        const current = await db.query(
          'SELECT id, name FROM pig_expense_categories WHERE id = $1 AND user_sub = $2 AND is_active = true',
          [pathParameters.id, owner],
        );
        if (!current.rowCount) return respond(404, {error: 'Expense category not found.'});
        const expenses = await db.query(
          'SELECT COUNT(*)::int AS count FROM pig_expenses WHERE user_sub = $1 AND category = $2',
          [owner, current.rows[0].name],
        );
        if (Number(expenses.rows[0].count) > 0) {
          return respond(409, {error: 'This category has expense records. Edit those records to another category before deleting it.'});
        }
        await db.query(
          'UPDATE pig_expense_categories SET is_active = false, updated_at = now() WHERE id = $1 AND user_sub = $2',
          [pathParameters.id, owner],
        );
        return respond(200, {id: pathParameters.id, deleted: true});
      }
    }

    if (path === '/pig/investments' && method === 'GET') {
      const month = event.queryStringParameters?.month;
      const search = String(event.queryStringParameters?.search || '').trim();
      const requestedLimit = Number(event.queryStringParameters?.limit || 30);
      const offset = Number(event.queryStringParameters?.offset || 0);
      if (month && !validMonth(month)) return respond(400, {error: 'Month must use YYYY-MM format.'});
      if (search.length > 120 || !Number.isInteger(requestedLimit) || requestedLimit < 1 || requestedLimit > 100 || !Number.isInteger(offset) || offset < 0 || offset > 10000000) return respond(400, {error: 'Search or pagination values are invalid.'});
      const conditions = ['user_sub = $1'];
      const values = [owner];
      if (month) {
        values.push(...monthBounds(month));
        conditions.push(`contribution_date >= $${values.length - 1}::date AND contribution_date < $${values.length}::date`);
      }
      if (search) {
        values.push(`%${search}%`);
        conditions.push(`(partner_name ILIKE $${values.length} OR notes ILIKE $${values.length})`);
      }
      const where = conditions.join(' AND ');
      const pageValues = [...values, requestedLimit, offset];
      const [entries, count, partners, totals] = await Promise.all([
        db.query(`SELECT id, partner_name, amount, contribution_date, notes, created_at, updated_at FROM pig_investments WHERE ${where} ORDER BY contribution_date DESC, created_at DESC, id DESC LIMIT $${pageValues.length - 1} OFFSET $${pageValues.length}`, pageValues),
        db.query(`SELECT COUNT(*)::int AS total FROM pig_investments WHERE ${where}`, values),
        db.query('SELECT partner_name, COALESCE(SUM(amount), 0) AS total, COUNT(*)::int AS count FROM pig_investments WHERE user_sub = $1 GROUP BY partner_name ORDER BY SUM(amount) DESC, partner_name ASC', [owner]),
        db.query('SELECT COALESCE(SUM(amount), 0) AS total, COUNT(*)::int AS count FROM pig_investments WHERE user_sub = $1', [owner]),
      ]);
      const total = Number(count.rows[0].total);
      const nextOffset = offset + entries.rows.length;
      return respond(200, {items: entries.rows.map(normalizeInvestment), total, offset, limit: requestedLimit, nextOffset, hasMore: nextOffset < total, partners: partners.rows.map(row => ({partnerName: row.partner_name, total: Number(row.total), count: Number(row.count)})), allTimeTotal: Number(totals.rows[0].total), allTimeCount: Number(totals.rows[0].count)});
    }

    if (path === '/pig/investments' && method === 'POST') {
      const input = investmentInput(parseBody(event));
      const result = await db.query('INSERT INTO pig_investments (user_sub, partner_name, amount, contribution_date, notes) VALUES ($1, $2, $3, $4, $5) RETURNING id, partner_name, amount, contribution_date, notes, created_at, updated_at', [owner, input.partnerName, input.amount, input.contributionDate, input.notes]);
      return respond(201, {item: normalizeInvestment(result.rows[0])});
    }

    if (/^\/pig\/investments\/[^/]+$/.test(path) && pathParameters.id) {
      if (method === 'PUT') {
        const input = investmentInput(parseBody(event));
        const result = await db.query('UPDATE pig_investments SET partner_name = $3, amount = $4, contribution_date = $5, notes = $6, updated_at = now() WHERE id = $1 AND user_sub = $2 RETURNING id, partner_name, amount, contribution_date, notes, created_at, updated_at', [pathParameters.id, owner, input.partnerName, input.amount, input.contributionDate, input.notes]);
        return result.rowCount ? respond(200, {item: normalizeInvestment(result.rows[0])}) : respond(404, {error: 'Investment contribution not found.'});
      }
      if (method === 'DELETE') {
        const result = await db.query('DELETE FROM pig_investments WHERE id = $1 AND user_sub = $2 RETURNING id', [pathParameters.id, owner]);
        return result.rowCount ? respond(200, {id: result.rows[0].id, deleted: true}) : respond(404, {error: 'Investment contribution not found.'});
      }
    }

    if (path === '/pig/expenses' && method === 'GET') {
      const month = event.queryStringParameters?.month;
      const search = String(event.queryStringParameters?.search || '').trim();
      const requestedLimit = Number(event.queryStringParameters?.limit || 30);
      const offset = Number(event.queryStringParameters?.offset || 0);
      if (month && !validMonth(month)) return respond(400, {error: 'Month must use YYYY-MM format.'});
      if (search.length > 120 || !Number.isInteger(requestedLimit) || requestedLimit < 1 || requestedLimit > 100 || !Number.isInteger(offset) || offset < 0 || offset > 10000000) return respond(400, {error: 'Search or pagination values are invalid.'});
      const conditions = ['user_sub = $1'];
      const values = [owner];
      if (month) {
        values.push(...monthBounds(month));
        conditions.push(`expense_date >= $${values.length - 1}::date AND expense_date < $${values.length}::date`);
      }
      if (search) {
        values.push(`%${search}%`);
        conditions.push(`(category ILIKE $${values.length} OR vendor ILIKE $${values.length} OR notes ILIKE $${values.length})`);
      }
      const where = conditions.join(' AND ');
      const pageValues = [...values, requestedLimit, offset];
      const [result, count] = await Promise.all([
        db.query(`SELECT id, category, amount, expense_date, vendor, payment_method, notes, created_at, updated_at FROM pig_expenses WHERE ${where} ORDER BY expense_date DESC, created_at DESC, id DESC LIMIT $${pageValues.length - 1} OFFSET $${pageValues.length}`, pageValues),
        db.query(`SELECT COUNT(*)::int AS total FROM pig_expenses WHERE ${where}`, values),
      ]);
      const total = Number(count.rows[0].total);
      const nextOffset = offset + result.rows.length;
      return respond(200, {items: result.rows.map(normalizeExpense), total, offset, limit: requestedLimit, nextOffset, hasMore: nextOffset < total});
    }

    if (path === '/pig/income' && method === 'GET') {
      const month = event.queryStringParameters?.month;
      const search = String(event.queryStringParameters?.search || '').trim();
      const requestedLimit = Number(event.queryStringParameters?.limit || 30);
      const offset = Number(event.queryStringParameters?.offset || 0);
      if (month && !validMonth(month)) return respond(400, {error: 'Month must use YYYY-MM format.'});
      if (search.length > 120 || !Number.isInteger(requestedLimit) || requestedLimit < 1 || requestedLimit > 100 || !Number.isInteger(offset) || offset < 0 || offset > 10000000) return respond(400, {error: 'Search or pagination values are invalid.'});
      const conditions = ['user_sub = $1'];
      const values = [owner];
      if (month) {
        values.push(...monthBounds(month));
        conditions.push(`income_date >= $${values.length - 1}::date AND income_date < $${values.length}::date`);
      }
      if (search) {
        values.push(`%${search}%`);
        conditions.push(`(source ILIKE $${values.length} OR buyer ILIKE $${values.length} OR notes ILIKE $${values.length})`);
      }
      const where = conditions.join(' AND ');
      const pageValues = [...values, requestedLimit, offset];
      const [result, count] = await Promise.all([
        db.query(`SELECT id, source, amount, income_date, buyer, notes, created_at, updated_at FROM pig_income WHERE ${where} ORDER BY income_date DESC, created_at DESC, id DESC LIMIT $${pageValues.length - 1} OFFSET $${pageValues.length}`, pageValues),
        db.query(`SELECT COUNT(*)::int AS total FROM pig_income WHERE ${where}`, values),
      ]);
      const total = Number(count.rows[0].total);
      const nextOffset = offset + result.rows.length;
      return respond(200, {items: result.rows.map(normalizeIncome), total, offset, limit: requestedLimit, nextOffset, hasMore: nextOffset < total});
    }

    if (path === '/pig/income' && method === 'POST') {
      const input = incomeInput(parseBody(event));
      const result = await db.query('INSERT INTO pig_income (user_sub, source, amount, income_date, buyer, notes) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id, source, amount, income_date, buyer, notes, created_at, updated_at', [owner, input.source, input.amount, input.incomeDate, input.buyer, input.notes]);
      return respond(201, {item: normalizeIncome(result.rows[0])});
    }

    if (/^\/pig\/income\/[^/]+$/.test(path) && pathParameters.id) {
      if (method === 'PUT') {
        const input = incomeInput(parseBody(event));
        const result = await db.query('UPDATE pig_income SET source = $3, amount = $4, income_date = $5, buyer = $6, notes = $7, updated_at = now() WHERE id = $1 AND user_sub = $2 RETURNING id, source, amount, income_date, buyer, notes, created_at, updated_at', [pathParameters.id, owner, input.source, input.amount, input.incomeDate, input.buyer, input.notes]);
        return result.rowCount ? respond(200, {item: normalizeIncome(result.rows[0])}) : respond(404, {error: 'Income entry not found.'});
      }
      if (method === 'DELETE') {
        const result = await db.query('DELETE FROM pig_income WHERE id = $1 AND user_sub = $2 RETURNING id', [pathParameters.id, owner]);
        return result.rowCount ? respond(200, {id: result.rows[0].id, deleted: true}) : respond(404, {error: 'Income entry not found.'});
      }
    }

    if (path === '/pig/expenses' && method === 'POST') {
      const input = expenseInput(parseBody(event));
      await requireExpenseCategory(db, owner, input.category);
      const result = await db.query(
        `INSERT INTO pig_expenses (user_sub, category, amount, expense_date, vendor, payment_method, notes)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING id, category, amount, expense_date, vendor, payment_method, notes, created_at, updated_at`,
        [owner, input.category, input.amount, input.expenseDate, input.vendor, input.paymentMethod, input.notes],
      );
      return respond(201, {item: normalizeExpense(result.rows[0])});
    }

    if (path === '/pig/summary' && method === 'GET') {
      const month = event.queryStringParameters?.month;
      if (!validMonth(month)) return respond(400, {error: 'Month must use YYYY-MM format.'});
      const bounds = monthBounds(month);
      const [monthTotals, allTimeTotals, categories, monthIncome, allIncome] = await Promise.all([
        db.query(
          `SELECT COALESCE(SUM(amount), 0) AS month_total, COUNT(*)::int AS month_count
           FROM pig_expenses WHERE user_sub = $1 AND expense_date >= $2::date AND expense_date < $3::date`, [owner, ...bounds],
        ),
        db.query(
          'SELECT COALESCE(SUM(amount), 0) AS all_time_total FROM pig_expenses WHERE user_sub = $1', [owner],
        ),
        db.query(
          `SELECT category, SUM(amount) AS total, COUNT(*)::int AS count
           FROM pig_expenses WHERE user_sub = $1 AND expense_date >= $2::date AND expense_date < $3::date
           GROUP BY category ORDER BY SUM(amount) DESC`, [owner, ...bounds],
        ),
        db.query('SELECT COALESCE(SUM(amount), 0) AS total, COUNT(*)::int AS count FROM pig_income WHERE user_sub = $1 AND income_date >= $2::date AND income_date < $3::date', [owner, ...bounds]),
        db.query('SELECT COALESCE(SUM(amount), 0) AS total FROM pig_income WHERE user_sub = $1', [owner]),
      ]);
      const totalsRow = monthTotals.rows[0];
      return respond(200, {
        month,
        monthTotal: Number(totalsRow.month_total),
        monthCount: Number(totalsRow.month_count),
        allTimeTotal: Number(allTimeTotals.rows[0].all_time_total),
        monthIncome: Number(monthIncome.rows[0].total),
        monthIncomeCount: Number(monthIncome.rows[0].count),
        allTimeIncome: Number(allIncome.rows[0].total),
        monthNet: Number(monthIncome.rows[0].total) - Number(totalsRow.month_total),
        allTimeNet: Number(allIncome.rows[0].total) - Number(allTimeTotals.rows[0].all_time_total),
        categories: categories.rows.map(row => ({category: row.category, total: Number(row.total), count: Number(row.count)})),
      });
    }

    if (/^\/pig\/expenses\/[^/]+$/.test(path) && pathParameters.id) {
      if (method === 'PUT') {
        const input = expenseInput(parseBody(event));
        await requireExpenseCategory(db, owner, input.category);
        const result = await db.query(
          `UPDATE pig_expenses SET category = $3, amount = $4, expense_date = $5,
             vendor = $6, payment_method = $7, notes = $8, updated_at = now()
           WHERE id = $1 AND user_sub = $2
           RETURNING id, category, amount, expense_date, vendor, payment_method, notes, created_at, updated_at`,
          [pathParameters.id, owner, input.category, input.amount, input.expenseDate, input.vendor, input.paymentMethod, input.notes],
        );
        return result.rowCount
          ? respond(200, {item: normalizeExpense(result.rows[0])})
          : respond(404, {error: 'Expense not found.'});
      }
      if (method === 'DELETE') {
        const result = await db.query('DELETE FROM pig_expenses WHERE id = $1 AND user_sub = $2 RETURNING id', [pathParameters.id, owner]);
        return result.rowCount ? respond(200, {id: result.rows[0].id, deleted: true}) : respond(404, {error: 'Expense not found.'});
      }
    }

    return respond(404, {error: 'Pig farm route not found.'});
  } catch (error) {
    if (error.statusCode) return respond(error.statusCode, {error: error.message});
    console.error(JSON.stringify({
      event: 'pig_api_request_failed',
      requestId: event.requestContext?.requestId,
      method,
      path,
      errorName: error?.name || 'UnknownError',
      errorCode: error?.code,
      errorMessage: error?.message,
    }));
    return respond(500, {error: 'The pig farm request could not be completed.'});
  }
};
