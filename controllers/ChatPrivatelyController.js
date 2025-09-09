import jwt from 'jsonwebtoken';
import ChatRoom from '../models/ChatRoom.js';
import PrivateMsg from '../models/PrivateMsg.js';
import UserDAO from '../models/UserDAO.js';
import { formatDate } from '../utils/dateFormatter.js';
import { getUser } from './ShareStatusController.js';
import { getUsernameFromCookie } from '../middlewares/authHelper.js';

// Create a UserDAO instance
const userDAO = new UserDAO(process.env.MONGO_URI);

async function fetchChatRoomAndMessages(req) {
  const currentUser = await getUsernameFromCookie(req);
  if (!currentUser) {
    const error = new Error("Invalid token");
    error.code = 401;
    throw error;
  }

  const targetUser = req.params.username;
  const room = await ChatRoom.findOrCreateChatRoom(currentUser, targetUser);

  if (!room) {
    const error = new Error("Inactive user");
    error.code = 403;
    throw error;
  }

  const messages = await PrivateMsg.getMessagesInRoom(room._id);
  const formattedMessages = messages.map(msg => ({
    ...msg,
    formattedDate: formatDate(msg.date),
  }));
  await PrivateMsg.markAllAsReadInRoom(room._id, currentUser);

  return { room, messages: formattedMessages, currentUser, targetUser };
}



/**
 * GET /private-chat/:username
 * Show or create a chat room between current user and target user,
 * then display its messages.
 */
const getPrivateChat = async (req, res) => {
  try {
    const { room, messages, currentUser, targetUser } = await fetchChatRoomAndMessages(req);
    const backLink = req.get('referer') || "/directory";

    res.render('private-chat', {
      currentUser,
      targetUser,
      messages,
      chatRoomId: room._id.toString(),
      backLink,
      formatDate
    });
  } catch (error) {
    if (error.code === 403) {
      return res.status(403).send("Cannot chat with inactive user.");
    }
    console.error('Error getting private chat:', error);
    res.status(500).send('Server error');
  }
};


// get Json response for private chat
const getPrivateChatJson = async (req, res) => {
  try {
    const { room, messages, currentUser, targetUser } = await fetchChatRoomAndMessages(req);

    return res.json({
      success: true,
      currentUser,
      targetUser,
      messages,
      chatRoomId: room._id.toString(),
    });
  } catch (error) {
    if (error.code === 403) {
      return res.status(403).json({ success: false, error: "Cannot chat with inactive user." });
    }
    if (error.code === 401) {
      return res.status(401).json({ success: false, error: "Invalid token" });
    }
    console.error("Error rendering private chat:", error);
    return res.status(500).json({ success: false, error: "Server error" });
  }
};



/**
 * POST /private-chat/:username
 * Send a new private message to the target user.
 */
const sendPrivateMessage = async (req, res) => {
  try {
    const currentUser = await getUsernameFromCookie(req);
    if (!currentUser) return respondUnauthorized(res);

    const targetUser = req.params.username;
    const { message } = req.body;

    const room = await ChatRoom.findOrCreateChatRoom(currentUser, targetUser);
    if (!room) return respondInactiveUser(res);

    const user = await userDAO.findByUsername(currentUser);
    const status = user?.status || "undefined";

    const newMsg = await createPrivateMessage(room._id, currentUser, message, status);

    broadcastPrivateMessage(req.io, room._id, newMsg, currentUser, status);
    await emitUnreadUpdate(req.io, room._id, currentUser, targetUser);

    return res.status(201).json({ success: true, message: 'Message sent' });
  } catch (error) {
    console.error('Error sending private message:', error);
    return res.status(500).json({ success: false, error: 'Server error' });
  }
};

function respondUnauthorized(res) {
  return res.status(401).json({ error: 'Invalid Token' });
}

function respondInactiveUser(res) {
  return res.status(403).json({ error: "Cannot send message to inactive user." });
}

async function createPrivateMessage(roomId, sender, message, status) {
  return await PrivateMsg.createMessage(roomId, sender, message, status, new Date());
}

function broadcastPrivateMessage(io, roomId, messageObj, sender, status) {
  if (!io) return;

  io.to(roomId.toString()).emit('privateMessage', {
    _id: messageObj._id,
    sender,
    message: messageObj.message,
    date: messageObj.date,
    formattedDate: formatDate(messageObj.date),
    status
  });
}

async function emitUnreadUpdate(io, roomId, from, to) {
  if (!io) return;

  const unreadCount = await PrivateMsg.countUnread(roomId, to);
  io.emit('unread-update', {
    from,
    to,
    unreadCount
  });
}


/**
 * PATCH /private-chat/mark-read
 * Body: { messageIds: string[] }
 * This marks the specified messages as read by the current user.
 */
const markMessagesAsRead = async (req, res) => {
  try {
    const currentUser = await getUsernameFromCookie(req);
    if (!currentUser) {
      return res.status(401).json({ error: 'Invalid token' });
    }

    const { messageIds } = req.body;
    if (!Array.isArray(messageIds)) {
      return res.status(400).json({ error: 'messageIds must be an array' });
    }

    // Mark by calling PrivateMsg method
    await PrivateMsg.markMessagesAsReadByIds(messageIds, currentUser);

    return res.json({ success: true, message: 'Messages marked as read.' });
  } catch (error) {
    console.error('Error marking messages as read:', error);
    return res.status(500).json({ success: false, error: 'Server error' });
  }
};

export { getPrivateChat, getPrivateChatJson, sendPrivateMessage, markMessagesAsRead };
