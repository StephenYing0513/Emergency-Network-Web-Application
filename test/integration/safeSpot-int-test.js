process.env.MONGO_URI = 'mongodb://localhost:27017/test_safe_spots_db';
import request from 'supertest';
import mongoose from 'mongoose';
import app from '../../app.js';
import SafeSpot from '../../models/SafeSpot.js';
import jwt from 'jsonwebtoken';
import CitizenDAO from '../../models/UserDAO.js';
import axios from 'axios';

// const originalAxiosGet = axios.get;
axios.get = function(url) {
  if (url.includes('api.mapbox.com/geocoding')) {
    return Promise.resolve({
      data: {
        features: [
          {
            center: [-118.2437, 34.0522] // Los Angeles coordinates
          }
        ]
      }
    });
  }
  return Promise.reject(new Error('Unexpected URL in axios.get mock'));
};

const mongooseOptions = {
  serverSelectionTimeoutMS: 20000,
  socketTimeoutMS: 25000,
  connectTimeoutMS: 25000
};

const testUser = {
  username: 'SafeSpotUser',
  password: 'securePassword123',
  status: 'OK'
};

const sampleSafeSpot = {
  name: 'Test Safe Spot',
  address: '123 Main St',
  city: 'Los Angeles',
  state: 'CA',
  maxCapacity: 100,
  currentOccupancy: 50,
  foodSupplies: true,
  medicalSupport: true,
  waterSupplies: true,
  shelterBedding: true
};

beforeAll(async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI, mongooseOptions);
    console.log("Database connected successfully");

    CitizenDAO.resetInstance();
    global.citizenDAO = CitizenDAO.getInstance(process.env.MONGO_URI);
    if (SafeSpot.model) {
      await SafeSpot.model.createIndexes();
      console.log("Created indexes for SafeSpot model");
    }
  } catch (err) {
    console.error("Setup error:", err.message);
    throw err;
  }
});

afterEach(async () => {
  try {
    if (mongoose.connection.readyState === 1) {
      await mongoose.connection.db.dropDatabase();
      console.log("Database dropped after test");
    }
  } catch (err) {
    console.error("Error in afterEach:", err.message);
  }
});

afterAll(async () => {
  try {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.close();
      console.log("MongoDB connection closed");
    }
    CitizenDAO.resetInstance();
  } catch (err) {
    console.error("Cleanup error:", err.message);
  }
});
async function generateTestTokenByUserId(username) {
  const secret = process.env.JWT_SECRET || "testsecret";
  const userDAO = CitizenDAO.getInstance
    ? CitizenDAO.getInstance()
    : new CitizenDAO(MONGO_URI);
  const user = await userDAO.findByUsername(username);
  if (!user)
    throw new Error(`Cannot generate token: User ${username} not found`);
  return jwt.sign({ userId: user._id.toString() }, secret, { expiresIn: "1h" });
}

async function createTestUser(user) {
  try {
    const createdUser = await global.citizenDAO.createUser(
      user.username,
      user.password,
      user.status
    );
    
    // Create JWT token for authentication
    const token = await generateTestTokenByUserId(user.username);
    
    return { user: createdUser, token };
  } catch (err) {
    console.error("Error creating test user:", err.message);
    throw err;
  }
}

async function createTestSafeSpot(username, overrides = {}) {
  try {
    const safeSpotData = {
      name: overrides.name || `Safe Spot by ${username}`,
      address: overrides.address || '123 Main St',
      city: overrides.city || 'Los Angeles',
      state: overrides.state || 'CA',
      location: {
        type: 'Point',
        coordinates: overrides.coordinates || [-118.2437, 34.0522]
      },
      createdBy: username,
      maxCapacity: overrides.maxCapacity || 100,
      currentOccupancy: overrides.currentOccupancy || 50,
      resources: {
        foodSupplies: overrides.foodSupplies !== undefined ? overrides.foodSupplies : true,
        medicalSupport: overrides.medicalSupport !== undefined ? overrides.medicalSupport : true,
        waterSupplies: overrides.waterSupplies !== undefined ? overrides.waterSupplies : true,
        shelterBedding: overrides.shelterBedding !== undefined ? overrides.shelterBedding : true
      }
    };
    
    return await SafeSpot.createSafeSpot(safeSpotData);
  } catch (err) {
    console.error("Error creating test safe spot:", err.message);
    throw err;
  }
}

