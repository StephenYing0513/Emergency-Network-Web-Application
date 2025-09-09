import { getUsernameFromCookie } from '../middlewares/authHelper.js';
import UserDAO from '../models/UserDAO.js';
import EmergencyReport from '../models/EmergencyReport.js';
import { sendEmails } from '../utils/emailSender.js';
import jwt from 'jsonwebtoken';
import gm from 'gm';  // GraphicsMagick for image processing
import { promisify } from 'util';
import fs from 'fs';
import path from 'path';
import { io } from '../app.js';  // Import the io instance

// Process image using GraphicsMagick similar to Missing Citizen
const processImage = async (imageBuffer) => {
  try {
    return new Promise((resolve, reject) => {
      const tempFileName = `temp_${Date.now()}.jpg`;
      
      gm(imageBuffer, tempFileName)
        .resize(800, 600, '>')  // resize to max dimensions while maintaining aspect ratio
        .quality(85)           // set JPEG quality
        .toBuffer('JPEG', (err, processedBuffer) => {
          if (err) {
            console.error("Error processing image:", err);
            // Return original as fallback
            resolve(imageBuffer);
          } else {
            resolve(processedBuffer);
          }
        });
    });
  } catch (error) {
    console.error("Error in processImage:", error);
    return imageBuffer; // Return original as fallback
  }
};

// Helper to check if a report has legacy image paths and needs migration
// const checkAndMigrateImages = async (report) => {
//   // Only process if the report has images and they are in the old string format
//   if (report.images && report.images.length > 0 && typeof report.images[0] === 'string') {
//     try {
//       console.log(`Migrating ${report.images.length} legacy images for report ${report._id}`);
//       const newImages = [];
//       const publicDir = path.join(process.cwd(), 'public');
      
//       // Process each old image path
//       for (const imagePath of report.images) {
//         try {
//           // Build absolute path from relative URL
//           const absolutePath = path.join(publicDir, imagePath);
          
//           // Check if file exists
//           if (fs.existsSync(absolutePath)) {
//             // Read the file
//             const imageBuffer = fs.readFileSync(absolutePath);
            
//             // Process the image
//             const processedBuffer = await processImage(imageBuffer);
            
//             // Determine content type from file extension
//             let contentType = 'image/jpeg'; // Default
//             if (imagePath.endsWith('.png')) contentType = 'image/png';
//             else if (imagePath.endsWith('.gif')) contentType = 'image/gif';
            
//             // Add to new images array
//             newImages.push({
//               data: processedBuffer,
//               contentType
//             });
            
//             // Optionally delete the old file
//             // fs.unlinkSync(absolutePath);
//           } else {
//             console.log(`Legacy image file not found: ${absolutePath}`);
//           }
//         } catch (err) {
//           console.error(`Error processing legacy image: ${imagePath}`, err);
//         }
//       }
      
//       // Update the report with new image format if we have any successful migrations
//       if (newImages.length > 0) {
//         await EmergencyReport.model.findByIdAndUpdate(
//           report._id,
//           { $set: { images: newImages } }
//         );
//         console.log(`Successfully migrated ${newImages.length} images for report ${report._id}`);
        
//         // Update the in-memory report object too
//         report.images = newImages;
//       }
//     } catch (err) {
//       console.error(`Error in migration for report ${report._id}:`, err);
//     }
//   }
  
//   return report;
// };
const checkAndMigrateImages = async (report) => {
  if (!needsMigration(report)) return report;

  try {
    console.log(`Migrating ${report.images.length} legacy images for report ${report._id}`);
    const migratedImages = await migrateLegacyImages(report.images, report._id);

    if (migratedImages.length > 0) {
      await updateReportImages(report._id, migratedImages);
      report.images = migratedImages; // update in-memory
    }
  } catch (err) {
    console.error(`Error in migration for report ${report._id}:`, err);
  }

  return report;
};
function needsMigration(report) {
  return report.images &&
         report.images.length > 0 &&
         typeof report.images[0] === 'string';
}

