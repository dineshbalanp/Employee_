const bcrypt = require('bcryptjs');
const request = require('supertest');
const app = require('../../src/app');
const Employee = require('../../src/models/Employee');
const Resource = require('../../src/models/Resource');
const DocumentChunk = require('../../src/models/DocumentChunk');
const embeddingService = require('../../src/services/embeddingService');
const geminiService = require('../../src/services/geminiService');
const { generateToken } = require('../../src/services/authService');
const { connectTestDb, clearTestDb, closeTestDb } = require('../setupTestDb');

beforeAll(async () => {
  await connectTestDb();
});

afterEach(async () => {
  jest.restoreAllMocks();
  await clearTestDb();
});

afterAll(async () => {
  await closeTestDb();
});

async function seedAdminAndEmployee() {
  const passwordHash = await bcrypt.hash('Test@1234', 10);
  const admin = await Employee.create({
    employeeId: 'ADM99',
    name: 'HR Admin',
    email: 'hradmin@test.com',
    department: 'HR',
    designation: 'HR Lead',
    joiningDate: new Date('2026-01-01'),
    role: 'ADMIN',
    passwordHash,
  });
  const emp = await Employee.create({
    employeeId: 'EMP99',
    name: 'Ananya',
    email: 'ananya@test.com',
    department: 'Design',
    designation: 'UX Designer',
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

describe('Resources, RAG AI Assistant & Question History API', () => {
  test('rejects non-PDF uploads and blocks employees from uploading resources', async () => {
    const { adminToken, empToken } = await seedAdminAndEmployee();

    // Employee forbidden from uploading
    const empUpload = await request(app)
      .post('/api/resources')
      .set('Authorization', `Bearer ${empToken}`)
      .field('title', 'Test')
      .field('category', 'HR Policies')
      .attach('file', Buffer.from('%PDF-1.4 dummy'), 'test.pdf');
    expect(empUpload.status).toBe(403);

    // Admin uploading .txt rejected
    const badFile = await request(app)
      .post('/api/resources')
      .set('Authorization', `Bearer ${adminToken}`)
      .field('title', 'Bad File')
      .field('category', 'HR Policies')
      .attach('file', Buffer.from('plain text'), 'notes.txt');
    expect(badFile.status).toBe(400);
  });

  test('returns explicit fallback when no document context exists, and grounded answer + references when chunks match', async () => {
    const { admin, empToken, adminToken } = await seedAdminAndEmployee();

    // 1. No indexed chunks -> must NOT call Gemini, returns explicit fallback
    const genSpy = jest.spyOn(geminiService, 'generateGroundedAnswer');
    const noDocRes = await request(app)
      .post('/api/ai/ask')
      .set('Authorization', `Bearer ${empToken}`)
      .send({ question: 'How many casual leaves are available?' });

    expect(noDocRes.status).toBe(200);
    expect(genSpy).not.toHaveBeenCalled();
    expect(noDocRes.body.data.assistantMessage.content).toContain(
      'do not contain enough information'
    );
    expect(noDocRes.body.data.assistantMessage.sourceReferences).toEqual([]);

    // 2. Seed a Resource and DocumentChunk and mock embedding + Gemini response
    const resource = await Resource.create({
      title: 'Leave Policy 2026',
      category: 'Leave Policies',
      filename: 'leave-policy.pdf',
      originalName: 'leave-policy.pdf',
      filePath: 'leave-policy.pdf',
      fileSize: 2048,
      mimeType: 'application/pdf',
      uploadedBy: admin._id,
      processingStatus: 'COMPLETED',
      pageCount: 5,
      chunkCount: 1,
    });

    await DocumentChunk.create({
      resourceId: resource._id,
      pageNumber: 3,
      chunkIndex: 0,
      text: 'Full-time employees are entitled to 12 casual leaves per calendar year.',
      embedding: [0.9, 0.1, 0.0],
    });

    jest.spyOn(embeddingService, 'embedQuery').mockResolvedValue([0.9, 0.1, 0.0]);
    genSpy.mockResolvedValue(
      'Employees are entitled to 12 casual leaves per calendar year (Leave Policy 2026, Page 3).'
    );

    const ragRes = await request(app)
      .post('/api/ai/ask')
      .set('Authorization', `Bearer ${empToken}`)
      .send({ question: 'How many casual leaves are available?' });

    expect(ragRes.status).toBe(200);
    expect(ragRes.body.data.assistantMessage.content).toContain('12 casual leaves');
    expect(ragRes.body.data.assistantMessage.sourceReferences).toHaveLength(1);
    expect(ragRes.body.data.assistantMessage.sourceReferences[0]).toMatchObject({
      resourceTitle: 'Leave Policy 2026',
      pageNumber: 3,
    });

    const convId = ragRes.body.data.conversationId;

    // Conversation appears in employee's own history, NOT admin's history
    const empHist = await request(app)
      .get('/api/conversations')
      .set('Authorization', `Bearer ${empToken}`);
    expect(empHist.status).toBe(200);
    expect(empHist.body.data.length).toBeGreaterThanOrEqual(1);

    const adminViewEmpConv = await request(app)
      .get(`/api/conversations/${convId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminViewEmpConv.status).toBe(403);
  });
});
