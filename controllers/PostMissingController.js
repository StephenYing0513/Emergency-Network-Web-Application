import MissingUserDAO from '../models/MissingUserDAO.js';
import UserDAO from '../models/UserDAO.js';
import { getUsernameFromCookie } from '../middlewares/authHelper.js';
import gm from 'gm';
import { promisify } from 'util';

const missingUserDAO = new MissingUserDAO(process.env.MONGO_URI);
const userDAO = new UserDAO(process.env.MONGO_URI);

// Get all missing citizens
const getAllMissingCitizens = async (req, res) => {
    try {
        const missingCitizens = await missingUserDAO.getAllMissingCitizens();
        const userDAO = UserDAO.getInstance();
        
        // Step 1: Collect all usernames from missing citizens
        const usernames = missingCitizens.map(citizen => citizen.username);
        
        // Step 2: Batch query users to get their account status
        const allUsers = await userDAO.getUsersByUsernames(usernames);
        const userMap = new Map(allUsers.map(user => [user.username, user]));
        
        // Step 3: Filter out missing citizens who are inactive
        const activeMissingCitizens = missingCitizens.filter(citizen => {
            const user = userMap.get(citizen.username);
            return user && user.accountStatus !== "Inactive";
        });
        
        if (req.headers.accept === 'application/json' || req.query.format === 'json') {
            return res.status(200).json(activeMissingCitizens);
        }
        
        const currentUsername = await getUsernameFromCookie(req);
        res.render('missing-citizen', { missingCitizens: activeMissingCitizens, currentUsername });
    } catch (error) {
        console.error("Error in getAllMissingCitizens:", error);
        res.status(500).send('Server error');
    }
};

// Get form for posting missing citizen
const getPostMissingForm = async (req, res) => {
    try {
        const currentUsername = await getUsernameFromCookie(req);
        if (!currentUsername) {
            return res.status(401).send('Unauthorized');
        }
        
        // Get all citizens that are NOT already marked as missing
        const allUsers = await userDAO.searchCitizensByUsername('');
        const missingCitizens = await missingUserDAO.getAllMissingCitizens();
        
        // Create a set of usernames that are already marked as missing for quick lookup
        const missingUsernames = new Set(missingCitizens.map(citizen => citizen.username.toLowerCase()));
        
        // Filter out users that are already marked as missing AND users that are inactive
        const availableUsers = allUsers.filter(user => 
            !missingUsernames.has(user.username.toLowerCase()) && 
            user.accountStatus !== "Inactive"
        );
        
        res.render('post-missing', { currentUsername, allUsers: availableUsers });
    } catch (error) {
        console.error(error);
        res.status(500).send('Server error');
    }
};

// Main controller function to post missing citizen
const postMissingCitizen = async (req, res) => {
    try {
        // Authenticate user
        const authResult = await authenticateUser(req);
        if (!authResult.success) {
            return res.status(401).send('Unauthorized');
        }
        
        // Extract and validate form data
        const formData = extractFormData(req);
        const validationResult = await validateMissingCitizen(formData);
        
        if (!validationResult.success) {
            return handleValidationError(res, validationResult.errors);
        }
        
        // Process photo
        const photoResult = await handlePhotoProcessing(req.file);
        if (!photoResult.success) {
            return handleValidationError(res, photoResult.errors);
        }
        
        // Save missing citizen data
        const missingInfo = {
            gender: formData.gender,
            age: Number(formData.age),
            height: Number(formData.height),
            physicalFeatures: formData.physicalFeatures,
            photo: photoResult.processedPhoto
        };
        
        await missingUserDAO.markAsMissing(formData.username, missingInfo);
        
        // Send response
        return handleSuccessResponse(req, res);
        
    } catch (error) {
        return handleServerError(req, res, error);
    }
};

// Helper functions

// Authenticate user
const authenticateUser = async (req) => {
    const currentUsername = await getUsernameFromCookie(req);
    return {
        success: Boolean(currentUsername),
        username: currentUsername
    };
};

