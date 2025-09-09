import mongoose from 'mongoose';
import { geocodeAddress } from '../utils/geoCoding.js';

// Schema components
const createLocationSchema = () => ({
  type: {
    type: String,
    enum: ['Point'],
    default: 'Point'
  },
  coordinates: {
    type: [Number], // [longitude, latitude]
    required: true
  }
});

const createResourcesSchema = () => ({
  foodSupplies: {
    type: Boolean,
    default: false
  },
  medicalSupport: {
    type: Boolean,
    default: false
  },
  waterSupplies: {
    type: Boolean,
    default: false
  },
  shelterBedding: {
    type: Boolean,
    default: false
  }
});

const createAddressSchema = () => ({
  address: {
    type: String,
    required: true,
    trim: true
  },
  city: {
    type: String,
    required: true,
    trim: true
  },
  state: {
    type: String,
    required: true,
    trim: true
  }
});

const createCapacitySchema = () => ({
  maxCapacity: {
    type: Number,
    required: true,
    min: 1
  },
  currentOccupancy: {
    type: Number,
    required: true,
    default: 0,
    min: 0
  }
});

const addCapacityValidation = (schema) => {
  schema.path('currentOccupancy').validate({
    validator: function(value) {
      // If this is an update operation and maxCapacity is being set simultaneously
      if (this.isModified && this.isModified('maxCapacity')) {
        return value <= this.maxCapacity;
      }
      
      // For new documents or updates where maxCapacity isn't changed
      const maxCapacity = this.maxCapacity;
      if (maxCapacity !== undefined) {
        return value <= maxCapacity;
      }
      
      // If we can't determine maxCapacity, consider it valid and let other validations handle it
      return true;
    },
    message: 'Current occupancy cannot exceed maximum capacity'
  });
};

// Create the complete schema with the components
const createSafeSpotSchema = () => {
  const schema = new mongoose.Schema({
    name: {type: String, required: true, unique: true, trim: true},
    ...createAddressSchema(),
    location: createLocationSchema(),
    ...createCapacitySchema(),
    resources: createResourcesSchema(),
    createdAt: { type: Date, default: Date.now},
    updatedAt: {type: Date, default: Date.now}
  });
  // Add index for geospatial queries
  schema.index({ location: '2dsphere' });
  // Add validation for capacity
  addCapacityValidation(schema);
  return schema;
};

class SafeSpot {
  constructor() {
    this.safeSpotSchema = createSafeSpotSchema();
    this.model = mongoose.model('SafeSpot', this.safeSpotSchema);
  }

  async createSafeSpot(safeSpotData) {
    const newSafeSpot = new this.model(safeSpotData);
    return newSafeSpot.save();
  }

  async updateSafeSpot(id, updateData) {
    updateData.updatedAt = new Date();
    return this.model.findByIdAndUpdate(
      id, 
      updateData, 
      { new: true, runValidators: true }
    );
  }

  async getSafeSpotById(id) {
    return this.model.findById(id);
  }

  async getSafeSpots(filters = {}) {
    const query = {};
    
    if (filters.name) {
      query.name = { $regex: filters.name, $options: 'i' }; // Case insensitive search
    }
    
    return this.model.find(query).sort({ updatedAt: -1 });
  }

  async findSafeSpotsNearby(lat, lng, maxDistance = 10000) { // maxDistance in meters
    return this.model.find({
      location: {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [lng, lat] // MongoDB uses [longitude, latitude]
          },
          $maxDistance: maxDistance
        }
      }
    });
  }

  async validateAndUpdateSafeSpot(id, updateData) {
    const safeSpot = await this.getSafeSpotById(id);
    if (!safeSpot) {
      return { success: false, message: 'Safe spot not found' };
    }
    
    if (updateData.currentOccupancy !== undefined && 
        updateData.currentOccupancy > (updateData.maxCapacity || safeSpot.maxCapacity)) {
      return { success: false, message: 'Current occupancy cannot exceed maximum capacity' };
    }
    
    const safeSpotUpdate = this.formatUpdateData(updateData, safeSpot);
    
    // If address components are updated, geocode and update location
    if (updateData.address || updateData.city || updateData.state) {
      const geocodeResult = await this.geocodeUpdatedAddress(updateData, safeSpot);
      if (!geocodeResult.success) {
        return geocodeResult; // Return error from geocoding
      }
      safeSpotUpdate.location = geocodeResult.location;
    }
    
    const updatedSafeSpot = await this.updateSafeSpot(id, safeSpotUpdate);
    return { success: true, safeSpot: updatedSafeSpot };
  }

  formatUpdateData(updateData, currentSafeSpot) {
    const update = {};
    
    // Copy simple fields if they exist
    if (updateData.name) update.name = updateData.name;
    if (updateData.maxCapacity) update.maxCapacity = parseInt(updateData.maxCapacity);
    if (updateData.currentOccupancy !== undefined) update.currentOccupancy = parseInt(updateData.currentOccupancy);
    
    // Update address fields
    if (updateData.address) update.address = updateData.address;
    if (updateData.city) update.city = updateData.city;
    if (updateData.state) update.state = updateData.state;
    
    // Update resources if they're provided
    if (updateData.resources) {
      update.resources = {
        foodSupplies: updateData.resources.foodSupplies === true,
        medicalSupport: updateData.resources.medicalSupport === true,
        waterSupplies: updateData.resources.waterSupplies === true,
        shelterBedding: updateData.resources.shelterBedding === true
      };
    }
    
    update.updatedAt = new Date();
    return update;
  }

  async geocodeUpdatedAddress(updateData, currentSafeSpot) {
    const address = updateData.address || currentSafeSpot.address;
    const city = updateData.city || currentSafeSpot.city;
    const state = updateData.state || currentSafeSpot.state;
    
    try {
      const geocodeResult = await geocodeAddress(address, city, state);
      if (!geocodeResult.success) {
        return { success: false, message: 'Could not validate address location' };
      }
      
      return {
        success: true, 
        location: {
          type: 'Point',
          coordinates: [geocodeResult.lng, geocodeResult.lat]
        }
      };
    } catch (error) {
      return { success: false, message: 'Error geocoding address' };
    }
  }
}

const safeSpot = new SafeSpot();
export default safeSpot;