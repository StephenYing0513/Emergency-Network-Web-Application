import searchStrategy from './searchStrategy.js';
import stopWords from './stopWords.js';

export default class searchPrivateMsg extends searchStrategy {
  search(criteria, context) {
    const trimmed = criteria.trim().toLowerCase();

    // Regular keyword search
    const words = trimmed.split(/\s+/);
    const meaningful = words.filter(w => !stopWords.includes(w));

    if (meaningful.length === 0) return [];

    const messages = context.getPrivateMessages(context.chatId);

    const filtered = messages.filter(msg =>
      meaningful.some(w => msg.message.toLowerCase().includes(w))
    ).sort((a, b) => new Date(b.date) - new Date(a.date));

    return filtered.slice();
  }
}
