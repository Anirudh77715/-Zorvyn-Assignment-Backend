// ─── Integration Tests ──────────────────────────────────────────────────────
// Tests for auth, RBAC, CRUD, and dashboard endpoints.
// Run: npm test

const http = require('http');
const app = require('../src/app');

// ── Override DB for tests ───────────────────────────────────────────────────
// We re-use the existing database setup.  The seed script should have been run.
// For tests, we initialize the DB fresh.
require('dotenv').config();
const { initializeDatabase } = require('../src/config/database');
initializeDatabase();

let server;
let PORT;

// ── Helper: make HTTP request without any external library ──────────────────
function request(method, path, { body, token } = {}) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: PORT,
      path,
      method,
      headers: { 'Content-Type': 'application/json' }
    };

    if (token) options.headers['Authorization'] = `Bearer ${token}`;

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, body: JSON.parse(data) });
        } catch {
          resolve({ status: res.statusCode, body: data });
        }
      });
    });

    req.on('error', reject);
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

// ── Start / Stop ────────────────────────────────────────────────────────────
beforeAll((done) => {
  server = app.listen(0, () => {
    PORT = server.address().port;
    done();
  });
});

afterAll((done) => {
  server.close(done);
});

// ─────────────────────────────────────────────────────────────────────────────
//  AUTH TESTS
// ─────────────────────────────────────────────────────────────────────────────
describe('Auth', () => {
  test('POST /api/auth/register — creates a new user', async () => {
    const res = await request('POST', '/api/auth/register', {
      body: { username: 'testuser', email: 'test@example.com', password: 'password123' }
    });
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeDefined();
    expect(res.body.data.user.role).toBe('viewer');
  });

  test('POST /api/auth/register — rejects duplicate username', async () => {
    const res = await request('POST', '/api/auth/register', {
      body: { username: 'testuser', email: 'other@example.com', password: 'password123' }
    });
    expect(res.status).toBe(409);
  });

  test('POST /api/auth/register — rejects invalid input', async () => {
    const res = await request('POST', '/api/auth/register', {
      body: { username: 'ab', email: 'not-an-email', password: '12' }
    });
    expect(res.status).toBe(400);
    expect(res.body.error.details.length).toBeGreaterThan(0);
  });

  test('POST /api/auth/login — returns token for valid credentials', async () => {
    const res = await request('POST', '/api/auth/login', {
      body: { username: 'admin', password: 'admin123' }
    });
    expect(res.status).toBe(200);
    expect(res.body.data.token).toBeDefined();
  });

  test('POST /api/auth/login — rejects wrong password', async () => {
    const res = await request('POST', '/api/auth/login', {
      body: { username: 'admin', password: 'wrongpass' }
    });
    expect(res.status).toBe(401);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
//  RBAC TESTS
// ─────────────────────────────────────────────────────────────────────────────
describe('Role-Based Access Control', () => {
  let adminToken, viewerToken;

  beforeAll(async () => {
    // Login as admin
    const adminRes = await request('POST', '/api/auth/login', {
      body: { username: 'admin', password: 'admin123' }
    });
    adminToken = adminRes.body.data.token;

    // Register and use as viewer
    const viewerRes = await request('POST', '/api/auth/register', {
      body: { username: 'rbac_viewer', email: 'rbac_viewer@test.com', password: 'viewer123' }
    });
    viewerToken = viewerRes.body.data.token;
  });

  test('Viewer CANNOT create records', async () => {
    const res = await request('POST', '/api/records', {
      token: viewerToken,
      body: { amount: 100, type: 'income', category: 'Test', date: '2025-01-01' }
    });
    expect(res.status).toBe(403);
  });

  test('Viewer CANNOT list records', async () => {
    const res = await request('GET', '/api/records', { token: viewerToken });
    expect(res.status).toBe(403);
  });

  test('Viewer CAN view dashboard summary', async () => {
    const res = await request('GET', '/api/dashboard/summary', { token: viewerToken });
    expect(res.status).toBe(200);
  });

  test('Viewer CANNOT view category breakdown', async () => {
    const res = await request('GET', '/api/dashboard/category-breakdown', { token: viewerToken });
    expect(res.status).toBe(403);
  });

  test('Viewer CANNOT manage users', async () => {
    const res = await request('GET', '/api/users', { token: viewerToken });
    expect(res.status).toBe(403);
  });

  test('Admin CAN create records', async () => {
    const res = await request('POST', '/api/records', {
      token: adminToken,
      body: { amount: 500, type: 'income', category: 'Salary', date: '2025-06-15', description: 'Test record' }
    });
    expect(res.status).toBe(201);
    expect(res.body.data.amount).toBe(500);
  });

  test('Unauthenticated request is rejected', async () => {
    const res = await request('GET', '/api/records');
    expect(res.status).toBe(401);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
//  RECORDS CRUD TESTS
// ─────────────────────────────────────────────────────────────────────────────
describe('Records CRUD', () => {
  let adminToken;
  let recordId;

  beforeAll(async () => {
    const res = await request('POST', '/api/auth/login', {
      body: { username: 'admin', password: 'admin123' }
    });
    adminToken = res.body.data.token;
  });

  test('Create a record', async () => {
    const res = await request('POST', '/api/records', {
      token: adminToken,
      body: { amount: 1200, type: 'expense', category: 'Rent', date: '2025-03-01', description: 'March rent' }
    });
    expect(res.status).toBe(201);
    recordId = res.body.data.id;
  });

  test('Get record by ID', async () => {
    const res = await request('GET', `/api/records/${recordId}`, { token: adminToken });
    expect(res.status).toBe(200);
    expect(res.body.data.category).toBe('Rent');
  });

  test('Update a record', async () => {
    const res = await request('PUT', `/api/records/${recordId}`, {
      token: adminToken,
      body: { amount: 1300, description: 'Updated March rent' }
    });
    expect(res.status).toBe(200);
    expect(res.body.data.amount).toBe(1300);
  });

  test('List records with filters', async () => {
    const res = await request('GET', '/api/records?type=expense&category=Rent', { token: adminToken });
    expect(res.status).toBe(200);
    expect(res.body.data.records.length).toBeGreaterThan(0);
  });

  test('Soft-delete a record', async () => {
    const res = await request('DELETE', `/api/records/${recordId}`, { token: adminToken });
    expect(res.status).toBe(200);

    // Verify it's gone from normal queries
    const check = await request('GET', `/api/records/${recordId}`, { token: adminToken });
    expect(check.status).toBe(404);
  });

  test('Reject invalid record creation', async () => {
    const res = await request('POST', '/api/records', {
      token: adminToken,
      body: { amount: -5, type: 'invalid', category: '', date: 'not-a-date' }
    });
    expect(res.status).toBe(400);
    expect(res.body.error.details.length).toBeGreaterThan(0);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
//  DASHBOARD TESTS
// ─────────────────────────────────────────────────────────────────────────────
describe('Dashboard', () => {
  let adminToken;

  beforeAll(async () => {
    const res = await request('POST', '/api/auth/login', {
      body: { username: 'admin', password: 'admin123' }
    });
    adminToken = res.body.data.token;
  });

  test('GET /api/dashboard/summary', async () => {
    const res = await request('GET', '/api/dashboard/summary', { token: adminToken });
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveProperty('total_income');
    expect(res.body.data).toHaveProperty('total_expenses');
    expect(res.body.data).toHaveProperty('net_balance');
  });

  test('GET /api/dashboard/category-breakdown', async () => {
    const res = await request('GET', '/api/dashboard/category-breakdown', { token: adminToken });
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
  });

  test('GET /api/dashboard/trends', async () => {
    const res = await request('GET', '/api/dashboard/trends', { token: adminToken });
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
  });

  test('GET /api/dashboard/recent-activity', async () => {
    const res = await request('GET', '/api/dashboard/recent-activity?limit=5', { token: adminToken });
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data.length).toBeLessThanOrEqual(5);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
//  MISC TESTS
// ─────────────────────────────────────────────────────────────────────────────
describe('Misc', () => {
  test('Health check', async () => {
    const res = await request('GET', '/api/health');
    expect(res.status).toBe(200);
    expect(res.body.message).toContain('running');
  });

  test('404 for unknown routes', async () => {
    const res = await request('GET', '/api/nonexistent');
    expect(res.status).toBe(404);
  });
});
