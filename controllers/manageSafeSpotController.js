import SafeSpot from '../models/SafeSpot.js';
import { geocodeAddress } from '../utils/geoCoding.js';
import { getUsernameFromCookie } from '../middlewares/authHelper.js';
import axios from 'axios';
import dotenv from 'dotenv';
import UserDAO from '../models/UserDAO.js';

dotenv.config();

const validateSafeSpotFields = (name, address, city, state, maxCapacity) => {
  if (!name || !address || !city || !state || !maxCapacity) {
    return {
      isValid: false,
      message: 'Missing required fields'
    };
  }
  return { isValid: true };
};

const validateOccupancy = (currentOccupancy, maxCapacity) => {
  if (parseInt(currentOccupancy) > parseInt(maxCapacity)) {
    return {
      isValid: false,
      message: 'Current occupancy cannot exceed maximum capacity'
    };
  }
  return { isValid: true };
};

const checkNameUniqueness = async (name) => {
  const existingSafeSpot = await SafeSpot.getSafeSpots({ name });
  if (existingSafeSpot.length > 0) {
    return {
      isUnique: false,
      message: 'A safe spot with this name already exists'
    };
  }
  return { isUnique: true };
};

const formatSafeSpotData = (body, username, geocodeResult) => {
  const { 
    name, address, city, state, maxCapacity, currentOccupancy,
    foodSupplies, medicalSupport, waterSupplies, shelterBedding
  } = body;
  
  return {
    name,
    address,
    city,
    state,
    location: {
      type: 'Point',
      coordinates: [geocodeResult.lng, geocodeResult.lat]
    },
    createdBy: username,
    maxCapacity: parseInt(maxCapacity),
    currentOccupancy: parseInt(currentOccupancy) || 0,
    resources: {
      foodSupplies: Boolean(foodSupplies),
      medicalSupport: Boolean(medicalSupport),
      waterSupplies: Boolean(waterSupplies),
      shelterBedding: Boolean(shelterBedding)
    }
  };
};

const notifyClients = (io, action, safeSpot) => {
  if (io) {
    io.emit('safespot_update', { 
      action,
      safeSpot 
    });
  }
};

// Render Manage Safe Spot page
const getManageSafeSpotPage = async (req, res) => {
  try {
    const username = await getUsernameFromCookie(req);
    if (!username) {
      return res.status(401).send('Invalid token');
    }
    
    const userDAO = UserDAO.getInstance();
    const user = await userDAO.findByUsername(username);
    
    res.render('safeSpotView', { 
      currentUsername: username, 
      status: user.status || 'undefined',
      currentView: 'manage',
    });
  } catch (error) {
    console.error('Error rendering Manage Safe Spot page:', error);
    res.status(500).send('Server error');
  }
};

// Authenticate user for safe spot operations
const authenticateUser = async (req) => {
  const username = await getUsernameFromCookie(req);
  if (!username) {
    return { success: false, message: 'Invalid token' };
  }
  return { success: true, username };
};

// Validate safe spot creation data
const validateCreateSafeSpotData = async (body) => {
  const { name, address, city, state, maxCapacity, currentOccupancy } = body;
  
  // Validate required fields
  const fieldsValidation = validateSafeSpotFields(name, address, city, state, maxCapacity);
  if (!fieldsValidation.isValid) {
    return { success: false, message: fieldsValidation.message };
  }
  
  // Validate name uniqueness
  const uniquenessCheck = await checkNameUniqueness(name);
  if (!uniquenessCheck.isUnique) {
    return { success: false, message: uniquenessCheck.message };
  }
  
  // Validate occupancy
  const occupancyValidation = validateOccupancy(currentOccupancy, maxCapacity);
  if (!occupancyValidation.isValid) {
    return { success: false, message: occupancyValidation.message };
  }
  
  return { success: true };
};