// Tests
describe('Find Safe Spots Integration Tests', () => {
  test('Can access find safe spots page when authenticated', async () => {
    const { token } = await createTestUser(testUser);
    
    // Make request with authentication
    const response = await request(app)
      .get('/safeSpots')
      .set('Cookie', `token=${token}`);
      
    expect(response.status).toBe(200);
    expect(response.text).toContain('<!DOCTYPE html>');
    expect(response.text).toContain('Safe Spot System');
  });
  
  test('Can find nearby safe spots with valid coordinates', async () => {
    const { token } = await createTestUser(testUser);
    
    const coordinates = [-118.2437, 34.0522];
    await createTestSafeSpot(testUser.username, { 
      name: 'Safe Spot 1',
      coordinates
    });
    
    await SafeSpot.model.createIndexes();
    
    const response = await request(app)
      .get('/safe-spots/nearby')
      .set('Cookie', `token=${token}`)
      .query({ 
        lat: coordinates[1], 
        lng: coordinates[0], 
        maxDistance: 10000 
      });
      
    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(Array.isArray(response.body.safeSpots)).toBe(true);
    
    if (response.body.safeSpots.length > 0) {
      const safeSpot = response.body.safeSpots[0];
      expect(safeSpot).toHaveProperty('id');
      expect(safeSpot).toHaveProperty('name');
    }
  });
  
  test('Should reject nearby search with missing coordinates', async () => {
    const { token } = await createTestUser(testUser);
    const response = await request(app)
      .get('/safe-spots/nearby')
      .set('Cookie', `token=${token}`)
      .query({ maxDistance: 10000 });
      
    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
  });
});

describe('Manage Safe Spots Integration Tests', () => {
  test('Can create a new safe spot with valid data', async () => {
    const { token } = await createTestUser(testUser);
    
    const response = await request(app)
      .post('/safe-spots')
      .set('Cookie', `token=${token}`)
      .send(sampleSafeSpot);
      
    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.message).toContain('Safe spot created successfully');
    expect(response.body.safeSpot).toHaveProperty('name', sampleSafeSpot.name);
    
    const safeSpots = await SafeSpot.getSafeSpots();
    expect(safeSpots.length).toBe(1);
    expect(safeSpots[0].name).toBe(sampleSafeSpot.name);
  });
  
  test('Can get all safe spots', async () => {
    const { token } = await createTestUser(testUser);
    await createTestSafeSpot(testUser.username, { name: 'Safe Spot A' });
    await createTestSafeSpot(testUser.username, { name: 'Safe Spot B' });
    
    const response = await request(app)
      .get('/safe-spots')
      .set('Cookie', `token=${token}`);
      
    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(Array.isArray(response.body.safeSpots)).toBe(true);
    expect(response.body.safeSpots.length).toBe(2);
    
    const names = response.body.safeSpots.map(spot => spot.name);
    expect(names.includes('Safe Spot A')).toBe(true);
    expect(names.includes('Safe Spot B')).toBe(true);
  });
  
  test('Can update an existing safe spot', async () => {
    const { token } = await createTestUser(testUser);
    const safeSpot = await createTestSafeSpot(testUser.username, { 
      name: 'Original Safe Spot',
      maxCapacity: 100
    });
    
    const updateData = {
      name: 'Updated Safe Spot Name',
      maxCapacity: 200
    };
    
    const response = await request(app)
      .put(`/safe-spots/${safeSpot._id}`)
      .set('Cookie', `token=${token}`)
      .send(updateData);
      
    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.safeSpot.name).toBe('Updated Safe Spot Name');
    
    const updatedSpot = await SafeSpot.getSafeSpotById(safeSpot._id);
    expect(updatedSpot.name).toBe('Updated Safe Spot Name');
    expect(updatedSpot.maxCapacity).toBe(200);
  });
});