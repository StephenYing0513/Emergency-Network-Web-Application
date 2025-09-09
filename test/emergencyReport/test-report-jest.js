/**
 * test-report-jest.js
 *
 * UNIT TESTS for EmergencyReport business logic.
 * 
 * This file contains at least 10 tests that exercise the core
 * "use case rules" around creating, reading, updating (voting),
 * and subscribing to reports. It covers positive scenarios
 * (correct usage) and negative scenarios (validation failures,
 * invalid severity, etc.). 
 * 
 * Per the requirements:
 *  - We verify conditions before, during, and after each flow.
 *  - We include both positive and negative tests.
 *  - We avoid trivial or superfluous checks.
 *  - We aim for meaningful coverage of our "EmergencyReport" logic.
 *  - All tests pass (no exceptions) unless intentionally failing
 *    a negative test scenario.
 *
 * Running these tests on CI will also produce coverage reports 
 * via our "test" script and jest.config.mjs setup. 
 * Coverage results are uploaded and displayed in the CI pipeline.
 */

import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { MongoMemoryServer } from 'mongodb-memory-server';
import emergencyReport from '../../models/EmergencyReport.js';

dotenv.config();

let mongoServer;

beforeAll(async () => {
  // Spin up in-memory Mongo for clean, isolated testing
  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  await mongoose.connect(uri);

  // Clear any existing data
  await emergencyReport.model.deleteMany({});
});

afterAll(async () => {
  // Drop & close the in-memory DB
  await mongoose.connection.dropDatabase();
  await mongoose.connection.close();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

describe('EmergencyReport Model Unit Tests', () => {
  // 1) Positive: Create a valid report
  test('Create a valid report - should succeed with all required fields', async () => {
    const doc = await emergencyReport.createReport({
      username: 'testUser',
      title: 'Test Fire',
      description: 'Fire in building 7',
      severity: 'high',
      images: [{
        data: Buffer.from('test image data'),
        contentType: 'image/jpeg'
      }]
    });
    expect(doc).toBeDefined();
    expect(doc._id).toBeDefined();
    expect(doc.username).toBe('testUser');
    expect(doc.severity).toBe('high');
    expect(doc.images).toHaveLength(1);
    expect(doc.images[0].contentType).toBe('image/jpeg');
  });

  // 2) Negative: Missing required field (username)
  test('Fail to create a report if username is missing', async () => {
    try {
      await emergencyReport.createReport({
        // no username
        title: 'Missing user field',
        description: 'desc',
        severity: 'low'
      });
      fail('Expected validation error for missing username');
    } catch (err) {
      expect(err.name).toBe('ValidationError');
      expect(err.errors.username).toBeDefined();
    }
  });

  // 3) Negative: Invalid severity
  test('Fail to create a report if severity is invalid', async () => {
    try {
      await emergencyReport.createReport({
        username: 'badSeverity',
        title: 'Bad severity test',
        description: 'desc',
        severity: 'invalid', // not in [low, medium, high]
      });
      fail('Expected validation error for invalid severity');
    } catch (err) {
      expect(err.name).toBe('ValidationError');
      expect(err.errors.severity).toBeDefined();
    }
  });

  // 4) Positive: findAllReports - confirm ordering
  test('findAllReports should return reports in descending order of createdAt', async () => {
    // Clear out everything so only these 2 remain
    await emergencyReport.model.deleteMany({});
  
    // Now insert your older/newer docs
    await emergencyReport.model.create([
      {
        username: 'olderUser',
        title: 'Older Report',
        description: 'desc',
        severity: 'low',
        createdAt: new Date('2021-01-01')
      },
      {
        username: 'newerUser',
        title: 'Newer Report',
        description: 'desc',
        severity: 'medium',
        createdAt: new Date('2021-02-01')
      },
    ]);
  
    // Then test the order
    const results = await emergencyReport.findAllReports();
    expect(results.length).toBe(2);
    expect(results[0].title).toBe('Newer Report');
    expect(results[1].title).toBe('Older Report');
  });

  // 5) Positive: findReportById - existing
  test('findReportById should return a report if it exists', async () => {
    const r = await emergencyReport.createReport({
      username: 'finder',
      title: 'Test findById',
      description: 'desc',
      severity: 'low'
    });
    const found = await emergencyReport.findReportById(r._id);
    expect(found).not.toBeNull();
    expect(found.title).toBe('Test findById');
  });

  // 6) Negative: findReportById with a non-existing ID
  test('findReportById should return null if the report does not exist', async () => {
    const fakeId = new mongoose.Types.ObjectId(); // random
    const result = await emergencyReport.findReportById(fakeId);
    expect(result).toBeNull();
  });

  // 7) Positive: deleteReportById
  test('deleteReportById should remove and return the doc', async () => {
    const doc = await emergencyReport.createReport({
      username: 'deleter',
      title: 'To delete',
      description: 'desc',
      severity: 'medium'
    });
    const deleted = await emergencyReport.deleteReportById(doc._id);
    expect(deleted).not.toBeNull();
    expect(deleted.title).toBe('To delete');

    // confirm it's gone
    const check = await emergencyReport.findReportById(doc._id);
    expect(check).toBeNull();
  });

  // 8) Positive: subscribeToReport (no existing subscriber)
  test('subscribeToReport should add a new email if not already subscribed', async () => {
    const doc = await emergencyReport.createReport({
      username: 'subTest',
      title: 'Subscription test',
      description: 'desc',
      severity: 'low'
    });
    const updated = await emergencyReport.subscribeToReport(doc._id, 'somebody@example.com');
    expect(updated.subscribers).toContain('somebody@example.com');
  });

  // 9) Negative: subscribeToReport - same email not added twice
  test('subscribeToReport does not add duplicates if email is already subscribed', async () => {
    const doc = await emergencyReport.createReport({
      username: 'subTest2',
      title: 'Sub test 2',
      description: 'desc',
      severity: 'low',
      subscribers: ['alice@example.com']
    });
    const updated = await emergencyReport.subscribeToReport(doc._id, 'alice@example.com');
    // Check that it's only there once
    expect(updated.subscribers.filter(s => s === 'alice@example.com')).toHaveLength(1);
  });

  // 10) Positive: voteOnReport - override existing vote
  test('voteOnReport should override user vote if already voted before', async () => {
    const doc = await emergencyReport.createReport({
      username: 'voteOwner',
      title: 'Vote override test',
      description: 'desc',
      severity: 'medium'
    });
    // first vote
    let result = await emergencyReport.voteOnReport(doc._id, 'voter123', 'low');
    expect(result.votes).toHaveLength(1);
    expect(result.votes[0].severity).toBe('low');

    // second vote from same user
    result = await emergencyReport.voteOnReport(doc._id, 'voter123', 'high');
    expect(result.votes).toHaveLength(1);          // still only one vote record
    expect(result.votes[0].severity).toBe('high'); // overridden
  });
});