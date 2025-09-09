import searchStrategy from './searchStrategy.js';
import stopWords from './stopWords.js';

class searchPublicMsg extends searchStrategy {
  search(criteria, context) {
    
    const { publicMessages = [] } = context;
    // console.log("public messages:",publicMessages);
    const words = criteria.trim().toLowerCase().split(/\s+/);
    const meaningful = words.filter(word => !stopWords.includes(word));

    if (meaningful.length === 0) return [];

    const filtered = publicMessages
      .filter((m) => {
        const msgText = m.message?.toLowerCase() || "";
        return meaningful.some((word) => msgText.includes(word));
      })
      .sort((a, b) => new Date(b.date) - new Date(a.date));

    return filtered;
  }
}

export default searchPublicMsg;