async function migrateLegacyImages(imagePaths, reportId) {
  const publicDir = path.join(process.cwd(), 'public');
  const newImages = [];

  for (const imagePath of imagePaths) {
    try {
      const absolutePath = path.join(publicDir, imagePath);
      if (!fs.existsSync(absolutePath)) {
        console.log(`Legacy image file not found: ${absolutePath}`);
        continue;
      }

      const imageBuffer = fs.readFileSync(absolutePath);
      const processedBuffer = await processImage(imageBuffer);
      const contentType = getContentTypeFromPath(imagePath);

      newImages.push({ data: processedBuffer, contentType });
    } catch (err) {
      console.error(`Error processing legacy image: ${imagePath}`, err);
    }
  }

  return newImages;
}

function getContentTypeFromPath(imagePath) {
  if (imagePath.endsWith('.png')) return 'image/png';
  if (imagePath.endsWith('.gif')) return 'image/gif';
  return 'image/jpeg'; // default
}

async function updateReportImages(reportId, newImages) {
  await EmergencyReport.model.findByIdAndUpdate(
    reportId,
    { $set: { images: newImages } }
  );
  console.log(`Successfully migrated ${newImages.length} images for report ${reportId}`);
}


// Render the main feed of emergency reports
export const getAllReportsPage = async (req, res) => {
  try {
    // Authenticate user
    const username = await getUsernameFromCookie(req);
    if (!username) {
      return res.status(401).send('Invalid token');
    }

    // Get user information and settings
    const userInfo = await getUserInfo(username);
    
    // Fetch and filter reports
    const filteredReports = await getFilteredReports(req.query.sort || 'date', userInfo);

    // Render the page
    renderEmergencyReportsPage(res, {
      user: userInfo.user,
      reports: filteredReports,
      currentSort: req.query.sort || 'date'
    });
  } catch (error) {
    console.error('[getAllReportsPage] error:', error);
    res.status(500).send('Server error');
  }
};

/**
 * Get user information and settings for reports page
 * @param {string} username - The username to fetch information for
 * @returns {Object} - User info with inactiveUsernames and admin status
 */
async function getUserInfo(username) {
  const userDAO = UserDAO.getInstance();
  const user = await userDAO.findByUsername(username);
  
  // Get inactive users and determine admin status
  const inactiveUsernames = await userDAO.getInactiveUsernames();
  const isAdmin = checkIfUserIsAdmin(user);
  
  return { user, inactiveUsernames, isAdmin };
}

/**
 * Fetch and filter reports based on sort method and user info
 * @param {string} sortMethod - The method to sort reports by
 * @param {Object} userInfo - User information including username and admin status
 * @returns {Array} - Filtered reports
 */
async function getFilteredReports(sortMethod, userInfo) {
  const reports = await fetchSortedReports(sortMethod);
  
  return filterReportsByVisibility(reports, {
    username: userInfo.user.username,
    isAdmin: userInfo.isAdmin,
    inactiveUsernames: userInfo.inactiveUsernames
  });
}

// Helper function to check if user is an admin
function checkIfUserIsAdmin(user) {
  return user.accountStatus === 'Active' && user.role === 'Administrator';
}

// Helper function to fetch and sort reports
async function fetchSortedReports(sortMethod) {
  if (sortMethod === 'date') {
    // Sort by createdAt descending
    return await EmergencyReport.model.find({})
      .sort({ createdAt: -1 })
      .exec();
  } 
  
  if (sortMethod === 'severity') {
    // We want "high" on top, then "medium", then "low"
    // plus within each severity, descending date
    const allReports = await EmergencyReport.model.find({}).exec();
    const severityMap = { high: 3, medium: 2, low: 1 };

    // Sort descending by severity rank, then descending by date
    allReports.sort((a, b) => {
      // Compare severity
      const sevDiff = severityMap[b.severity] - severityMap[a.severity];
      if (sevDiff !== 0) return sevDiff;
      // If same severity, compare createdAt descending
      return b.createdAt - a.createdAt;
    });

    return allReports;
  }
  
  // Default to date sort
  return await EmergencyReport.model.find({})
    .sort({ createdAt: -1 })
    .exec();
}

