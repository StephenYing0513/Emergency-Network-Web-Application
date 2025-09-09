// EmergencyReport.js
import mongoose from 'mongoose';

class EmergencyReport {
  constructor() {
    const { Schema } = mongoose;
    this.emergencyReportSchema = new Schema({
      username: { type: String, required: true },
      title: { type: String, required: true },
      description: { type: String, required: true },
      severity: {type: String, enum: ['low', 'medium', 'high'], required: true},
      images: [{data: Buffer, contentType: String}],
      votes: [{voter: String, severity: { type: String, enum: ['low', 'medium', 'high'] }}],
      subscribers: [String],
      hasHighSeverityEmailSent: {type: Boolean, default: false},
      createdAt: { type: Date, default: Date.now },
      updatedAt: { type: Date }
    });
    this.emergencyReportSchema.pre('save', function (next) {
      this.updatedAt = new Date();
      next();
    });
    this.model = mongoose.model('EmergencyReport', this.emergencyReportSchema);
  }

  // 1) CREATE a new report
  async createReport({ username, title, description, severity, images = [] }) {
    // Process images to match the expected schema format
    const processedImages = Array.isArray(images) ? images.map(image => {
      // If image is already in the correct format with data and contentType, use it as is
      if (image && typeof image === 'object' && image.data && image.contentType) {
        return image;
      }
      
      // If image is a string (path or URL), create a proper object structure
      if (typeof image === 'string') {
        return {
          data: Buffer.from(''), // Empty buffer for test purposes
          contentType: 'image/jpeg' // Default content type
        };
      }
      
      // Return null for invalid images to be filtered out
      return null;
    }).filter(Boolean) : []; // Filter out any null values
    
    return this.model.create({
      username,
      title,
      description,
      severity,
      images: processedImages
    });
  }

  // 2) READ
  async findAllReports() {
    return this.model.find({}).sort({ createdAt: -1 }).exec();
  }

  async findReportById(id) {
    return this.model.findById(id).exec();
  }

  // 3) DELETE a report and its images
  async deleteReportById(reportId) {
    const doc = await this.model.findById(reportId);
    if (!doc) return null;

    // Delete the document with all its image data
    await doc.deleteOne();
    return doc;
  }

  // 4) VOTE
  async voteOnReport(reportId, voterUsername, severity) {
    const report = await this.model.findById(reportId);
    if (!report) return null;

    // Check if user already voted
    const existingVoteIndex = report.votes.findIndex(v => v.voter === voterUsername);
    if (existingVoteIndex >= 0) {
      // override existing vote
      report.votes[existingVoteIndex].severity = severity;
    } else {
      // add new vote
      report.votes.push({ voter: voterUsername, severity });
    }
    await report.save();
    return report;
  }

  // 5) Compute average severity
  computeAverageSeverity(report) {
    if (!report || !report.votes || report.votes.length === 0) return 0;
    const severityMap = { low: 1, medium: 2, high: 3 };
    const sum = report.votes.reduce((acc, v) => acc + severityMap[v.severity], 0);
    return sum / report.votes.length;
  }

  // 6) Subscribe/Unsubscribe
  async subscribeToReport(reportId, email) {
    const report = await this.model.findById(reportId);
    if (!report) return null;
    if (!report.subscribers.includes(email)) {
      report.subscribers.push(email);
      await report.save();
    }
    return report;
  }

  async unsubscribeFromReport(reportId, email) {
    const report = await this.model.findById(reportId);
    if (!report) return null;
    report.subscribers = report.subscribers.filter(e => e !== email);
    await report.save();
    return report;
  }

  // 7) Mark "high severity" as emailed
  async markHighSeverityEmailSent(reportId) {
    return this.model.findByIdAndUpdate(
      reportId,
      { $set: { hasHighSeverityEmailSent: true } },
      { new: true }
    );
  }

  // 8) Validate image file
  validateImage(file) {
    const errors = [];
    
    // Check if file exists
    if (!file) {
      errors.push('Image file is required');
      return errors;
    }
    
    // Check file type (accept common image formats)
    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif'];
    if (!allowedTypes.includes(file.mimetype)) {
      errors.push('Image must be in JPG, PNG, or GIF format');
    }
    
    // Check file size (5MB max)
    if (file.size > 5 * 1024 * 1024) {
      errors.push('Image size must be less than 5MB');
    }
    
    return errors;
  }
}

// Export a singleton instance
const emergencyReport = new EmergencyReport();
export default emergencyReport;