/**
 * emergencyReport.int.test.js
 *
 * Integration tests for the "EmergencyReport" functionality
 * in your existing application. This suite checks the
 * real routes that render EJS (GET) and return JSON (DELETE/POST)
 * under /emergency-reports.
 *
 * We have both positive & negative tests, with meaningful
 * checks of state changes (e.g. verifying a created doc is actually in
 * the DB, verifying delete truly removes it, etc.)
 */

import request from 'supertest';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import app from '../../app.js';
import emergencyReport from '../../models/EmergencyReport.js';
import CitizenDAO from '../../models/UserDAO.js';
import { jest } from '@jest/globals';

// Increase test timeout in case of slow DB ops
jest.setTimeout(30000);

/**
 * 1) Force the test DB URI so that your code (in app.js, or controllers)
 *    uses the same local DB, not the remote Atlas cluster.
 */
process.env.NODE_ENV = 'test';
process.env.MONGO_URI = 'mongodb://localhost:27017/test_emergency_reports';


// Basic Mongoose options
const mongooseOptions = {
  useNewUrlParser: true,
  useUnifiedTopology: true,
  serverSelectionTimeoutMS: 20000,
  socketTimeoutMS: 25000,
  connectTimeoutMS: 25000,
};


let authorToken, otherToken, server;

async function generateTestToken(username) {
  const secret = process.env.JWT_SECRET || 'testsecret';

  if (!process.env.JWT_SECRET) {
    process.env.JWT_SECRET = 'testsecret';
  }
  
  const userDAO = CitizenDAO.getInstance();
  const user = await userDAO.findByUsername(username);
  if (!user) {
    throw new Error(`Test user ${username} not found`);
  }
  
  return jwt.sign({ userId: user._id.toString() }, secret, { expiresIn: '1h' });
}

beforeAll(async () => {
  /**
   * 2) Connect to our local test DB
   *    This must happen before your "app.js" tries to connect,
   *    or at least you'll want to ensure everything points to the same DB.
   */
  await mongoose.connect(process.env.MONGO_URI, mongooseOptions);

  // Drop old data to start clean
  const collNames = ['emergencyreports', 'users'];
  for (const coll of collNames) {
    try {
      await mongoose.connection.db.dropCollection(coll);
    } catch (err) {
      if (err.code !== 26) {
        console.error(`Error dropping collection ${coll}:`, err);
      }
    }
  }

  // 3) Start the Express server on a test port
  server = app.listen(5003, () => {
    console.log('Test server running on port 5003');
  });

  // 4) Create test users in the same DB
  const citizenDAO = new CitizenDAO(process.env.MONGO_URI);
  CitizenDAO.resetInstance();
  global.citizenDAO = CitizenDAO.getInstance(process.env.MONGO_URI);
  await citizenDAO.createUser('authorUser', 'testpass', 'ok');
  await citizenDAO.createUser('otherUser', 'testpass', 'help');

  // 5) Generate tokens for them
  authorToken = await generateTestToken('authorUser');
  otherToken = await generateTestToken('otherUser');
  console.log('Generated tokens:', !!authorToken, !!otherToken);
});

afterAll(async () => {
  // Close server
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  // Close DB connection
  await mongoose.connection.close();
});

