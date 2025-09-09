import express from 'express';
import ESNDirectory from '../models/ESNDirectory.js';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import UserDAO from '../models/UserDAO.js';
import ChatRoom from '../models/ChatRoom.js';
import PrivateMsg from '../models/PrivateMsg.js';
import { getUsernameFromCookie } from '../middlewares/authHelper.js';
import { formatDate } from '../utils/dateFormatter.js';
import User from '../models/User.js';

// define the token expiration
const tokenExpiration = 3600; // 1 hour 

const router = express.Router();

const userDAO = new UserDAO(process.env.MONGO_URI);

/**
 * Get the ESN directory with user statuses and unread message counts
 */
export const getDirectory = async (req, res) => {
  try {
    const currentUsername = await getUsernameFromCookie(req);
    if (!currentUsername) return res.status(401).send('Invalid token');

    const users = await ESNDirectory.getAllUsersWithStatus();
    const rooms = await ChatRoom.findRoomsByUser(currentUsername);

    if (!rooms || rooms.length === 0) {
      assignUnreadCounts(users, currentUsername, {});
      return renderDirectoryPage(res, users, currentUsername);
    }

    const roomUnreadMap = await getUnreadCountsByRoom(rooms, currentUsername);
    const userUnreadMap = mapUnreadToUsers(rooms, roomUnreadMap, currentUsername);
    assignUnreadCounts(users, currentUsername, userUnreadMap);

    return renderDirectoryPage(res, users, currentUsername);
  } catch (error) {
    console.error('Error in getDirectory:', error);
    return res.status(500).json({ message: 'Server error', error: error.toString() });
  }
};

const renderDirectoryPage = (res, users, currentUsername) => {
  const currentUser = users.find(u => u.username === currentUsername) || {
    username: currentUsername,
    status: undefined,
    formattedStatusTime: formatDate(new Date()),
  };
  
  res.render('ESNDirectory', {
    users,
    currentUser
  });
};

const assignUnreadCounts = (users, currentUsername, userUnreadMap) => {
  users.forEach(user => {
    if (user.username === currentUsername) return;
    user.unreadCount = userUnreadMap[user.username] || 0;
  });
};

const getUnreadCountsByRoom = async (rooms, currentUsername) => {
  const unreadMap = {};
  for (const room of rooms) {
    const lastReadTime = room.lastRead[currentUsername] || new Date(0);
    const count = await PrivateMsg.countUnreadMessages(room._id, lastReadTime);
    unreadMap[room._id] = count;
  }
  return unreadMap;
};

const mapUnreadToUsers = (rooms, roomUnreadMap, currentUsername) => {
  const userUnreadMap = {};
  
  rooms.forEach(room => {
    const otherUsers = room.participants.filter(p => p !== currentUsername);
    const unreadCount = roomUnreadMap[room._id] || 0;
    
    if (unreadCount > 0 && otherUsers.length === 1) {
      const otherUser = otherUsers[0];
      userUnreadMap[otherUser] = (userUnreadMap[otherUser] || 0) + unreadCount;
    }
  });
  
  return userUnreadMap;
};

const authenticateUser = async (username, password) => {
  const user = await userDAO.findByUsername(username);
  if (!user) {
    return { success: false, message: "User not found." };
  }

  // Check if the user account is inactive
  if (user.accountStatus === 'Inactive') {
    return { success: false, message: "Your account has been deactivated. Please contact an administrator." };
  }

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) {
    return { success: false, message: "Invalid credentials." };
  }

  const token = jwt.sign({ userId: user._id, privilege: user.privilege }, process.env.JWT_SECRET, { expiresIn: tokenExpiration });
  return { success: true, user, token };
};

const getUnreadMessageDetails = async (username) => {
  const rooms = await ChatRoom.findRoomsByUser(username);
  
  let unreadDetail = [];
  for (const r of rooms) {
    if (!r.participants || r.participants.length < 2) {
      continue;
    }
    
    const otherUser = r.participants.find(p => p !== username);
    if (!otherUser) continue;

    const unreadCount = await PrivateMsg.countUnread(r._id, username);

    if (unreadCount > 0) {
      unreadDetail.push({ from: otherUser, count: unreadCount });
    }
  }
  
  return unreadDetail;
};