// Extract form data
const extractFormData = (req) => {
    const { username, gender, age, height, physicalFeatures } = req.body;
    return { username, gender, age, height, physicalFeatures };
};

// Validate missing citizen data
const validateMissingCitizen = async (formData) => {
    // Validate citizen information
    const missingInfo = {
        gender: formData.gender,
        age: Number(formData.age),
        height: Number(formData.height),
        physicalFeatures: formData.physicalFeatures
    };
    
    const infoErrors = missingUserDAO.validateMissingInfo(missingInfo);
    if (infoErrors.length > 0) {
        return { success: false, errors: infoErrors };
    }
    
    // Check if the citizen exists
    const citizenExists = await userDAO.userExists(formData.username);
    if (!citizenExists) {
        return { success: false, errors: ['Citizen does not exist'] };
    }
    
    // Check if citizen is already marked as missing
    const isAlreadyMissing = await missingUserDAO.isAlreadyMissing(formData.username);
    if (isAlreadyMissing) {
        return { success: false, errors: ['Citizen is already marked as missing'] };
    }
    
    return { success: true };
};

// Handle photo validation and processing
const handlePhotoProcessing = async (photo) => {
    // Validate photo exists
    if (!photo) {
        return { success: false, errors: ['Photo is required'] };
    }
    
    // Validate photo format/size
    const photoErrors = missingUserDAO.validatePhoto(photo);
    if (photoErrors.length > 0) {
        return { success: false, errors: photoErrors };
    }
    
    // Process the photo
    try {
        const processedPhoto = await processPhoto(photo);
        return { success: true, processedPhoto };
    } catch (error) {
        console.error("Error processing photo:", error);
        return { success: false, errors: ['Error processing photo'] };
    }
};

// Handle validation error responses
const handleValidationError = (res, errors) => {
    return res.status(400).json({ errors });
};

// Handle success response
const handleSuccessResponse = (req, res) => {
    if (req.headers.accept === 'application/json' || req.query.format === 'json') {
        console.log("Returning JSON response");
        return res.status(200).json({ 
            success: true, 
            redirect: "/missing-citizen",
            message: "Citizen marked as missing successfully" 
        });
    } else {
        console.log("Redirecting to missing-citizen page");
        return res.redirect('/missing-citizen');
    }
};

// Handle server error responses
const handleServerError = (req, res, error) => {
    console.error("Error in postMissingCitizen:", error);
    
    if (req.headers.accept === 'application/json' || req.query.format === 'json') {
        return res.status(500).json({ 
            success: false, 
            message: "Server error occurred", 
            error: error.message 
        });
    } else {
        return res.status(500).send('Server error: ' + error.message);
    }
};

// Process photo to ensure it meets requirements using GM
const processPhoto = async (photo) => {
    try {
        // Read the photo buffer
        const buffer = photo.buffer;
        
        // Use a simpler GM implementation with proper error handling
        return new Promise((resolve, reject) => {
            // Create a temporary filename for GM to work with
            const tempFilename = `temp_${Date.now()}.jpg`;
            
            // Use GM with the buffer directly (avoiding stream issues)
            gm(buffer, tempFilename)
                .resize(300, 300, '^')    // ^ means maintain aspect ratio but ensure minimum dimensions
                .gravity('Center')         // Center the image
                .crop(300, 300)           // Crop to make it a perfect square
                .quality(80)              // Set JPEG quality for compression
                .toBuffer('JPEG', (err, processedBuffer) => {
                    if (err) {
                        console.error("GM error:", err);
                        // Fallback to original buffer if processing fails
                        resolve(buffer);
                    } else {
                        resolve(processedBuffer);
                    }
                });
        });
    } catch (error) {
        console.error("Error in processPhoto:", error);
        // Return original buffer as fallback
        return photo.buffer;
    }
};

export { getAllMissingCitizens, getPostMissingForm, postMissingCitizen };