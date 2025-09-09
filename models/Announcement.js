import mongoose from 'mongoose';
import { formatDate } from '../utils/dateFormatter.js';

class Announcement {
  constructor() {
    this.announcementSchema = new mongoose.Schema({
      username: {
        type: String,
        required: true
      },
      message: {
        type: String,
        required: true
      },
      date: {
        type: Date,
        default: Date.now
      }
    });

    this.model = mongoose.model('Announcement', this.announcementSchema);
  }

  async postAnnouncement(username, message, date) {
    const newAnnouncement = new this.model({
      username,
      message,
      date: formatDate(date) ? new Date(date) : formatDate(new Date())
    });

    return newAnnouncement.save();
  }

  async findSortedAnnouncements() {
    return this.model.find({}).sort({ date: -1 });
  }

  async updateAnnouncement(id, newData) {
    return this.model.findByIdAndUpdate(
      id, newData, { new: true });
  }
}

const announcement = new Announcement();
export default announcement;