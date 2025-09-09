import searchStrategy from "./searchStrategy.js";

class searchCitizenByUsername extends searchStrategy {
  search(criteria, context) {
    // Assume `citizens` is fetched from DB or in-memory array
    // const citizens = new CitizenDAO(process.env.MONGO_URI);
    const keyword = criteria.toLowerCase();
    const citizens = context?.citizens;

    if (!Array.isArray(citizens)) {
      console.warn("No citizens array passed into strategy context.");
      return [];
    }

    const filtered = citizens.filter(c =>
        c.lowercase_username.includes(keyword)
      );

    // Group by online/offline
    const online = filtered
      .filter((c) => c.isOnline === true)
      .sort((a, b) => a.username.localeCompare(b.username));
    const offline = filtered
      .filter((c) => c.isOnline !== true)
      .sort((a, b) => a.username.localeCompare(b.username));

    return [...online, ...offline];
  }
}

export default searchCitizenByUsername;
