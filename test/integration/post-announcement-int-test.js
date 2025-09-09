process.env.MONGO_URI = 'mongodb://localhost:27017/test_announcement_db';
process.env.DEBUG = 'superagent';
process.env.JWT_SECRET = 'test-secret-key';
import agent from 'superagent';
import mongoose from 'mongoose';
import app from '../../app.js';
import PublicAnnouncement from '../../models/PublicAnnouncement.js';
import CitizenDAO from '../../models/UserDAO.js';
// import { jest } from '@jest/globals';

// jest.setTimeout(30000);

const mongooseOptions = {
  useNewUrlParser: true,
  useUnifiedTopology: true,
  serverSelectionTimeoutMS: 20000,
  socketTimeoutMS: 25000,
  connectTimeoutMS: 25000
};
const MONGO_URI = 'mongodb://localhost:27017/test_announcement_db';
const PORT = 5001;
const HOST = `http://localhost:${PORT}`;

let server;

beforeAll(async () => {
  process.env.MONGO_URI = 'mongodb://localhost:27017/test_announcement_db';
  try {
    await mongoose.connect(process.env.MONGO_URI, mongooseOptions);
    console.log("Database connected successfully");

    CitizenDAO.resetInstance();
    global.citizenDAO = CitizenDAO.getInstance(process.env.MONGO_URI);
  } catch (err) {
    console.error("MongoDB connection error:", err);
    throw err;
  }
  server = await app.listen(PORT);
});

afterEach(async () => {
  const db = mongoose.connection.db;
  const collections = await db.collections();

  for (let collection of collections) {
    if (!collection.collectionName.startsWith('system.')) {
      await collection.deleteMany({});
    }
  }
});



afterAll(async () => {
  try {
    await new Promise((resolve) => setTimeout(resolve, 1000));
    // First close the server
    if (server) {
      await new Promise((resolve) => server.close(resolve));
      console.log("Test server closed");
    }
    await new Promise((resolve) => setTimeout(resolve));

    // Then close the MongoDB connection
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.close(true); // force close
      console.log("MongoDB connection closed");
    }
    CitizenDAO.resetInstance();
  } catch (err) {
    console.error("Error during cleanup:", err);
  }
}, 10000);

// Test users with different privileges
const regularUser = {
  username: 'RegularUser',
  password: 'securePassword123',
  status: 'OK'
};

const coordinatorUser = {
  username: 'CoordinatorUser',
  password: 'securePassword123',
  status: 'OK'
};

const adminUser = {
  username: 'AdminUser',
  password: 'securePassword123',
  status: 'OK'
};

async function registerUserAndGetHeaders(user, privilege) {
  try {
    console.log(`Attempting to register user: ${user.username} with privilege: ${privilege}`);
    const existing = await global.citizenDAO.findByUsername(user.username);
    // Create user using DAO
    if (!existing) {
      await global.citizenDAO.createUser(user.username, user.password, user.status);
    }

    return {
      'x-test-user': user.username,
      'x-test-privilege': privilege
    };
  } catch (err) {
    console.error("Registration error:", err.message);
    if (err.response) {
      console.error("Registration error response:", err.response.body);
    }
    throw err;
  }
}


test('Coordinator can post a new announcement', async () => {
  const headers = await registerUserAndGetHeaders(coordinatorUser, 'Coordinator');
  console.log(`Using headers for posting: ${JSON.stringify(headers)}`);
  
  const announcementMessage = 'New test announcement from coordinator';
  
  try {
    const res = await agent.post(`${HOST}/api/announcement`)
      .set(headers)
      .send({ message: announcementMessage });
      
    console.log('Post announcement response status:', res.status);
    console.log('Post announcement response body:', res.body);
    
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.message).toBe('Announcement posted');
    
    // Verify database state
    const announcements = await PublicAnnouncement.getAnnouncements();
    expect(announcements.length).toBe(1);
    expect(announcements[0].message).toBe(announcementMessage);
    expect(announcements[0].username).toBe(coordinatorUser.username);
  } catch (err) {
    console.error('Error posting announcement:', err.message);
    if (err.response) {
      console.error('Error response:', err.response.body);
    }
    throw err;
  }
});

test('Administrator can post a new announcement', async () => {
  const headers = await registerUserAndGetHeaders(adminUser, 'Administrator');
  console.log(`Using headers for posting: ${JSON.stringify(headers)}`);
  
  const announcementMessage = 'New test announcement from admin';
  
  try {
    const res = await agent.post(`${HOST}/api/announcement`)
      .set(headers)
      .send({ message: announcementMessage });
      
    console.log('Post announcement response status:', res.status);
    console.log('Post announcement response body:', res.body);
    
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.message).toBe('Announcement posted');
    
    // Verify database state
    const announcements = await PublicAnnouncement.getAnnouncements();
    expect(announcements.length).toBe(1);
    expect(announcements[0].message).toBe(announcementMessage);
    expect(announcements[0].username).toBe(adminUser.username);
  } catch (err) {
    console.error('Error posting announcement:', err.message);
    if (err.response) {
      console.error('Error response:', err.response.body);
    }
    throw err;
  }
});

test('Regular user cannot post an announcement', async () => {
  const headers = await registerUserAndGetHeaders(regularUser, 'Citizen');
  console.log(`Using headers for unauthorized posting test: ${JSON.stringify(headers)}`);
  
  const announcementMessage = 'This should fail';
  
  try {
    await agent.post(`${HOST}/api/announcement`)
      .set(headers)
      .send({ message: announcementMessage });
    
    // Should not reach here
    expect(true).toBe(false);
  } catch (err) {
    console.log('Unauthorized posting test error status:', err.status);
    expect(err.status).toBe(403); // Forbidden - not authorized
    
    // Verify no announcement was created
    const announcements = await PublicAnnouncement.getAnnouncements();
    expect(announcements.length).toBe(0);
  }
});

