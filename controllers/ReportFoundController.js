import MissingUserDAO from '../models/MissingUserDAO.js';
import { getUsernameFromCookie } from '../middlewares/authHelper.js';
import { io } from '../app.js';

const missingUserDAO = new MissingUserDAO(process.env.MONGO_URI);

// Get specific missing citizen profile
const getMissingCitizenProfile = async (req, res) => {
    try {
        const { username } = req.params;
        const currentUsername = await getUsernameFromCookie(req);
        
        // Get the missing citizen
        const citizen = await missingUserDAO.getMissingCitizenByUsername(username);
        
        if (!citizen) {
            if (req.headers.accept === 'application/json' || req.query.format === 'json') {
                return res.status(404).json({ success: false, message: 'Missing citizen not found' });
            }
            return res.status(404).send('Missing citizen not found');
        }
        
        if (req.headers.accept === 'application/json' || req.query.format === 'json') {
            return res.status(200).json(citizen);
        }
        
        res.render('missing-profile', { citizen, currentUsername });
    } catch (error) {
        console.error("Error in getMissingCitizenProfile:", error);
        if (req.headers.accept === 'application/json' || req.query.format === 'json') {
            return res.status(500).json({ success: false, message: 'Server error', error: error.message });
        }
        res.status(500).send('Server error');
    }
};

// Update physical features of a missing citizen
const updatePhysicalFeatures = async (req, res) => {
    try {
        const { username } = req.params;
        const { physicalFeatures } = req.body;
        const currentUsername = await getUsernameFromCookie(req);
        
        if (!currentUsername) {
            return res.status(401).json({ success: false, message: 'Unauthorized' });
        }
        
        if (!physicalFeatures || physicalFeatures.trim() === '') {
            return res.status(400).json({ success: false, message: 'Physical features cannot be empty' });
        }
        
        // Check if the citizen exists and is marked as missing
        const citizen = await missingUserDAO.getMissingCitizenByUsername(username);
        if (!citizen) {
            return res.status(404).json({ success: false, message: 'Missing citizen not found' });
        }
        
        // Update the physical features
        await missingUserDAO.updatePhysicalFeatures(username, physicalFeatures);
        
        res.status(200).json({
            success: true,
            message: 'Physical features updated successfully'
        });
    } catch (error) {
        console.error("Error in updatePhysicalFeatures:", error);
        res.status(500).json({
            success: false,
            message: 'Server error',
            error: error.message
        });
    }
};

// Mark a missing citizen as found and delete the missing profile
const markAsFound = async (req, res) => {
    try {
        const { username } = req.params;
        const currentUsername = await getUsernameFromCookie(req);
        
        if (!currentUsername) {
            return res.status(401).json({ success: false, message: 'Unauthorized - Please log in' });
        }
        
        console.log(`User ${currentUsername} attempting to mark ${username} as found`);
        
        // Check if the citizen exists and is marked as missing
        const citizen = await missingUserDAO.getMissingCitizenByUsername(username);
        if (!citizen) {
            return res.status(404).json({ success: false, message: 'Missing citizen not found' });
        }
        
        // Mark as found and remove missing profile
        await missingUserDAO.markAsFound(username);
        
        res.status(200).json({
            success: true,
            message: 'Citizen marked as found successfully'
        });
    } catch (error) {
        console.error("Error in markAsFound:", error);
        res.status(500).json({
            success: false,
            message: 'Server error',
            error: error.message
        });
    }
};

// Main controller function to play sound alert
const playSoundAlert = async (req, res) => {
    try {
        // Set response header for consistent format
        setJsonResponseHeader(res);
        
        // Authenticate user
        const authResult = await authenticateUser(req);
        if (!authResult.success) {
            return createErrorResponse(res, 401, 'Unauthorized');
        }
        
        // Extract parameters
        const { username } = req.params;
        const currentUsername = authResult.username;
        
        // Validate missing citizen
        const validationResult = await validateMissingCitizen(username);
        if (!validationResult.success) {
            return createErrorResponse(res, validationResult.status, validationResult.message);
        }
        
        // Check if citizen is online
        if (!validationResult.citizen.isOnline) {
            return createErrorResponse(res, 400, 'The missing citizen is currently offline');
        }
        
        // Log action
        logAlertAction(currentUsername, username);
        
        // Send alert
        sendSoundAlert(username, currentUsername);
        
        // Return success response
        return createSuccessResponse(res);
        
    } catch (error) {
        return handleServerError(res, error);
    }
};

// Helper functions for playSoundAlert

// Set JSON response header
const setJsonResponseHeader = (res) => {
    res.setHeader('Content-Type', 'application/json');
};

// Authenticate user
const authenticateUser = async (req) => {
    const currentUsername = await getUsernameFromCookie(req);
    return {
        success: Boolean(currentUsername),
        username: currentUsername
    };
};

// Validate missing citizen
const validateMissingCitizen = async (username) => {
    const citizen = await missingUserDAO.getMissingCitizenByUsername(username);
    
    if (!citizen) {
        return {
            success: false,
            status: 404,
            message: 'Missing citizen not found or no longer marked as missing'
        };
    }
    
    return {
        success: true,
        citizen
    };
};

// Log alert action
const logAlertAction = (currentUsername, targetUsername) => {
    console.log(`User ${currentUsername} triggered sound alert for ${targetUsername}`);
};

// Send sound alert via socket
const sendSoundAlert = (username, triggeredBy) => {
    io.to(username).emit('play-sound', {
        username: username,
        triggeredBy: triggeredBy
    });
};

// Create error response
const createErrorResponse = (res, status, message) => {
    return res.status(status).json({ 
        success: false, 
        message: message 
    });
};

// Create success response
const createSuccessResponse = (res) => {
    return res.status(200).json({
        success: true,
        message: 'Sound alert sent successfully'
    });
};

// Handle server error
const handleServerError = (res, error) => {
    console.error("Error in playSoundAlert:", error);
    return res.status(500).json({
        success: false,
        message: 'Server error',
        error: error.message
    });
};

export { getMissingCitizenProfile, updatePhysicalFeatures, markAsFound, playSoundAlert };