describe('EmergencyReport Integration Tests (EJS + JSON mix)', () => {

  let createdReportId;

  /**
   * NEGATIVE TEST:
   * Attempt to create a report with no token.
   * Your verifyJWT sees no token for /emergency-reports => 302 redirect.
   */
  test('POST /emergency-reports with no token => 302 redirect', async () => {
    const res = await request(app)
      .post('/emergency-reports')
      .field('title', 'No token')
      .field('description', 'Should cause redirect')
      .field('severity', 'low');

    // Because your verifyJWT checks if the route is /api or not
    // and does "res.redirect('/')"
    expect(res.status).toBe(302);
    expect(res.headers.location).toBe('/');
  });

  /**
   * POSITIVE TEST:
   * Create a new emergency report with valid credentials.
   */
  test('POST /emergency-reports with valid token => 201 + JSON', async () => {
    const res = await request(app)
      .post('/emergency-reports')
      .set('Cookie', `token=${authorToken}`)
      .field('title', 'Test Fire')
      .field('description', 'Smoke in building')
      .field('severity', 'high');

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.report).toBeDefined();
    expect(res.body.report.title).toBe('Test Fire');
    expect(res.body.report.username).toBe('authorUser');

    createdReportId = res.body.report._id; // store for later tests
  });

  /**
   * POSITIVE TEST:
   * GET /emergency-reports => EJS page with the list of reports.
   * We'll ensure it returns 200 and some mention of "Test Fire".
   */
  test('GET /emergency-reports => EJS HTML listing', async () => {
    // Create another "older" report to ensure we have more than 1
    await request(app)
      .post('/emergency-reports')
      .set('Cookie', `token=${authorToken}`)
      .field('title', 'Older Incident')
      .field('description', 'old desc')
      .field('severity', 'low');

    const listRes = await request(app)
      .get('/emergency-reports')
      .set('Cookie', `token=${authorToken}`); // must be logged in

    expect(listRes.status).toBe(200);
    expect(listRes.headers['content-type']).toMatch(/text\/html/);

    // The EJS page should contain both "Test Fire" and "Older Incident"
    expect(listRes.text).toContain('Test Fire');
    expect(listRes.text).toContain('Older Incident');
  });

  /**
   * POSITIVE TEST:
   * GET /emergency-reports/:id => EJS detail page
   */
  test('GET /emergency-reports/:id => detail EJS page for that ID', async () => {
    const detailRes = await request(app)
      .get(`/emergency-reports/${createdReportId}`)
      .set('Cookie', `token=${authorToken}`);

    // Expect 200 and some HTML
    expect(detailRes.status).toBe(200);
    expect(detailRes.headers['content-type']).toMatch(/text\/html/);

    // The page should show "Test Fire" somewhere in the HTML
    expect(detailRes.text).toContain('Test Fire');
    expect(detailRes.text).toContain('Smoke in building');
  });

  /**
   * POSITIVE TEST:
   * DELETE /emergency-reports/:id by the author => success (200).
   * Then we confirm it's removed from DB.
   */
  test('DELETE /emergency-reports/:id => success if author', async () => {
    // create one to delete
    const createRes = await request(app)
      .post('/emergency-reports')
      .set('Cookie', `token=${authorToken}`)
      .field('title', 'Deletable Report')
      .field('description', 'Will be removed')
      .field('severity', 'medium');

    const deleteId = createRes.body.report._id;
    const deleteRes = await request(app)
      .delete(`/emergency-reports/${deleteId}`)
      .set('Cookie', `token=${authorToken}`);

    expect(deleteRes.status).toBe(200);
    expect(deleteRes.body.message).toMatch(/deleted successfully/i);

    // Confirm in DB
    const check = await emergencyReport.findReportById(deleteId);
    expect(check).toBeNull();
  });

  /**
   * NEGATIVE TEST:
   * Another user tries to delete => 403 Forbidden
   */
  test('DELETE /emergency-reports/:id => 403 if not the author', async () => {
    // create with authorUser
    const createRes = await request(app)
      .post('/emergency-reports')
      .set('Cookie', `token=${authorToken}`)
      .field('title', 'Report Owned by Author')
      .field('description', 'test desc')
      .field('severity', 'low');

    const ownedId = createRes.body.report._id;

    // now attempt to delete with otherUser
    const delRes = await request(app)
      .delete(`/emergency-reports/${ownedId}`)
      .set('Cookie', `token=${otherToken}`);

    expect(delRes.status).toBe(403);
    expect(delRes.body.message).toMatch(/forbidden|only the author/i);

    // ensure still in DB·
    const still = await emergencyReport.findReportById(ownedId);
    expect(still).not.toBeNull();
    expect(still.title).toBe('Report Owned by Author');
  });
});