// Process safe spot creation
const processSafeSpotCreation = async (body, username) => {
  // Geocode address
  const { address, city, state } = body;
  const geocodeResult = await geocodeAddress(address, city, state);
  
  if (!geocodeResult.success) {
    return { 
      success: false, 
      message: 'Could not validate address location' 
    };
  }
  
  // Format and create safe spot
  const safeSpotData = formatSafeSpotData(body, username, geocodeResult);
  const newSafeSpot = await SafeSpot.createSafeSpot(safeSpotData);
  
  return { 
    success: true, 
    safeSpot: newSafeSpot 
  };
};

// Create a new safe spot - Main controller function
// const createSafeSpot = async (req, res) => {
//   try {
//     // Authenticate user
//     const authResult = await authenticateUser(req);
//     if (!authResult.success) {
//       return res.status(401).json({ 
//         success: false, 
//         message: authResult.message 
//       });
//     }
    
//     // Validate input data
//     const validationResult = await validateCreateSafeSpotData(req.body);
//     if (!validationResult.success) {
//       return res.status(400).json({
//         success: false,
//         message: validationResult.message
//       });
//     }
    
//     // Process creation
//     const processResult = await processSafeSpotCreation(req.body, authResult.username);
//     if (!processResult.success) {
//       return res.status(400).json({
//         success: false,
//         message: processResult.message
//       });
//     }
    
//     // Notify clients and respond
//     notifyClients(req.io, 'create', processResult.safeSpot);
    
//     res.status(201).json({
//       success: true,
//       message: 'Safe spot created successfully',
//       safeSpot: processResult.safeSpot
//     });
//   } catch (error) {
//     console.error('Error creating safe spot:', error);
//     res.status(500).json({
//       success: false,
//       message: 'Server error'
//     });
//   }
// };
const createSafeSpot = async (req, res) => {
  try {
    const authResult = await authenticateUser(req);
    if (!authResult.success) return respondUnauthorized(res, authResult.message);

    const validationResult = await validateCreateSafeSpotData(req.body);
    if (!validationResult.success) return respondBadRequest(res, validationResult.message);

    const creationResult = await processSafeSpotCreation(req.body, authResult.username);
    if (!creationResult.success) return respondBadRequest(res, creationResult.message);

    notifyClients(req.io, 'create', creationResult.safeSpot);

    return res.status(201).json({
      success: true,
      message: 'Safe spot created successfully',
      safeSpot: creationResult.safeSpot
    });
  } catch (error) {
    console.error('Error creating safe spot:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

function respondUnauthorized(res, message) {
  return res.status(401).json({ success: false, message });
}

function respondBadRequest(res, message) {
  return res.status(400).json({ success: false, message });
}


// Update an existing safe spot
const updateSafeSpot = async (req, res) => {
  try {
    const authResult = await authenticateUser(req);
    if (!authResult.success) return respondUnauthorized(res, authResult.message);
    const { id } = req.params;
    const result = await SafeSpot.validateAndUpdateSafeSpot(id, req.body, authResult.username);
    if (!result.success) return respondBadRequest(res, result.message);
    notifyClients(req.io, 'update', result.safeSpot);
    return res.json({success: true, message: 'Safe spot updated successfully', safeSpot: result.safeSpot});
  } catch (error) {
    console.error('Error updating safe spot:', error);
    return res.status(500).json({success: false, message: 'Server error'
    });
  }
};

// Get all safe spots
const getSafeSpots = async (req, res) => {
  try {
    const username = await getUsernameFromCookie(req);
    if (!username) {
      return res.status(401).json({ success: false, message: 'Invalid token' });
    }
    
    // Get all safe spots
    const safeSpots = await SafeSpot.getSafeSpots();
    
    res.json({
      success: true,
      safeSpots: safeSpots
    });
  } catch (error) {
    console.error('Error getting safe spots:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

export {
  getManageSafeSpotPage,
  createSafeSpot,
  updateSafeSpot,
  getSafeSpots,
};