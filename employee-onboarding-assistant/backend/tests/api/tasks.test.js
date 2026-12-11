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

async function seedUsers() {
  const passwordHash = await bcrypt.hash('Test@1234', 10);
  const admin = await Employee.create({
    employeeId: 'ADM10',
    name: 'Admin User',
    email: 'admin10@test.com',
    department: 'HR',
    designation: 'HR Admin',
    joiningDate: new Date('2026-01-01'),
    role: 'ADMIN',
    passwordHash,
  });
  const emp = await Employee.create({
    employeeId: 'EMP10',
    name: 'Dev Patel',
    email: 'dev10@test.com',
    department: 'Engineering',
    designation: 'Developer',
    joiningDate: new Date('2026-02-01'),
    role: 'EMPLOYEE',
    passwordHash,
  });
  return {
    admin,
    adminToken: generateToken(admin),
    emp,
    empToken: generateToken(emp),
  };
}

describe('Checklists, Progress & Dashboard API', () => {
  test('assigns standard 8 tasks, updates status, and updates progress + dashboard', async () => {
    const { adminToken, emp, empToken } = await seedUsers();

    // Assign standard 8-task template
    const tplRes = await request(app)
      .post(`/api/tasks/template/${emp._id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(tplRes.status).toBe(201);
    expect(tplRes.body.data).toHaveLength(8);

    const firstTaskId = tplRes.body.data[0]._id;

    // Employee updates their own task status to COMPLETED
    const updRes = await request(app)
      .put(`/api/tasks/${firstTaskId}`)
      .set('Authorization', `Bearer ${empToken}`)
      .send({ status: 'COMPLETED' });
    expect(updRes.status).toBe(200);
    expect(updRes.body.data.status).toBe('COMPLETED');
    expect(updRes.body.data.completedAt).toBeTruthy();

    // Employee is forbidden from modifying task title
    const forbiddenEdit = await request(app)
      .put(`/api/tasks/${firstTaskId}`)
      .set('Authorization', `Bearer ${empToken}`)
      .send({ title: 'Hacked title' });
    expect(forbiddenEdit.status).toBe(403);

    // Progress endpoint reflects 1/8 = 13%
    const progRes = await request(app)
      .get(`/api/progress/${emp._id}`)
      .set('Authorization', `Bearer ${empToken}`);
    expect(progRes.status).toBe(200);
    expect(progRes.body.data.completedTasks).toBe(1);
    expect(progRes.body.data.totalTasks).toBe(8);
    expect(progRes.body.data.completionPercentage).toBe(13);

    // Dashboard returns live stats
    const dashRes = await request(app)
      .get('/api/dashboard')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(dashRes.status).toBe(200);
    expect(dashRes.body.data.summary.totalEmployees).toBe(2);
    expect(dashRes.body.data.summary.totalTasks).toBe(8);
    expect(dashRes.body.data.summary.completedTasks).toBe(1);
  });
});
