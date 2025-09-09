import searchStrategy from './searchStrategy.js';

class searchCitizenByStatus extends searchStrategy {
  search(criteria, context) {
    const status = criteria.trim().toLowerCase();
    const citizens = context?.citizens;

    const filtered = citizens.filter(c =>
      c.status.toLowerCase() === status
    );

    const online = filtered.filter(c => c.isOnline === true)
      .sort((a, b) => a.username.localeCompare(b.username));
    const offline = filtered.filter(c => c.isOnline !== true)
      .sort((a, b) => a.username.localeCompare(b.username));

    return [...online, ...offline];
  }
}

export default searchCitizenByStatus;