// Helper function to filter reports by visibility rules
function filterReportsByVisibility(reports, { username, isAdmin, inactiveUsernames }) {
  return reports.filter(report => {
    // If the current user is the author, show the report
    if (report.username === username) return true;
    
    // If the current user is an admin, show all reports
    if (isAdmin) return true;
    
    // For other cases, hide reports from inactive users
    return !inactiveUsernames.has(report.username);
  });
}

// Helper function to render the reports page
function renderEmergencyReportsPage(res, { user, reports, currentSort }) {
  res.render('emergencyReports', {
    username: user.username,
    status: user.status || 'undefined',
    reports,
    currentSort,
    userRole: user.role || 'Citizen' // Pass user role for client-side filtering
  });
}

// Render detail page
// export const getReportDetail = async (req, res) => {
//   try {
//     const username = await getUsernameFromCookie(req);
//     if (!username) {
//       return res.status(401).send('Invalid token');
//     }

//     // (Optional) fetch user info from DB
//     const userDAO = UserDAO.getInstance();
//     const userObj = await userDAO.findByUsername(username);
//     if (!userObj) {
//       return res.status(404).send('User not found');
//     }

//     const reportId = req.params.id;
//     let report = await EmergencyReport.findReportById(reportId);
//     if (!report) {
//       return res.status(404).send('Report not found');
//     }

//     // Check if report has legacy images that need migration
//     report = await checkAndMigrateImages(report);

//     // compute average severity if needed
//     const avg = EmergencyReport.computeAverageSeverity(report);
//     let aggregatedSeverity = 'N/A';
//     if (avg < 1.5) aggregatedSeverity = 'Low';
//     else if (avg < 2.5) aggregatedSeverity = 'Medium';
//     else aggregatedSeverity = 'High';

//     const userAlreadyVoted = report.votes.some(v => v.voter === username);

//     // Pass userObj.status to EJS as "status"
//     res.render('reportDetail', {
//       username: userObj.username,
//       status: userObj.status,
//       report,
//       aggregatedSeverity,
//       createdTime: new Date(report.createdAt).toLocaleString(),
//       userAlreadyVoted
//     });
//   } catch (error) {
//     console.error('[getReportDetail] error:', error);
//     return res.status(500).send('Server error');
//   }
// };
export const getReportDetail = async (req, res) => {
  try {
    const username = await getUsernameFromCookie(req);
    if (!username) return res.status(401).send('Invalid token');

    const userDAO = UserDAO.getInstance();
    const user = await fetchUser(userDAO, username, res);
    if (!user) return;

    const reportId = req.params.id;
    let report = await fetchReport(reportId, res);
    if (!report) return;

    report = await checkAndMigrateImages(report);

    const aggregatedSeverity = computeSeverityLabel(report);
    const userAlreadyVoted = hasUserVoted(report, username);

    return res.render('reportDetail', {
      username: user.username,
      status: user.status,
      report,
      aggregatedSeverity,
      createdTime: new Date(report.createdAt).toLocaleString(),
      userAlreadyVoted
    });
  } catch (error) {
    console.error('[getReportDetail] error:', error);
    return res.status(500).send('Server error');
  }
};
async function fetchUser(userDAO, username, res) {
  const user = await userDAO.findByUsername(username);
  if (!user) {
    res.status(404).send('User not found');
    return null;
  }
  return user;
}

async function fetchReport(reportId, res) {
  const report = await EmergencyReport.findReportById(reportId);
  if (!report) {
    res.status(404).send('Report not found');
    return null;
  }
  return report;
}

function computeSeverityLabel(report) {
  const avg = EmergencyReport.computeAverageSeverity(report);
  if (avg < 1.5) return 'Low';
  if (avg < 2.5) return 'Medium';
  return 'High';
}

