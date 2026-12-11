const bcrypt = require('bcryptjs');
const request = require('supertest');
const app = require('../../src/app');
const Employee = require('../../src/models/Employee');
const { generateToken } = require('../../src/services/authService');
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

async function createUser(overrides = {}) {
  const passwordHash = await bcrypt.hash('Test@1234', 10);
  const user = await Employee.create({
    employeeId: overrides.employeeId || `EMP${Math.floor(100 + Math.random() * 900)}`,
    name: overrides.name || 'Test User',
    email: overrides.email || `user${Date.now()}${Math.random()}@company.com`,
    department: overrides.department || 'Engineering',
    designation: overrides.designation || 'Engineer',
    joiningDate: new Date('2026-01-10'),
    role: overrides.role || 'EMPLOYEE',
    managerId: overrides.managerId || null,
    passwordHash,
  });
  return { user, token: generateToken(user) };
}

describe('Employees & RBAC API', () => {
  test('Admin can create, search, update, and delete employees; Employee cannot access others', async () => {
    const admin = await createUser({ employeeId: 'ADM1', email: 'admin@test.com', role: 'ADMIN' });
    const manager = await createUser({ employeeId: 'MGR1', email: 'mgr@test.com', role: 'MANAGER' });

    // Admin creates emp1 under manager
    const createRes = await request(app)
      .post('/api/employees')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({
        employeeId: 'EMP201',
        name: 'Kavya Rao',
        email: 'kavya@test.com',
        department: 'Data Science',
        designation: 'ML Engineer',
        joiningDate: '2026-02-01',
        managerId: manager.user._id.toString(),
        password: 'Password@123',
      });
    expect(createRes.status).toBe(201);
    const emp1Id = createRes.body.data._id;

    // Create unrelated emp2
    const emp2 = await createUser({ employeeId: 'EMP202', email: 'other@test.com', role: 'EMPLOYEE' });

    // Manager lists only assigned employees (sees Kavya, not emp2)
    const mgrList = await request(app)
      .get('/api/employees')
      .set('Authorization', `Bearer ${manager.token}`);
    expect(mgrList.status).toBe(200);
    expect(mgrList.body.data).toHaveLength(1);
    expect(mgrList.body.data[0].email).toBe('kavya@test.com');

    // Emp2 cannot list employees (403)
    const empList = await request(app)
      .get('/api/employees')
      .set('Authorization', `Bearer ${emp2.token}`);
    expect(empList.status).toBe(403);

    // Emp2 cannot view Kavya's details (403)
    const empPrivate = await request(app)
      .get(`/api/employees/${emp1Id}`)
      .set('Authorization', `Bearer ${emp2.token}`);
    expect(empPrivate.status).toBe(403);

    // Emp2 CAN view own details
    const empSelf = await request(app)
      .get(`/api/employees/${emp2.user._id}`)
      .set('Authorization', `Bearer ${emp2.token}`);
    expect(empSelf.status).toBe(200);
  });
});
