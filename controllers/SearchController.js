import { performSearch } from "../utils/search/index.js";
import UserDAO from "../models/UserDAO.js";
import message from "../models/Message.js";
import privateMsg from "../models/PrivateMsg.js";
import { getUsernameFromCookie } from '../middlewares/authHelper.js';
import stopWords from "../public/utils/stopwords-util.js";
import ChatRoom from '../models/ChatRoom.js';
const userDAO = new UserDAO(process.env.MONGO_URI);
import announcement from "../models/Announcement.js";
import { formatDate } from '../utils/dateFormatter.js';


export const searchByUsername = async (req, res) => {
  try {
    const { username } = req.query;
    if (!username) {
      return res.status(400).json({ message: "Missing username" });
    }

    const citizens = await userDAO.searchCitizensByUsername(username);
    console.log(citizens);
    const results = performSearch("citizen_username", username, { citizens });

    res.status(200).json({ users: results });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

export const searchByStatus = async (req, res) => {
  try {
    const { status } = req.query;
    if (!status) {
      return res.status(400).json({ message: "Missing status" });
    }

    const citizens = await userDAO.searchCitizensByStatus(status);
    const results = performSearch("citizen_status", status, { citizens });

    res.status(200).json({ users: results });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

export const searchPublicAnnouncement = async (req, res) => {
  try {
    const { keywords } = req.query;
    const keywordsArray = keywords.trim().toLowerCase().split(/\s+/);
    const meaningful = keywordsArray.filter(word => !stopWords.has(word));

    if (meaningful.length === 0) {
      return res.status(200).json({ announcements: [] });
    }

    const allAnnouncements = await announcement.findSortedAnnouncements();

    const userDAO = UserDAO.getInstance();
    const filtered = [];
    for (const a of allAnnouncements) {
      const user = await userDAO.findByUsername(a.username);
      if (user && user.accountStatus !== "Inactive") {
        filtered.push(a);
      }
    }

    const results = performSearch("public_announcements", keywords, {
      announcements: filtered,
    });

    res.status(200).json({ announcements: results });
  } catch (err) {
    console.error("[Search] Public announcement search failed:", err);
    res.status(500).json({ error: "Search failed" });
  }
};


export const searchPublicMessage = async (req, res) => {
  try {
    const { keywords } = req.query;

    const keywordsArray = keywords.trim().toLowerCase().split(/\s+/);

    const meaningful = keywordsArray.filter(word => !stopWords.has(word));
    if (meaningful.length === 0) {
      return res.status(200).json({ messages: [] });
    }

    const publicMessages = await message.searchMessagesByKeywords(
            meaningful
          );


    // pass mock publicMessages if needed for testing
    const results = performSearch("public_messages", keywords, { publicMessages });

    console.log(results); 

    const messagesWithFormattedDate = results.map(msg => ({
      ...msg.toObject?.() ?? msg,  // Handle Mongoose doc if needed
      formattedDate: formatDate(msg.date),
    })); 

    res.status(200).json({ messages: messagesWithFormattedDate });
  } catch (err) {
    console.error("[Search] Public message search failed:", err);
    res.status(500).json({ error: "Search failed" });
  }
};

// export const searchPrivateMessage = async (req, res) => {
//   try {
//     const currentUsername = await getUsernameFromCookie(req);
//     const targetUser = req.params.id;
//     if (!currentUsername) {
//       return res.status(401).json({ message: 'Unauthorized' });
//     }

//     const { keywords } = req.query;
//     const words = keywords.trim().toLowerCase().split(/\s+/);
//     const meaningful = words.filter((w) => !stopWords.has(w));

//     // 1. Block if only stop words
//     if (meaningful.length === 0) {
//       return res.status(200).json({ messages: [] });
//     }

//     // 2. Special status keyword
//     if (meaningful.length === 1 && meaningful[0] === "status") {
//       const statusHistory = (await userDAO.getStatusHistoryByUsername(targetUser))
//         .sort((a, b) => new Date(b.time) - new Date(a.time));
//       return res.status(200).json({ statusHistory });
//     }

//     // 3. Otherwise, search private messages
//     const room = await ChatRoom.findOrCreateChatRoom(currentUsername, targetUser);
//     const messages = (await privateMsg.searchPrivateMessagesByKeywords(room._id, meaningful))
//       .sort((a, b) => new Date(b.date) - new Date(a.date));

//     // Add formattedDate to each message
//     const messagesWithFormattedDate = messages.map(msg => ({
//       ...msg.toObject?.() ?? msg,  // Handle Mongoose doc if needed
//       formattedDate: formatDate(msg.date),
//     }));

//     return res.status(200).json({ messages: messagesWithFormattedDate });
//   } catch (error) {
//     console.error('Private message search error:', error);
//     res.status(500).json({ message: 'Server error', error: error.message });
//   }
// };
export const searchPrivateMessage = async (req, res) => {
  try {
    const currentUsername = await getUsernameFromCookie(req);
    if (!currentUsername) return res.status(401).json({ message: 'Unauthorized' });

    const targetUser = req.params.id;
    const { keywords } = req.query;

    const meaningful = extractMeaningfulKeywords(keywords);
    if (meaningful.length === 0) return res.status(200).json({ messages: [] });

    if (isStatusKeyword(meaningful)) {
      const statusHistory = await fetchStatusHistory(targetUser);
      return res.status(200).json({ statusHistory });
    }

    const messages = await searchAndFormatMessages(currentUsername, targetUser, meaningful);
    return res.status(200).json({ messages });
  } catch (error) {
    console.error('Private message search error:', error);
    return res.status(500).json({ message: 'Server error', error: error.message });
  }
};
function extractMeaningfulKeywords(keywords = '') {
  const words = keywords.trim().toLowerCase().split(/\s+/);
  return words.filter((w) => !stopWords.has(w));
}

function isStatusKeyword(meaningful) {
  return meaningful.length === 1 && meaningful[0] === 'status';
}

async function fetchStatusHistory(username) {
  return (await userDAO.getStatusHistoryByUsername(username))
    .sort((a, b) => new Date(b.time) - new Date(a.time));
}

async function searchAndFormatMessages(currentUsername, targetUser, keywords) {
  const room = await ChatRoom.findOrCreateChatRoom(currentUsername, targetUser);
  const messages = await privateMsg.searchPrivateMessagesByKeywords(room._id, keywords);
  return messages
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .map(msg => ({
      ...msg.toObject?.() ?? msg,
      formattedDate: formatDate(msg.date),
    }));
}

