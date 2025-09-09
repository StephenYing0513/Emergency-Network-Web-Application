import searchCitizenByUsername from './searchCitizenByUsername.js';
import searchCitizenByStatus from './searchCitizenByStatus.js';
import searchAnnouncement from './searchAnnouncement.js';
import searchPublicMsg from './searchPublicMsg.js';
import searchPrivateMsg from './searchPrivateMsg.js';

const strategyMap = {
  citizen_username: new searchCitizenByUsername(),
  citizen_status: new searchCitizenByStatus(),
  public_announcements: new searchAnnouncement(),
  public_messages: new searchPublicMsg(),
  private_messages: new searchPrivateMsg(),
};

export function performSearch(context, criteria, contextData) {
  const strategy = strategyMap[context];
  if (!strategy) throw new Error(`No strategy for context: ${context}`);
  return strategy.search(criteria, contextData);
}
