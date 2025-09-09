import axios from 'axios';
import dotenv from 'dotenv';

dotenv.config();

export const geocodeAddress = async (address, city, state) => {
  try {
    const fullAddress = `${address}, ${city}, ${state}`;
    const encodedAddress = encodeURIComponent(fullAddress);
    
    const response = await axios.get(
      `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodedAddress}.json?access_token=${process.env.MAPBOX_ACCESS_TOKEN}`
    );
    
    if (response.data.features && response.data.features.length > 0) {
      const coordinates = response.data.features[0].center;
      return {
        lng: coordinates[0],
        lat: coordinates[1],
        success: true
      };
    } else {
      return { success: false, error: 'Address not found' };
    }
  } catch (error) {
    console.error('Geocoding error:', error.message);
    return { success: false, error: 'Failed to geocode address' };
  }
};