// Example login method
// const login = async (req, res) => {
//   const { username, password } = req.body;
//   try {
//     // 1. Authenticate user
//     const authResult = await authenticateUser(username, password);
//     if (!authResult.success) {
//       return res.status(400).json({ message: authResult.message });
//     }
//     const user = await userDAO.getUsersByUsernames(username);
//     if (user.accountStatus === 'Inactive') {
//       return res.status(400).json({ message: "Your account has been deactivated. Please contact an administrator." });
//     }
//     res.cookie('token', authResult.token, { httpOnly: true });
//     // 2. Mark user as online
//     await userDAO.updateCitizen(username, { isOnline: true });

//     // 3. Broadcast status
//     if (req.io) {
//       req.io.emit('online-change', { 
//         username: username, 
//         isOnline: 'online'
//       });
//       console.log('Broadcast online status for:', username);
//     }

//     // 4. Build per-user unread detail
//     const unreadDetail = await getUnreadMessageDetails(username);

//     // 5. Return success + the 'unreadDetail' array
//     return res.status(200).json({
//       message: "Login successful",
//       unreadDetail  // e.g. [{from: "C2", count: 2}, {from: "C3", count: 3}]
//     });

//   } catch (error) {
//     console.error(error);
//     res.status(500).json({ message: "Server error", error });
//   } 
// };
const login = async (req, res) => {
  const { username, password } = req.body;

  try {
    const authResult = await authenticateUser(username, password);
    if (!authResult.success) return respondAuthFailure(res, authResult.message);

    const user = await userDAO.getUsersByUsernames(username);
    if (user.accountStatus === 'Inactive') return respondInactiveAccount(res);

    await handleLoginSuccess(req, res, username, authResult.token);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error", error });
  }
};
function respondAuthFailure(res, message) {
  return res.status(400).json({ message });
}

function respondInactiveAccount(res) {
  return res.status(400).json({
    message: "Your account has been deactivated. Please contact an administrator."
  });
}

async function handleLoginSuccess(req, res, username, token) {
  res.cookie('token', token, { httpOnly: true });

  await userDAO.updateCitizen(username, { isOnline: true });

  if (req.io) {
    req.io.emit('online-change', { username, isOnline: 'online' });
    console.log('Broadcast online status for:', username);
  }

  const unreadDetail = await getUnreadMessageDetails(username);

  res.status(200).json({
    message: "Login successful",
    unreadDetail
  });
}

// quick logout function
const logout = async (username) => {
  const user = await userDAO.findByUsername(username);
  await userDAO.updateCitizen(user.username, { isOnline: false });
  return true;
};

/**
 * Handle user logout
 */
export const handleLogout = async (req, res) => {
  try {
    const username = await getUsernameFromCookie(req);
    if (!username) {
      return res.status(401).json({ message: "No valid user found" });
    }

    const user = await userDAO.findByUsername(username);
    if (!user) {
      return res.status(400).json({ message: "User not found." });
    }
    // await user.markAsOffline();
    await userDAO.updateCitizen(user.username, { isOnline: false });
    // Broadcast the status change
    if (req.io) {
      req.io.emit('online-change', { 
        username: username, 
        isOnline: 'offline'
      });
      console.log('Broadcast offline status for:', username);
    }

    res.clearCookie('token');
    res.status(200).json({ message: `${username} is now logged out` });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error", error });
  }
};

/**
 * Get all users
 */
export const getAllUsers = async (req, res) => {
  try {
    const users = await ESNDirectory.getAllUsersWithStatus();
    res.status(200).json({ users });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error", error });
  }
};

/**
 * Get online users
 */
export const getOnlineUsers = async (req, res) => {
  try {
    const users = await ESNDirectory.getAllOnlineUsers();
    res.status(200).json({ users });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error", error });
  }
};

/**
 * Get offline users
 */
export const getOfflineUsers = async (req, res) => {
  try {
    const users = await ESNDirectory.getAllOfflineUsers();
    res.status(200).json({ users });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error", error });
  }
};

/**
 * Get user by id
 */
export const getUserById = async (req, res) => {
  try {
    const user = await ESNDirectory.getUserRecordsById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    res.status(200).json({ user });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error", error });
  }
};

export { logout };