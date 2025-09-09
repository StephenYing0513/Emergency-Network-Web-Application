import mongoose from 'mongoose';
import SafeSpot from '../../models/SafeSpot.js';
import dotenv from 'dotenv';
dotenv.config();

const testSafeSpots = [
  {
    name: 'Safe Spot 1',
    address: '123 Main St',
    city: 'Cityville',
    state: 'CA',
    location: {
      type: 'Point',
      coordinates: [-122.4194, 37.7749]
    },
    createdBy: 'admin',
    maxCapacity: 100,
    currentOccupancy: 50,
    resources: {
      foodSupplies: true,
      medicalSupport: true,
      waterSupplies: true,
      shelterBedding: true
    }
  },
  {
    name: 'Safe Spot 2',
    address: '456 Oak St',
    city: 'Townsville',
    state: 'TS',
    location: {
      type: 'Point',
      coordinates: [-122.5194, 37.8749]
    },
    createdBy: 'admin',
    maxCapacity: 200,
    currentOccupancy: 75,
    resources: {
      foodSupplies: false,
      medicalSupport: true,
      waterSupplies: true,
      shelterBedding: false
    }
  }
];

let savedSafeSpots = [];

beforeAll(async () => {
  await mongoose.connect('mongodb://localhost:27017/test_safespot_db');
  
  try {
    await SafeSpot.model.deleteMany({});
    console.log('Collection cleared');
  } catch (err) {
    console.error('Error clearing collection:', err);
  }
  
  for (const spot of testSafeSpots) {
    const savedSpot = await SafeSpot.createSafeSpot(spot);
    savedSafeSpots.push(savedSpot);
  }
  console.log(`Added ${savedSafeSpots.length} test safe spots`);
});

afterAll(async () => {
  // Clean up and close connection
  try {
    await SafeSpot.model.deleteMany({});
    await mongoose.connection.close();
    console.log('Database cleaned up and connection closed');
  } catch (err) {
    console.error('Error cleaning up:', err);
  }
});

describe('SafeSpot Find Operations', () => {
  test('findSafeSpotsNearby returns spots within distance (positive)', async () => {
    const latitude = 37.7749;
    const longitude = -122.4194;
    const maxDistance = 10000; // 10km
    
    const safeSpots = await SafeSpot.findSafeSpotsNearby(latitude, longitude, maxDistance);
    
    expect(Array.isArray(safeSpots)).toBe(true);
    expect(safeSpots.length).toBeGreaterThan(0);
    // Verify first spot has valid coordinates
    expect(safeSpots[0].location.coordinates).toHaveLength(2);
  });
  
  test('findSafeSpotsNearby returns no spots for very small distance (negative)', async () => {
    const latitude = 30.7749;
    const longitude = -120.4194;
    const maxDistance = 0.01; // Unreasonably small distance - 0.1 meters
    
    const safeSpots = await SafeSpot.findSafeSpotsNearby(latitude, longitude, maxDistance);
    
    expect(safeSpots).toHaveLength(0);
  });
  
  test('findSafeSpotsNearby uses default distance when not provided (positive)', async () => {
    const latitude = 37.7749;
    const longitude = -122.4194;
    
    // Call without providing maxDistance
    const safeSpots = await SafeSpot.findSafeSpotsNearby(latitude, longitude);
    
    expect(Array.isArray(safeSpots)).toBe(true);
    expect(safeSpots.length).toBeGreaterThan(0);
  });
  
  test('getSafeSpots filters by name (positive)', async () => {
    // Filter for "Safe Spot 1"
    const filters = { name: 'Spot 1' };
    const filteredSpots = await SafeSpot.getSafeSpots(filters);
    
    expect(filteredSpots.length).toBeGreaterThan(0);
    expect(filteredSpots[0].name).toContain('Spot 1');
  });
  
  test('getSafeSpots returns empty array for non-matching name (negative)', async () => {
    const filters = { name: 'NonExistentSpot987654321' };
    const filteredSpots = await SafeSpot.getSafeSpots(filters);
    
    expect(filteredSpots).toHaveLength(0);
  });
});