// SafeSpotService - Handles all data operations and API interactions
class SafeSpotService {
  // Load all safe spots from the API
  static async loadSafeSpots() {
    try {
      const response = await axios.get('/safe-spots');
      if (response.data.success) {
        return response.data.safeSpots.map(spot => this.formatSafeSpotData(spot));
      } else {
        console.error('Error loading safe spots:', response.data.message);
        return [];
      }
    } catch (error) {
      console.error('Error loading safe spots:', error);
      return [];
    }
  }

  // Create a new safe spot
  static async createSafeSpot(formData) {
    try {
      // Get address information using reverse geocoding
      const addressInfo = await this.reverseGeocode(formData.coordinates[0], formData.coordinates[1]);
      if (!addressInfo.success) {
        throw new Error('Could not determine the address for this location.');
      }
      
      // Create the safe spot object with address information
      const safeSpotData = {
        name: formData.name,
        address: addressInfo.address || "Address unavailable",
        city: addressInfo.city || "City unavailable",
        state: addressInfo.state || "State unavailable",
        maxCapacity: formData.maxCapacity,
        currentOccupancy: formData.currentOccupancy,
        foodSupplies: formData.resources.foodSupplies,
        medicalSupport: formData.resources.medicalSupport,
        waterSupplies: formData.resources.waterSupplies,
        shelterBedding: formData.resources.shelterBedding,
        location: {
          type: 'Point',
          coordinates: formData.coordinates
        }
      };
      
      // Send to API
      const response = await axios.post('/safe-spots', safeSpotData);
      
      if (response.data.success) {
        return {
          success: true,
          safeSpot: this.formatSafeSpotData(response.data.safeSpot)
        };
      } else {
        return {
          success: false,
          message: response.data.message
        };
      }
    } catch (error) {
      console.error('Error creating safe spot:', error);
      return {
        success: false,
        message: error.response?.data?.message || error.message
      };
    }
  }

  // Update an existing safe spot
  static async updateSafeSpot(spotId, formData) {
    try {
      const response = await axios.put(`/safe-spots/${spotId}`, formData);
      
      if (response.data.success) {
        return {
          success: true,
          safeSpot: this.formatSafeSpotData(response.data.safeSpot)
        };
      } else {
        return {
          success: false,
          message: response.data.message
        };
      }
    } catch (error) {
      console.error('Error updating safe spot:', error);
      return {
        success: false,
        message: error.response?.data?.message || error.message
      };
    }
  }

  // Helper function for reverse geocoding
  static async reverseGeocode(lng, lat) {
    try {
      const apiUrl = `https://api.mapbox.com/geocoding/v5/mapbox.places/${lng},${lat}.json?access_token=${mapboxgl.accessToken}`;
      const response = await axios.get(apiUrl);
      const data = response.data;
      
      if (data.features && data.features.length > 0) {
        // Extract address components
        const place = data.features[0];
        let address = '';
        let city = '';
        let state = '';
        
        // Parse the place context to find city and state
        if (data.features[0].context) {
          for (const context of data.features[0].context) {
            if (context.id.startsWith('place')) {
              city = context.text;
            } else if (context.id.startsWith('region')) {
              state = context.text;
            }
          }
        }
        
        // Get street address
        if (data.features[0].place_name) {
          const parts = data.features[0].place_name.split(',');
          if (parts.length > 0) {
            address = parts[0].trim();
          }
        }
        
        return {
          address: address,
          city: city,
          state: state,
          success: true
        };
      }
      
      return {
        success: false,
        error: 'Could not find address for this location'
      };
    } catch (error) {
      console.error('Reverse geocoding error:', error);
      return {
        success: false,
        error: 'Failed to get address information'
      };
    }
  }

  // Format safe spot data consistently
  static formatSafeSpotData(safeSpot) {
    return {
      id: safeSpot._id,
      name: safeSpot.name,
      coordinates: safeSpot.location.coordinates,
      resources: {
        medicalSupport: safeSpot.medicalSupport || safeSpot.resources?.medicalSupport || false,
        foodSupplies: safeSpot.foodSupplies || safeSpot.resources?.foodSupplies || false,
        waterSupplies: safeSpot.waterSupplies || safeSpot.resources?.waterSupplies || false,
        shelterBedding: safeSpot.shelterBedding || safeSpot.resources?.shelterBedding || false
      },
      capacity: {
        max: safeSpot.maxCapacity,
        current: safeSpot.currentOccupancy
      },
      createdBy: safeSpot.createdBy
    };
  }
}

export default SafeSpotService;