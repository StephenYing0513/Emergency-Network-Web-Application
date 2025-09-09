import mongoose from 'mongoose';
import SafeSpot from '../../models/SafeSpot.js';
import dotenv from 'dotenv';
dotenv.config();


beforeAll(async () => {
  await mongoose.connect('mongodb://localhost:27017/test_safespot_db');
  
  try {
    await SafeSpot.model.deleteMany({});
    console.log('Collection cleared');
  } catch (err) {
    console.error('Error clearing collection:', err);
  }
});

afterAll(async () => {
  try {
    await SafeSpot.model.deleteMany({});
    await mongoose.connection.close();
    console.log('Database cleaned up and connection closed');
  } catch (err) {
    console.error('Error cleaning up:', err);
  }
});

describe('SafeSpot Management Operations', () => {
  test('createSafeSpot creates a new safe spot (positive)', async () => {
    const newSafeSpotData = {
      name: 'Create Test Spot ' + Date.now(), // Ensure unique name
      address: '789 Test Ave',
      city: 'Testville',
      state: 'TS',
      location: {
        type: 'Point',
        coordinates: [-122.6, 37.9]
      },
      createdBy: 'testuser',
      maxCapacity: 150,
      currentOccupancy: 25,
      resources: {
        foodSupplies: true,
        medicalSupport: false,
        waterSupplies: true,
        shelterBedding: true
      }
    };
    
    const newSafeSpot = await SafeSpot.createSafeSpot(newSafeSpotData);
    
    expect(newSafeSpot._id).toBeDefined();
    expect(newSafeSpot.name).toBe(newSafeSpotData.name);
    expect(newSafeSpot.maxCapacity).toBe(newSafeSpotData.maxCapacity);
  });
  
  test('createSafeSpot validates occupancy cannot exceed capacity (negative)', async () => {
    const invalidSafeSpotData = {
      name: 'Invalid Occupancy Spot ' + Date.now(),
      address: '321 Invalid St',
      city: 'Testville',
      state: 'TS',
      location: {
        type: 'Point',
        coordinates: [-122.5, 37.8]
      },
      createdBy: 'testuser',
      maxCapacity: 50,
      currentOccupancy: 100, // Exceeds maxCapacity
      resources: {
        foodSupplies: true,
        medicalSupport: false,
        waterSupplies: true,
        shelterBedding: false
      }
    };
    
    await expect(SafeSpot.createSafeSpot(invalidSafeSpotData))
      .rejects
      .toThrow();
  });
  
  test('updateSafeSpot updates an existing safe spot (positive)', async () => {
    const spotToUpdateData = {
      name: 'Update Test Spot ' + Date.now(),
      address: '555 Update St',
      city: 'Updateville',
      state: 'UT',
      location: {
        type: 'Point',
        coordinates: [-122.7, 38.0]
      },
      createdBy: 'testuser',
      maxCapacity: 75,
      currentOccupancy: 30,
      resources: {
        foodSupplies: false,
        medicalSupport: false,
        waterSupplies: true,
        shelterBedding: true
      }
    };
    
    const spotToUpdate = await SafeSpot.createSafeSpot(spotToUpdateData);
    
    const updateData = {
      name: 'Updated Spot Name',
      maxCapacity: 100,
      resources: {
        foodSupplies: true,
        medicalSupport: true,
        waterSupplies: true,
        shelterBedding: true
      }
    };
    
    const updatedSpot = await SafeSpot.updateSafeSpot(spotToUpdate._id, updateData);
    
    expect(updatedSpot.name).toBe(updateData.name);
    expect(updatedSpot.maxCapacity).toBe(updateData.maxCapacity);
    expect(updatedSpot.resources.foodSupplies).toBe(updateData.resources.foodSupplies);
    expect(updatedSpot.resources.medicalSupport).toBe(updateData.resources.medicalSupport);
  });
  
  test('getSafeSpotById retrieves a specific safe spot (positive)', async () => {
    const testSpotData = {
      name: 'Get By ID Spot ' + Date.now(),
      address: '123 Retrieve St',
      city: 'Queryville',
      state: 'QS',
      location: {
        type: 'Point',
        coordinates: [-122.8, 38.1]
      },
      createdBy: 'testuser',
      maxCapacity: 120,
      currentOccupancy: 40,
      resources: {
        foodSupplies: true,
        medicalSupport: true,
        waterSupplies: true,
        shelterBedding: false
      }
    };
    
    const createdSpot = await SafeSpot.createSafeSpot(testSpotData);
    
    const retrievedSpot = await SafeSpot.getSafeSpotById(createdSpot._id);
    
    expect(retrievedSpot).not.toBeNull();
    expect(retrievedSpot._id.toString()).toBe(createdSpot._id.toString());
    expect(retrievedSpot.name).toBe(testSpotData.name);
  });
  
  test('getSafeSpotById returns null for non-existent ID (negative)', async () => {
    const nonExistentId = new mongoose.Types.ObjectId(); // Generate a new valid but non-existent ID
    
    const retrievedSpot = await SafeSpot.getSafeSpotById(nonExistentId);
    
    expect(retrievedSpot).toBeNull();
  });
});