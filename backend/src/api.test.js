'use strict';

jest.mock('./dsql', () => ({getPool: jest.fn()}));

const {getPool} = require('./dsql');
const {handler} = require('./api');

const requirement = {
  id: '00000000-0000-0000-0000-000000000001',
  public_id: 'REQ-00000000',
  category: 'Driver',
  name: 'Test Customer',
  mobile: '9876543210',
  location: 'Kolkata',
  requirement: 'Need a driver',
  quantity: '1 person',
  budget: null,
  description: 'Day shift',
  category_details: {vehicleType: 'Truck', licenseType: 'Transport'},
  status: 'NEW',
  created_at: new Date('2026-10-01T00:00:00.000Z'),
};

function createEvent(body) {
  return {
    rawPath: '/requirements',
    requestContext: {
      http: {method: 'POST'},
      authorizer: {jwt: {claims: {sub: 'customer-sub', name: 'Test Customer'}}},
    },
    body: JSON.stringify(body),
  };
}

beforeEach(() => {
  jest.clearAllMocks();
});

test('stores and returns category-specific requirement details', async () => {
  const client = {query: jest.fn(), release: jest.fn()};
  client.query
    .mockResolvedValueOnce({})
    .mockResolvedValueOnce({rows: [requirement]})
    .mockResolvedValueOnce({})
    .mockResolvedValueOnce({});
  const db = {
    query: jest.fn().mockResolvedValue({rowCount: 1, rows: []}),
    connect: jest.fn().mockResolvedValue(client),
  };
  getPool.mockResolvedValue(db);

  const response = await handler(createEvent({
    category: 'Driver',
    name: 'Test Customer',
    mobile: '9876543210',
    location: 'Kolkata',
    requirement: 'Need a driver',
    categoryDetails: {vehicleType: 'Truck', licenseType: 'Transport'},
  }));

  expect(response.statusCode).toBe(201);
  expect(JSON.parse(response.body).item.categoryDetails).toEqual(requirement.category_details);
  const insert = client.query.mock.calls.find(([sql]) => sql.includes('INSERT INTO requirements'));
  expect(insert[0]).toContain('category_details');
  expect(JSON.parse(insert[1][9])).toEqual(requirement.category_details);
});

test('rejects malformed category-specific details', async () => {
  const db = {
    query: jest.fn().mockResolvedValue({rowCount: 1, rows: []}),
    connect: jest.fn(),
  };
  getPool.mockResolvedValue(db);

  const response = await handler(createEvent({
    category: 'Driver',
    name: 'Test Customer',
    mobile: '9876543210',
    location: 'Kolkata',
    requirement: 'Need a driver',
    categoryDetails: ['not', 'an object'],
  }));

  expect(response.statusCode).toBe(400);
  expect(db.connect).not.toHaveBeenCalled();
});

test('saves profile name, contact mobile, and location', async () => {
  const updatedProfile = {
    name: 'Updated Customer',
    mobile: '9123456789',
    location: 'Howrah',
    is_admin: false,
  };
  const db = {
    query: jest.fn()
      .mockResolvedValueOnce({rowCount: 1, rows: []})
      .mockResolvedValueOnce({rowCount: 1, rows: [updatedProfile]}),
  };
  getPool.mockResolvedValue(db);

  const response = await handler({
    rawPath: '/me',
    requestContext: {
      http: {method: 'PUT'},
      authorizer: {jwt: {claims: {sub: 'customer-sub', name: 'Test Customer'}}},
    },
    body: JSON.stringify({name: 'Updated Customer', mobile: '+91 91234 56789', location: 'Howrah'}),
  });

  expect(response.statusCode).toBe(200);
  expect(JSON.parse(response.body)).toMatchObject({
    name: 'Updated Customer',
    mobile: '9123456789',
    location: 'Howrah',
    role: 'CUSTOMER',
  });
  expect(db.query.mock.calls[1][0]).toContain('mobile = COALESCE($4, mobile)');
  expect(db.query.mock.calls[1][1]).toEqual(['customer-sub', 'Updated Customer', 'Howrah', '9123456789']);
});