function hasUserVoted(report, username) {
  return report.votes.some(v => v.voter === username);
}

// Render "Create new Report" page
export const getCreateReportPage = async (req, res) => {
  try {
    const username = await getUsernameFromCookie(req);
    if (!username) {
      return res.status(401).send('Invalid token');
    }
    const userDAO = UserDAO.getInstance();
    const user = await userDAO.findByUsername(username);

    res.render('createReport', {
      username: user.username,
      status: user.status || 'undefined'
    });
  } catch (error) {
    console.error('[getCreateReportPage] error:', error);
    res.status(500).send('Server error');
  }
};

// Handle form submission for new report
export const createReport = async (req, res) => {
  try {
    const username = await getUsernameFromCookie(req);
    // Validate form data
    const validationError = validateReportFormData(req.body);
    if (validationError) {return res.status(400).json({ success: false, message: validationError});}

    // Process images if any
    const processedImages = await processReportImages(req.files);
    if (Array.isArray(processedImages) && typeof processedImages[0] === 'string') {
      return res.status(400).json({success: false, message: processedImages[0]});
    }

    const report = await createReportInDatabase(username, req.body, processedImages);
    emitNewReportEvent(report, username);

    return res.status(201).json({success: true, message: 'Emergency report created successfully', report});
  } catch (err) {
    console.error('Error creating report:', err);
    res.status(500).json({success: false, message: 'Error creating report', error: err.message});
  }
};

// Helper function to validate form data
function validateReportFormData(formData) {
  const { title, description, severity } = formData;
  
  if (!title) return 'Title is required';
  if (!description) return 'Description is required';
  if (!severity) return 'Severity is required';
  if (!['low', 'medium', 'high'].includes(severity)) return 'Invalid severity level';
  
  return null;
}

// Helper function to process report images
async function processReportImages(files) {
  if (!files || files.length === 0) return [];
  
  const processedImages = [];
  
  for (const file of files) {
    // Validate file
    const imageErrors = EmergencyReport.validateImage(file);
    if (imageErrors.length > 0) {
      return [imageErrors[0]]; // Return error message as first item in array
    }
    
    // Process the image
    const processedBuffer = await processImage(file.buffer);
    
    // Add to processed images array
    processedImages.push({
      data: processedBuffer,
      contentType: file.mimetype
    });
  }
  
  return processedImages;
}

// Helper function to create report in database
async function createReportInDatabase(username, formData, processedImages) {
  const { title, description, severity } = formData;
  
  return await EmergencyReport.createReport({
    username,
    title,
    description,
    severity,
    images: processedImages
  });
}

// Helper function to emit socket event for new report
async function emitNewReportEvent(report, username) {
  // Get the user's account status for the socket event
  const userDAO = UserDAO.getInstance();
  const user = await userDAO.findByUsername(username);
  const accountStatus = user ? user.accountStatus : 'Active'; // Default to Active if not found
  
  // Emit socket event with account status
  if (io) {
    io.emit("newEmergencyReport", {
      ...report.toObject(),
      authorAccountStatus: accountStatus
    });
  }
}

// Delete an emergency report
export const deleteReport = async (req, res) => {
  try {
    const username = await getUsernameFromCookie(req);

    const { id } = req.params;
    const report = await EmergencyReport.findReportById(id);
    if (!report) {
      return res.status(404).json({ message: 'Report not found' });
    }

    if (report.username !== username) {
      return res.status(403).json({ message: 'Forbidden. Only the author can delete this report.' });
    }

    // Remove the report (images are stored in MongoDB so no separate cleanup needed)
    await EmergencyReport.deleteReportById(id);

    // Emit socket event for real-time updates
    if (io) {
      io.emit("deleteEmergencyReport", id);
    }

    return res.json({ message: 'Report deleted successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error deleting report' });
  }
};

/**
 * Vote on a report severity
 */
