// utils/socketHandler.js
import { getPrivilegeFromCookie, getUsernameFromCookie } from "../middlewares/authHelper.js";
function handlePublicChat(socket, io) {
  socket.on("newMessage", (message) => {
    const structuredMessage = {
      author: message.username || "Anonymous",
      data: message.message,
      date: message.date || new Date().toISOString(),
      status: message.status,
    };
    io.emit("newMessage", structuredMessage);
  });
}
  
function handlePrivateRoom(socket) {
  socket.on("joinPrivateRoom", (roomId) => {
    socket.join(roomId);
    console.log(`Socket ${socket.id} joined room ${roomId}`);
  });
  
  // Handle join-room for username-based rooms
  socket.on("join-room", (data) => {
    if (data.username) {
      socket.join(data.username);
      console.log(`Socket ${socket.id} joined user room ${data.username}`);
    }
  });
}
  
function handleStatusSharing(socket, io) {
  socket.on("shareStatus", ({ username, status }) => {
    io.emit("statusUpdated", {
      username,
      status,
      time: new Date().toLocaleString(),
    });
  });
}

function handleEmergencyReports(socket, io) {
  // When we receive a new emergency report event, broadcast to all clients
  socket.on("newEmergencyReport", (report) => {
    io.emit("newEmergencyReport", report);
  });
  // When a report is deleted
  socket.on("deleteEmergencyReport", (reportId) => {
    io.emit("deleteEmergencyReport", reportId);
  });
  // When a report is updated (e.g., after voting)
  socket.on("updateEmergencyReport", (report) => {
    io.emit("updateEmergencyReport", report);
  });
}

function handleAdminRoom(socket, io) {
  socket.on("join-admin-room", async (data) => {
    try {
      const { username } = data;
      
      const cookies = socket.handshake.headers.cookie;
      if (!cookies) {
        console.log('No cookies found in socket handshake');
        return;
      }
      
      const mockReq = {
        cookies: parseCookies(cookies)
      };
      
      const privilege = getPrivilegeFromCookie(mockReq);
      const verifiedUsername = await getUsernameFromCookie(mockReq);
      
      if (privilege === 'Administrator' && verifiedUsername === username) {
        // Join the admin room
        socket.join('admin-room');
        console.log(`Admin ${username} joined admin-room`);
      } else {
        console.log(`User ${username} attempted to join admin-room but is not authorized. Privilege: ${privilege}`);
      }
    } catch (error) {
      console.error('Error handling join-admin-room event:', error);
    }
  });
}

function parseCookies(cookieString) {
  const cookies = {};
  if (!cookieString) return cookies;
  
  cookieString.split(';').forEach(cookie => {
    const parts = cookie.trim().split('=');
    if (parts.length >= 2) {
      const key = parts[0];
      const value = parts.slice(1).join('=');
      cookies[key] = value;
    }
  });
  
  return cookies;
}
  
function handleDisconnect(socket) {
  socket.on("disconnect", () => {
    console.log("Socket disconnected:", socket.id);
  });
}
  
export default function setupSocketHandlers(io) {
  io.on("connection", (socket) => {
    console.log("Socket connected:", socket.id);
    handlePublicChat(socket, io);
    handlePrivateRoom(socket);
    handleStatusSharing(socket, io);
    handleEmergencyReports(socket, io);
    handleAdminRoom(socket);
    handleDisconnect(socket);
  });
}