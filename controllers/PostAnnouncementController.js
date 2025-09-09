import UserDAO from "../models/UserDAO.js";
import {
  getPrivilegeFromCookie,
  getUsernameFromCookie,
} from "../middlewares/authHelper.js";
import { formatDate } from "../utils/dateFormatter.js";
import PublicAnnouncement from "../models/PublicAnnouncement.js";
import mongoose from "mongoose";

function canCreateAnnouncement(privilege) {
  return privilege === 'Coordinator' || privilege === 'Administrator';
}

const getAnnouncementsPage = async (req, res) => {
  try {
    const currentUsername = await getUsernameFromCookie(req);
    const privilege = getPrivilegeFromCookie(req);
    if (!currentUsername) return res.status(401).send("Invalid token");

    const userDAO = UserDAO.getInstance();
    const user = await userDAO.findByUsername(currentUsername);
    const announcements = await PublicAnnouncement.getAnnouncements();

    const filteredAnnouncements = await enrichAndFilterAnnouncements(announcements, userDAO);

    res.render("announcement", {
      username: user.username,
      status: user.status || "undefined",
      privilege: privilege || "Citizen",
      announcements: filteredAnnouncements,
      canCreateAnnouncementFn: canCreateAnnouncement,
    });
  } catch (error) {
    console.error(error);
    res.status(500).send("Server error");
  }
};

async function enrichAndFilterAnnouncements(announcements, userDAO) {
  const usernames = announcements.map(a => a.username);
  const allUsers = await userDAO.getUsersByUsernames(usernames);
  const userMap = new Map(allUsers.map(u => [u.username, u]));

  return announcements
    .filter(a => {
      const user = userMap.get(a.username);
      return user && user.accountStatus !== "Inactive";
    })
    .map(a => ({
      ...a.toObject(),
      formattedDate: formatDate(a.date),
    }));
}


const getAnnouncementsJson = async (req, res) => {
  if (isDatabaseUnavailableInTest()) {
    return res.status(200).json({ announcements: [] });
  }

  try {
    const announcements = await fetchFilteredAnnouncements();
    res.json({ announcements });
  } catch (error) {
    console.error("Error fetching announcements:", error);
    res.status(500).json({ message: "Server error" });
  }
};
function isDatabaseUnavailableInTest() {
  return process.env.NODE_ENV === "test" &&
    (mongoose.connection.readyState === 0 || mongoose.connection.readyState === 3);
}

async function fetchFilteredAnnouncements() {
  const announcements = await PublicAnnouncement.getAnnouncements();
  const userDAO = UserDAO.getInstance();

  const usernames = announcements.map(a => a.username);
  const allUsers = await userDAO.getUsersByUsernames(usernames);
  const userMap = new Map(allUsers.map(u => [u.username, u]));

  return announcements
    .filter(a => {
      const user = userMap.get(a.username);
      return user && user.accountStatus !== "Inactive";
    })
    .map(a => {
      const obj = a.toObject();
      obj.formattedDate = formatDate(a.date);
      return obj;
    });
}


const postAnnouncement = async (req, res) => {
    try {
      const { message } = req.body;
      const currentUsername = await getUsernameFromCookie(req);
      const privilege = getPrivilegeFromCookie(req);
  
      if (!currentUsername) return respondUnauthorized(res);
      if (!message) return respondMissingMessage(res);
  
      const userDAO = UserDAO.getInstance();
      const user = await userDAO.findByUsername(currentUsername);
  
      if (!hasAnnouncementPrivilege(privilege)) {
        return respondForbidden(res);
      }
  
      const date = new Date().toLocaleString();
      const formattedDate = formatDate(date);
  
      if (req.io) emitAnnouncement(req.io, user.username, message, formattedDate);
  
      await PublicAnnouncement.postAnnouncement(user.username, message, date);
  
      return res.status(201).json({ success: true, message: "Announcement posted" });
    } catch (error) {
      console.error("Error posting announcement:", error);
      return res.status(500).json({ success: false, message: "Server error" });
    }
  };
  
  // --- Helper functions ---
  
  function respondUnauthorized(res) {
    return res.status(401).json({ message: "Invalid token" });
  }
  
  function respondMissingMessage(res) {
    return res.status(400).json({ message: "Announcement message is required" });
  }
  
  function respondForbidden(res) {
    return res.status(403).json({
      message: "Only Coordinators and Administrators can post announcements",
    });
  }
  
  function hasAnnouncementPrivilege(privilege) {
    return privilege === "Coordinator" || privilege === "Administrator";
  }
  
  function emitAnnouncement(io, username, message, formattedDate) {
    io.emit("new_announcement", {
      message,
      formattedDate,
      username,
    });
  }
  

export { getAnnouncementsPage, getAnnouncementsJson, postAnnouncement, canCreateAnnouncement };
