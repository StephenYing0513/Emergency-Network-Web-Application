import Announcement from './Announcement.js';

class PublicAnnouncement {
  // Retrieve all public announcements using the abstraction defined in Announcement model
  static async getAnnouncements() {
    return Announcement.findSortedAnnouncements();
  }

  // Post a new announcement
  static async postAnnouncement(username, message, timestamp) {
    return Announcement.postAnnouncement(username, message, timestamp);
  }
}

export default PublicAnnouncement;