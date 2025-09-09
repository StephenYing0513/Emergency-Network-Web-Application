import mongoose from 'mongoose';
import dotenv from 'dotenv';
import EmergencyReport from '../models/EmergencyReport.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import gm from 'gm';

// Configure environment
dotenv.config();

// Get directory paths
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.join(__dirname, '..');
const publicDir = path.join(rootDir, 'public');

/**
 * Process an image buffer using GraphicsMagick
 * @param {Buffer} imageBuffer - The original image buffer
 * @returns {Promise<Buffer>} - The processed image buffer
 */
const processImage = async (imageBuffer) => {
  try {
    return new Promise((resolve) => {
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

/**
 * Main entry point for migration
 */
async function migrateEmergencyReportImages() {
  try {
    await connectToDatabase();
    await processMigration();
  } catch (err) {
    console.error('Migration failed:', err);
  } finally {
    await disconnectFromDatabase();
  }
}

/**
 * Process the migration of all reports
 */
async function processMigration() {
  const reports = await fetchAllReports();
  const stats = initializeStats(reports.length);
  
  await processAllReports(reports, stats);
  displayMigrationSummary(stats);
}

/**
 * Initialize migration statistics
 * @param {number} totalReports - Total number of reports to process
 * @returns {Object} - Statistics object
 */
function initializeStats(totalReports) {
  return {
    total: totalReports,
    migratedCount: 0,
    errorCount: 0
  };
}

/**
 * Process all reports for migration
 * @param {Array} reports - Array of reports
 * @param {Object} stats - Statistics object to update
 */
async function processAllReports(reports, stats) {
  for (const report of reports) {
    try {
      const result = await migrateReportImages(report);
      updateStats(stats, result);
    } catch (err) {
      console.error(`✗ Error processing report ${report._id}:`, err);
      stats.errorCount++;
    }
  }
}

/**
 * Update statistics based on migration result
 * @param {Object} stats - Statistics object
 * @param {Object} result - Migration result
 */
function updateStats(stats, result) {
  if (result.success) {
    stats.migratedCount++;
  } else if (result.error) {
    stats.errorCount++;
  }
}

/**
 * Connect to MongoDB database
 */
async function connectToDatabase() {
  console.log('Connecting to MongoDB...');
  await mongoose.connect(process.env.MONGO_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true
  });
  console.log('Connected to MongoDB');
}

/**
 * Disconnect from MongoDB database
 */
async function disconnectFromDatabase() {
  await mongoose.disconnect();
  console.log('Disconnected from MongoDB');
}

/**
 * Fetch all emergency reports from the database
 * @returns {Promise<Array>} - Array of reports
 */
async function fetchAllReports() {
  const reports = await EmergencyReport.model.find({}).exec();
  console.log(`Found ${reports.length} emergency reports`);
  return reports;
}

/**
 * Check if a report needs migration
 * @param {Object} report - The report to check
 * @returns {Object} - Status with reason
 */
function checkReportMigrationStatus(report) {
  if (!report.images || report.images.length === 0) {
    return { needsMigration: false, reason: "no images" };
  }
  
  if (typeof report.images[0] !== 'string') {
    return { needsMigration: false, reason: "already migrated" };
  }
  
  return { needsMigration: true, count: report.images.length };
}

/**
 * Migrate images for a single report
 * @param {Object} report - The report to migrate
 * @returns {Promise<Object>} - Status of the migration
 */
async function migrateReportImages(report) {
  const status = checkReportMigrationStatus(report);
  
  if (!status.needsMigration) {
    console.log(`Report ${report._id}: ${status.reason}`);
    return { skipped: true };
  }

  console.log(`Migrating ${status.count} images for report ${report._id}`);
  const newImages = await processReportImages(report.images);

  return await finalizeReportMigration(report._id, newImages);
}

/**
 * Finalize report migration by updating the database
 * @param {string} reportId - The report ID
 * @param {Array} newImages - New processed images
 * @returns {Promise<Object>} - Status of the update
 */
async function finalizeReportMigration(reportId, newImages) {
  if (newImages.length > 0) {
    await updateReportWithNewImages(reportId, newImages);
    return { success: true };
  } else {
    console.log(`✗ No images were successfully migrated for report ${reportId}`);
    return { error: true };
  }
}

/**
 * Process all images for a report
 * @param {Array} imagePaths - Array of image paths
 * @returns {Promise<Array>} - Array of processed images
 */
async function processReportImages(imagePaths) {
  const newImages = [];

  for (const imagePath of imagePaths) {
    try {
      const processedImage = await processReportImage(imagePath);
      if (processedImage) {
        newImages.push(processedImage);
        console.log(`  ✓ Migrated image: ${imagePath}`);
      }
    } catch (err) {
      console.error(`  ✗ Error processing image: ${imagePath}`, err);
    }
  }

  return newImages;
}

/**
 * Determine content type from file path
 * @param {string} imagePath - The image path
 * @returns {string} - The content type
 */
function determineContentType(imagePath) {
  if (imagePath.endsWith('.png')) return 'image/png';
  if (imagePath.endsWith('.gif')) return 'image/gif';
  return 'image/jpeg'; // Default
}

/**
 * Process a single image
 * @param {string} imagePath - Path to the image
 * @returns {Promise<Object|null>} - Processed image or null
 */
async function processReportImage(imagePath) {
  const absolutePath = path.join(publicDir, imagePath);
  
  if (!fs.existsSync(absolutePath)) {
    console.log(`  ✗ Image file not found: ${absolutePath}`);
    return null;
  }
  
  const imageBuffer = fs.readFileSync(absolutePath);
  const processedBuffer = await processImage(imageBuffer);
  const contentType = determineContentType(imagePath);
  
  return {
    data: processedBuffer,
    contentType
  };
}

/**
 * Update report with new images
 * @param {string} reportId - The report ID
 * @param {Array} newImages - New processed images
 * @returns {Promise<void>}
 */
async function updateReportWithNewImages(reportId, newImages) {
  await EmergencyReport.model.findByIdAndUpdate(
    reportId,
    { images: newImages }
  );
  console.log(`✓ Successfully updated report ${reportId} with ${newImages.length} images`);
}

/**
 * Display migration summary
 * @param {Object} stats - Migration statistics
 */
function displayMigrationSummary(stats) {
  console.log('\nMigration Summary:');
  console.log(`Total reports: ${stats.total}`);
  console.log(`Successfully migrated: ${stats.migratedCount}`);
  console.log(`Errors: ${stats.errorCount}`);
  console.log('Migration complete');
}

// Run the migration
migrateEmergencyReportImages().catch(err => {
  console.error('Unhandled error in migration script:', err);
  process.exit(1);
}); 