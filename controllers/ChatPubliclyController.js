import PublicWall from '../models/PublicWall.js';
import User from '../models/User.js';
import jwt from 'jsonwebtoken';
import UserDAO from '../models/UserDAO.js';
import { formatDate } from '../utils/dateFormatter.js';
import { getUsernameFromCookie } from '../middlewares/authHelper.js';

const userDAO = new UserDAO(process.env.MONGO_URI);

// Renders the public chat page with the latest messages.
const getPublicChatPage = async (req, res) => {
  try {
    // Retrieve messages from DB
    const currentUsername = await getUsernameFromCookie(req);
    if (!currentUsername) {
      return res.status(401).send('Invalid token');
    }

    const messages = await PublicWall.getMessages();
    res.render('public-chat', { messages, currentUsername });
  } catch (error) {
    console.error(error);
    res.status(500).send('Server error');
  }
};

// Returns JSON with all messages updated with real-time user status.
const getPublicChatStatus = async (req, res) => {
  try {
    const messages = await PublicWall.getMessages();
    // Update each message’s status in real time.
    const updatedMessages = await Promise.all(messages.map(async (msg) => {
      // Look up the user based on message.author.
      // const user = await userDAO.findByUsername(msg.username);
      // Convert msg to plain object and override status.
      const msgObj = msg;
      // console.log(user);
      msgObj.formattedDate = formatDate(msg.date);
      msgObj.status = msg.status || "undefined";
      return msgObj;
    }));
    res.json({ messages: updatedMessages });
  } catch (error) {
    console.error('Error fetching messages:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get all messages from a specific username, for API

const searchMessagesByUsername = async (req, res) => {

    try {
        const { username } = req.body;
        const messages = await PublicWall.getMessages();
        const userMessages = messages.filter(message => message.author === username);
        res.json({ messages: userMessages });
    } catch (error) {
        console.error('Error fetching messages:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// Protected route: Creates a new message using the verified JWT.
const postPublicChatMessage = async (req, res) => {
  try {
    const username = await getUsernameFromCookie(req);
    if (!username) {
      return res.status(401).json({ message: 'Invalid token' });
    }

    const { message } = req.body;
    if (!message || !username) {
      return res.status(404).json({ message: 'Missing message or user information' });
    }
    // Look up the user to get current online status.
    const user = await userDAO.findByUsername(username);
    const status = (user && user.status) || "undefined";

    console.log(message);
    const date = new Date();
    const formattedDate = formatDate(date);
    req.io.emit("newMessage", {message, username, date, formattedDate, status}); // Emit structured message object

    // Save the message (status will be stored, but note our polling endpoint overrides it).
    await PublicWall.postMessage(username, message, status, date);

    return res.status(201).json({ success: true, message: 'Message posted' });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, error: 'Server error' });
  }
};

export {
  getPublicChatPage,
  getPublicChatStatus,
  searchMessagesByUsername,
  postPublicChatMessage
};