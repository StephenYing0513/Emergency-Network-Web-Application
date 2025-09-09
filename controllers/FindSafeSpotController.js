import SafeSpot from '../models/SafeSpot.js';
import { getUsernameFromCookie } from '../middlewares/authHelper.js';
import UserDAO from '../models/UserDAO.js';

const getFindSafeSpotPage = async (req, res) => {
  try {
    const username = await getUsernameFromCookie(req);
    if (!username) {
      return res.status(401).send('Invalid token');
    }
    
    const userDAO = UserDAO.getInstance();
    // const user = await userDAO.findByUsername(username);
    
    res.render('findSafeSpotView', { 
      currentUsername: username, 
      // status: user.status || 'undefined',
      currentView: 'find'
    });
  } catch (error) {
    console.error('Error rendering Find Safe Spot page:', error);
    res.status(500).send('Server error');
  }
};

const findNearbySafeSpots = async (req, res) => {
  try {
    const username = await getUsernameFromCookie(req);
    if (!username) return respondUnauthorized(res);

    const queryParams = parseAndValidateQuery(req.query);
    if (!queryParams.success) return res.status(400).json(queryParams);

    const { latitude, longitude, distance } = queryParams;

    const safeSpots = await SafeSpot.findSafeSpotsNearby(latitude, longitude, distance);
    const formattedSpots = formatSafeSpotsResponse(safeSpots);

    return res.json({
      success: true,
      safeSpots: formattedSpots
    });
  } catch (error) {
    console.error('Error finding nearby safe spots:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};
function respondUnauthorized(res) {
  return res.status(401).json({ success: false, message: 'Invalid token' });
}

function parseAndValidateQuery(query) {
  const { lat, lng, maxDistance } = query;

  if (!lat || !lng) {
    return {
      success: false,
      message: 'Latitude and longitude are required'
    };
  }

  return {
    success: true,
    latitude: parseFloat(lat),
    longitude: parseFloat(lng),
    distance: maxDistance ? parseInt(maxDistance) : 10000 // default 10km
  };
}

function formatSafeSpotsResponse(spots) {
  return spots.map(spot => ({
    id: spot._id,
    name: spot.name,
    address: spot.address,
    city: spot.city,
    state: spot.state,
    location: {
      type: 'Point',
      coordinates: spot.location.coordinates
    },
    createdBy: spot.createdBy,
    maxCapacity: spot.maxCapacity,
    currentOccupancy: spot.currentOccupancy,
    resources: {
      foodSupplies: spot.resources.foodSupplies,
      medicalSupport: spot.resources.medicalSupport,
      waterSupplies: spot.resources.waterSupplies,
      shelterBedding: spot.resources.shelterBedding
    }
  }));
}


export {
  getFindSafeSpotPage,
  findNearbySafeSpots
};