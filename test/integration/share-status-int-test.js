process.env.NODE_ENV = 'test';
process.env.DEBUG = 'superagent';
import agent from 'superagent';
import app from '../../app';
import mongoose from 'mongoose';
import CitizenDAO from '../../models/UserDAO';
import jwt from 'jsonwebtoken';
const MONGO_URI = 'mongodb://localhost:27017/test_db3';
import { jest } from '@jest/globals';


jest.setTimeout(30000);

const mongooseOptions = {
  useNewUrlParser: true,
  useUnifiedTopology: true,
  serverSelectionTimeoutMS: 20000,
  socketTimeoutMS: 25000,
  connectTimeoutMS: 25000
};

const PORT = 5005;
const HOST = `http://localhost:${PORT}`;

const JWT_SECRET = process.env.JWT_SECRET || 'test-secret-key';

let server;
let citizenDAO;

beforeAll(async () => {
  try {
    CitizenDAO.resetInstance();
    await mongoose.connect(MONGO_URI, mongooseOptions);
    
    // Get the DAO instance using the singleton pattern
    citizenDAO = CitizenDAO.getInstance(MONGO_URI);
    global.citizenDAO = citizenDAO;
    
    // Start server after database is connected
    server = await app.listen(PORT);
    
    console.log("Test setup complete - database connected and server started");
  } catch (err) {
    console.error("Setup error:", err);
    throw err;
  }
});

afterEach(async () => {
  try {
    if (citizenDAO && citizenDAO.db && citizenDAO.db.connection) {
      await citizenDAO.db.connection.dropDatabase();
    }
  } catch (err) {
    console.error("Database cleanup error:", err);
  }
});

afterAll(async () => {
  try {
    // Close socket connections
    if (global.io) {
      global.io.close();
    }
    
    // Close database
    if (citizenDAO && citizenDAO.db) {
      await citizenDAO.db.close();
    }
    
    // Disconnect mongoose
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
    
    // Close server
    if (server) {
      await new Promise(resolve => {
        server.close(() => {
          console.log("Test server closed");
          resolve();
        });
      });
    }
    
    // Reset singleton
    CitizenDAO.resetInstance();
  } catch (err) {
    console.error("Teardown error:", err);
  }
});

const testUser = {
  username: 'StatusTester',
  password: 'securePassword123',
};

async function getAuthToken() {
  const secret = process.env.JWT_SECRET || "testsecret";

  
  const userDAO = CitizenDAO.getInstance
    ? CitizenDAO.getInstance()
    : new CitizenDAO(MONGO_URI);
    await userDAO.createUser("StatusTester", "1234", "undefined");
  const user = await userDAO.findByUsername("StatusTester");
  if (!user)
    throw new Error(`Cannot generate token: User ${"StatusTester"} not found`);
  return jwt.sign({ userId: user._id.toString() }, secret, { expiresIn: "1h" });
}

/**
 * ================================================
 *  NON-STATE-UPDATING TEST: GET /share-status
 * ================================================
 */
test("Should retrieve user status (non-state-updating)", (done) => {
  getAuthToken().then((token) => {
    agent
      .get(`${HOST}/share-status`)
      // The controller uses req.cookies.token, so we must set the token as a cookie:
      .set("Cookie", [`token=${token}`])
      .end((err, res) => {
        expect(err).toBe(null);
        expect(res.statusCode).toBe(200);

        // Because your controller does: res.render('share-status', { user, currentUsername })
        // The response is likely HTML. Let's just check it contains the username:
        expect(res.text).toContain("StatusTester");

        expect(res.text).toContain("undefined"); // This is the default status

        done();
      });
  }).catch(done);
});


/**
 * ================================================
 *  STATE-UPDATING TEST: POST /update-status
 * ================================================
 */
test("Should update user status (state-updating)", (done) => {
  getAuthToken().then((token) => {
    // 1) POST /update-status with our new status
    agent
      .post(`${HOST}/update-status`)
      .set("Cookie", [`token=${token}`])
      .send({ status: "emergency" })
      .end((err, res) => {
        expect(err).toBe(null);
        expect(res.statusCode).toBe(200);

        // The response returns JSON like { redirect: "/directory" } 
        // or an error message. Let's confirm we see the redirect prop:
        expect(res.body.redirect).toBe("/directory");

        // 2) Immediately call GET /share-status to confirm that
        // the status is updated in the EJS. The controller re-renders the page
        agent
          .get(`${HOST}/share-status`)
          .set("Cookie", [`token=${token}`])
          .end((err2, res2) => {
            expect(err2).toBe(null);
            expect(res2.statusCode).toBe(200);

            // The EJS might contain the updated status text:
            expect(res2.text).toContain("StatusTester");
            expect(res2.text).toContain("emergency");

            done();
          });
      });
  }).catch(done);
});