'use strict';

jest.mock('../dsql', () => ({getPool: jest.fn()}));

const {getPool} = require('../dsql');
const {handler} = require('./handler');

function exportEvent(month = '2026-12') {
  return {
    rawPath: '/pig/export',
    queryStringParameters: {month},
    requestContext: {
      http: {method: 'GET'},
      requestId: 'pig-export-test',
      authorizer: {jwt: {claims: {sub: 'admin-sub', 'cognito:groups': ['Admin']}}},
    },
  };
}

beforeEach(() => jest.clearAllMocks());

test('exports the selected admin month with stable headers for empty sheets', async () => {
  const db = {query: jest.fn()
    .mockResolvedValueOnce({rows: [{category: 'Feed', amount: '125.50', expense_date: '2026-12-02', vendor: null, payment_method: 'UPI', notes: null}]})
    .mockResolvedValueOnce({rows: []})
    .mockResolvedValueOnce({rows: [{partner_name: 'Bakul', amount: '500', contribution_date: '2026-12-04', notes: ''}]})};
  getPool.mockResolvedValue(db);

  const response = await handler(exportEvent());

  expect(response.statusCode).toBe(200);
  expect(db.query).toHaveBeenCalledTimes(3);
  for (const [sql, values] of db.query.mock.calls) {
    expect(sql).toContain('user_sub = $1');
    expect(values).toEqual(['admin-sub', '2026-12-01', '2027-01-01']);
  }
  expect(JSON.parse(response.body)).toEqual({
    filename: 'pig-farm-ledger-2026-12.xlsx',
    headers: {
      Expenses: ['Date', 'Category', 'Amount', 'Vendor', 'Payment method', 'Notes'],
      Income: ['Date', 'Source', 'Amount', 'Buyer', 'Notes'],
      'Partner investments': ['Date', 'Partner', 'Amount', 'Notes'],
    },
    sheets: {
      Expenses: [{Date: '2026-12-02', Category: 'Feed', Amount: 125.5, Vendor: '', 'Payment method': 'UPI', Notes: ''}],
      Income: [],
      'Partner investments': [{Date: '2026-12-04', Partner: 'Bakul', Amount: 500, Notes: ''}],
    },
  });
});

test('rejects an invalid month before querying the database', async () => {
  const response = await handler(exportEvent('2026-13'));

  expect(response.statusCode).toBe(400);
  expect(getPool).not.toHaveBeenCalled();
});
