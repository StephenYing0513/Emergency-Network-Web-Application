import searchStrategy from './searchStrategy.js';
import stopWords from './stopWords.js';

class searchAnnouncement extends searchStrategy {
  search(criteria, context) {
    const { announcements = [] } = context;
    const words = criteria.trim().toLowerCase().split(/\s+/);
    const meaningful = words.filter(word => !stopWords.includes(word));

    if (meaningful.length === 0) return [];

    const filtered = announcements
      .filter(a => meaningful.some(w => a.message.toLowerCase().includes(w)))
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

    return filtered;
  }
}

export default searchAnnouncement;