// export const voteOnReport = async (req, res) => {
//   try {
//     const username = await getUsernameFromCookie(req);
//     if (!username) {
//       return res.status(401).send('Invalid token');
//     }

//     const { severity } = req.body;
//     const reportId = req.params.id;

//     // Validate severity input
//     if (!isValidSeverity(severity)) {
//       return res.status(400).json({ message: 'Invalid severity vote' });
//     }

//     // Find the report and check if user already voted
//     const { report, error } = await findReportAndCheckVote(reportId, username);
//     if (error) {
//       return res.status(error.status).json({ 
//         success: false, 
//         message: error.message 
//       });
//     }

//     // Calculate old average severity
//     const oldAvg = EmergencyReport.computeAverageSeverity(report);

//     // Cast the vote
//     const updatedReport = await EmergencyReport.voteOnReport(reportId, username, severity);

//     // Handle high severity notifications
//     await handleHighSeverityNotifications(updatedReport, oldAvg);

//     // Determine response severity label
//     const newAvg = EmergencyReport.computeAverageSeverity(updatedReport);
//     const newSeverity = determineSeverityLabel(newAvg);

//     // Emit socket event for real-time updates
//     await emitReportUpdateEvent(updatedReport);

//     return res.status(200).json({ 
//       success: true, 
//       report: updatedReport, 
//       newAvg, 
//       newSeverity 
//     });
//   } catch (error) {
//     console.error('[voteOnReport] error:', error);
//     return res.status(500).json({ success: false, message: 'Server error' });
//   }
// };
export const voteOnReport = async (req, res) => {
  try {
    const username = await getUsernameFromCookie(req);
    if (!username) return respondUnauthorized(res);

    const { severity } = req.body;
    const reportId = req.params.id;

    if (!isValidSeverity(severity)) return respondBadRequest(res, 'Invalid severity vote');

    const { report, error } = await findReportAndCheckVote(reportId, username);
    if (error) return respondError(res, error);

    const oldAvg = EmergencyReport.computeAverageSeverity(report);
    const updatedReport = await EmergencyReport.voteOnReport(reportId, username, severity);

    await handleHighSeverityNotifications(updatedReport, oldAvg);

    const newAvg = EmergencyReport.computeAverageSeverity(updatedReport);
    const newSeverity = determineSeverityLabel(newAvg);

    await emitReportUpdateEvent(updatedReport);

    return res.status(200).json({ 
      success: true, 
      report: updatedReport, 
      newAvg, 
      newSeverity 
    });
  } catch (error) {
    console.error('[voteOnReport] error:', error);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};
function respondUnauthorized(res) {
  return res.status(401).send('Invalid token');
}

function respondBadRequest(res, message) {
  return res.status(400).json({ success: false, message });
}

function respondError(res, error) {
  return res.status(error.status).json({ success: false, message: error.message });
}


// Helper function to validate severity level
function isValidSeverity(severity) {
  return ['low', 'medium', 'high'].includes(severity);
}

// Helper function to find report and check if user already voted
async function findReportAndCheckVote(reportId, username) {
  // Find the report
  const report = await EmergencyReport.findReportById(reportId);
  if (!report) {
    return { 
      error: { 
        status: 404, 
        message: 'Report not found' 
      }
    };
  }

  // Check if user already voted
  const alreadyVoted = report.votes.some(v => v.voter === username);
  if (alreadyVoted) {
    return { 
      error: { 
        status: 400, 
        message: 'You have already voted for this incident.' 
      }
    };
  }

  return { report };
}

// Helper function to handle high severity notifications
async function handleHighSeverityNotifications(report, oldAvg) {
  const newAvg = EmergencyReport.computeAverageSeverity(report);

  // If crossing threshold & not sent yet => send email
  if (oldAvg < 2.5 && newAvg >= 2.5 && !report.hasHighSeverityEmailSent) {
    if (report.subscribers.length > 0) {
      await sendEmails(
        report.subscribers,
        `Incident "${report.title}" is now CRITICAL`,
        `Hello,\n\nThe incident "${report.title}" has reached high severity.\nPlease stay alert.\n`
      );
    }
    // Mark email as sent
    await EmergencyReport.markHighSeverityEmailSent(report._id);
  }
}

// Helper function to determine severity label from average value
function determineSeverityLabel(avgSeverity) {
  if (avgSeverity < 1.5) return 'Low';
  if (avgSeverity < 2.5) return 'Medium';
  return 'High';
}

// Helper function to emit report update event
async function emitReportUpdateEvent(report) {
  // Get the report author's account status
  const userDAO = UserDAO.getInstance();
  const reportAuthor = await userDAO.findByUsername(report.username);
  const authorAccountStatus = reportAuthor ? reportAuthor.accountStatus : 'Active';

  // Emit socket event with author account status
  if (io) {
    io.emit("updateEmergencyReport", {
      ...report.toObject(),
      authorAccountStatus
    });
  }
}

/**
 * Validates an email address
 * @param {string} email - The email to validate
 * @returns {Object} - Validation result with isValid and message properties
 */
function validateEmail(email) {
  if (!email) {
    return { 
      isValid: false, 
      message: 'Email is required' 
    };
  }

  const emailRegex = /^\S+@\S+\.\S+$/;
  if (!emailRegex.test(email)) {
    return { 
      isValid: false, 
      message: 'Invalid email format. Please provide a valid address (e.g. name@example.com)' 
    };
  }

  return { isValid: true };
}

/**
 * Handle subscription to a report
 * @param {string} reportId - The report ID
 * @param {string} email - The email to subscribe
 * @returns {Promise<Object>} - Subscription result
 */
async function handleSubscription(reportId, email) {
  const report = await EmergencyReport.subscribeToReport(reportId, email);
  
  if (!report) {
    return { 
      success: false, 
      status: 404, 
      message: 'Report not found' 
    };
  }
  
  return {
    success: true,
    status: 200,
    message: 'Subscribed successfully',
    report
  };
}

/**
 * Handle unsubscription from a report
 * @param {string} reportId - The report ID
 * @param {string} email - The email to unsubscribe
 * @returns {Promise<Object>} - Unsubscription result
 */
async function handleUnsubscription(reportId, email) {
  const report = await EmergencyReport.unsubscribeFromReport(reportId, email);
  
  if (!report) {
    return { 
      success: false, 
      status: 404, 
      message: 'Report not found' 
    };
  }
  
  return {
    success: true,
    status: 200,
    message: 'Unsubscribed successfully',
    report
  };
}

/**
 * Subscribe (POST /emergency-reports/:id/subscriptions)
 */
export const subscribeToReport = async (req, res) => {
  try {
    const reportId = req.params.id;
    const { email } = req.body;

    // Validate email
    const validation = validateEmail(email);
    if (!validation.isValid) {
      return res.status(400).json({ message: validation.message });
    }

    // Handle subscription
    const result = await handleSubscription(reportId, email);
    
    return res.status(result.status).json({
      success: result.success,
      message: result.message,
      report: result.report
    });
  } catch (error) {
    console.error('[subscribeToReport] error:', error);
    return res.status(500).json({ message: 'Server error' });
  }
};

/**
 * Unsubscribe (DELETE /emergency-reports/:id/subscriptions)
 */
export const unsubscribeFromReport = async (req, res) => {
  try {
    const reportId = req.params.id;
    const { email } = req.body;

    // Validate email
    const validation = validateEmail(email);
    if (!validation.isValid) {
      return res.status(400).json({ message: validation.message });
    }

    // Handle unsubscription
    const result = await handleUnsubscription(reportId, email);
    
    return res.status(result.status).json({
      success: result.success,
      message: result.message,
      report: result.report
    });
  } catch (err) {
    console.error('[unsubscribeFromReport] error:', err);
    return res.status(500).json({ message: 'Server error' });
  }
};