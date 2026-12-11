const request = require('supertest');
const app = require('../../src/app');
const { connectTestDb, clearTestDb, closeTestDb } = require('../setupTestDb');

beforeAll(async () => {
  await connectTestDb();
});

afterEach(async () => {
  await clearTestDb();
});

afterAll(async () => {
  await closeTestDb();
});

describe('Health & Auth API', () => {
  test('GET /api/health returns 200', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  test('registers an employee, prevents duplicate registration, and logs in', async () => {
    const regRes = await request(app).post('/api/auth/register').send({
      employeeId: 'EMP010',
      name: 'Meera Krishnan',
      email: 'meera@company.com',
      department: 'Engineering',
      designation: 'Software Engineer',
      joiningDate: '2026-03-01',
      password: 'Password@123',
      role: 'ADMIN', // Should be ignored; public registration always forces EMPLOYEE
    });

    expect(regRes.status).toBe(201);
    expect(regRes.body.data.token).toBeTruthy();
    expect(regRes.body.data.user.role).toBe('EMPLOYEE');
    expect(regRes.body.data.user.passwordHash).toBeUndefined();

    // Duplicate email rejected
    const dupRes = await request(app).post('/api/auth/register').send({
      employeeId: 'EMP011',
      name: 'Duplicate',
      email: 'meera@company.com',
      department: 'Engineering',
      designation: 'Engineer',
      joiningDate: '2026-03-01',
      password: 'Password@123',
    });
    expect(dupRes.status).toBe(409);

    // Login succeeds
    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'meera@company.com',
      password: 'Password@123',
    });
    expect(loginRes.status).toBe(200);
    const token = loginRes.body.data.token;

    // Fetch profile with token
    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.email).toBe('meera@company.com');

    // Wrong password rejected
    const badLogin = await request(app).post('/api/auth/login').send({
      email: 'meera@company.com',
      password: 'WrongPassword',
    });
    expect(badLogin.status).toBe(401);
  });
});