test('Should reject announcement with empty message', async () => {
  const headers = await registerUserAndGetHeaders(coordinatorUser, 'Coordinator');
  console.log(`Using headers for empty message test: ${JSON.stringify(headers)}`);
  
  try {
    await agent.post(`${HOST}/api/announcement`)
      .set(headers)
      .send({ message: '' });
    
    // Should not reach here
    expect(true).toBe(false);
  } catch (err) {
    console.log('Empty message test error status:', err.status);
    expect(err.status).toBe(400);
    
    // Verify no announcement was created
    const announcements = await PublicAnnouncement.getAnnouncements();
    expect(announcements.length).toBe(0);
  }
});

test('Should reject unauthenticated announcement post', async () => {
  try {
    console.log('Attempting post without authentication');
    await agent.post(`${HOST}/api/announcement`)
      .send({ message: 'This should fail' });
    
    // Should not reach here
    expect(true).toBe(false);
  } catch (err) {
    console.log('Unauthenticated test error status:', err.status);
    expect(err.status).toBe(401);
    
    // Verify no announcement was created
    const announcements = await PublicAnnouncement.getAnnouncements();
    expect(announcements.length).toBe(0);
  }
});

test('Regular user can get announcements page', async () => {
  const headers = await registerUserAndGetHeaders(regularUser, 'Citizen');
  console.log(`Using headers for page rendering test: ${JSON.stringify(headers)}`);
  
  // Create a test announcement
  await PublicAnnouncement.postAnnouncement(adminUser.username, 'Test announcement for page', new Date());
  
  try {
    const res = await agent.get(`${HOST}/announcement`)
      .set(headers);
    
    console.log('Announcements page response status:', res.status);
    expect(res.status).toBe(200);
    
    const htmlResponse = res.text;
    console.log('HTML response excerpt:', htmlResponse.substring(0, 500) + '...');
    expect(htmlResponse).toContain('<!DOCTYPE html>');
    expect(htmlResponse).not.toContain('id="createAnnouncement"');
    expect(htmlResponse).toContain(regularUser.username);
  } catch (err) {
    console.error('Error getting announcements page:', err.message);
    if (err.response) {
      console.error('Error response:', err.response.body);
    }
    throw err;
  }
});

test('Coordinator can get announcements page with create button', async () => {
  const headers = await registerUserAndGetHeaders(coordinatorUser, 'Coordinator');
  console.log(`Using headers for coordinator page rendering test: ${JSON.stringify(headers)}`);
  
  // Create a test announcement
  await PublicAnnouncement.postAnnouncement(adminUser.username, 'Test announcement for page', new Date());
  
  try {
    const res = await agent.get(`${HOST}/announcement`)
      .set(headers);
    
    console.log('Coordinator announcements page response status:', res.status);
    expect(res.status).toBe(200);
    
    const htmlResponse = res.text;
    console.log('HTML response excerpt:', htmlResponse.substring(0, 500) + '...');
    
    expect(htmlResponse).toContain('<!DOCTYPE html>');
    expect(htmlResponse).toContain('id="createAnnouncement"');
    expect(htmlResponse).toContain('createAnnouncementModal');
    expect(htmlResponse).toContain('announcementForm');
    expect(htmlResponse).toContain(coordinatorUser.username);
  } catch (err) {
    console.error('Error getting announcements page:', err.message);
    if (err.response) {
      console.error('Error response:', err.response.body);
    }
    throw err;
  }
});

test('Regular user can get announcements as JSON', async () => {
  const headers = await registerUserAndGetHeaders(regularUser, 'Citizen');
  await registerUserAndGetHeaders(adminUser, 'Administrator');
  await registerUserAndGetHeaders(coordinatorUser, 'Coordinator');

  // Create test announcements
  await PublicAnnouncement.postAnnouncement(adminUser.username, 'Test Announcement 1', new Date('2023-01-02'));
  await PublicAnnouncement.postAnnouncement(coordinatorUser.username, 'Test Announcement 2', new Date('2023-01-01'));

  const res = await agent.get(`${HOST}/api/announcements`).set(headers);

  expect(res.status).toBe(200);
  expect(Array.isArray(res.body.announcements)).toBe(true);
  expect(res.body.announcements.length).toBe(2);

  // Newest first
  expect(res.body.announcements[0].message).toBe('Test Announcement 1');
  expect(res.body.announcements[1].message).toBe('Test Announcement 2');
});

test('Announcements should be sorted by date', async () => {
  const headers = await registerUserAndGetHeaders(regularUser, 'Citizen');
  await registerUserAndGetHeaders(adminUser, 'Administrator');
  await registerUserAndGetHeaders(coordinatorUser, 'Coordinator');

  await PublicAnnouncement.postAnnouncement(adminUser.username, 'Older Announcement', new Date('2023-01-01'));
  await PublicAnnouncement.postAnnouncement(coordinatorUser.username, 'Newer Announcement', new Date('2023-01-02'));

  const res = await agent.get(`${HOST}/api/announcements`).set(headers);

  expect(res.status).toBe(200);
  expect(res.body.announcements.length).toBe(2);

  expect(res.body.announcements[0].message).toBe('Newer Announcement');
  expect(res.body.announcements[1].message).toBe('Older Announcement');
});
