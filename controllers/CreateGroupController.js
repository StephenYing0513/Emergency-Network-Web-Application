import evacuationGroup from '../models/EvacuationGroup.js';
import UserDAO from '../models/UserDAO.js';
const userDAO = UserDAO.getInstance();
import {getUsernameFromCookie} from '../middlewares/authHelper.js';

export const getGroups = async (req, res) => {
  try {
    const { sortBy = 'createdAt' } = req.query;
    const groups = await evacuationGroup.getAllGroupsSorted(sortBy);
    // if (!groups.length) return res.status(404).json([]);
    res.json(groups);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const createGroup = async (req, res) => {
    try {
      const { name, area, members } = req.body;
      const creator = await getUsernameFromCookie(req);
  
      const finalMembers = Array.from(new Set([...(members || []), creator]));
      const group = await evacuationGroup.createGroup(creator, name, area, finalMembers);
  
      res.status(201).json(group);
    } catch (err) {
      res.status(err.message.includes("exists") ? 409 : 400).json({ error: err.message });
    }
  };
  

export const getGroupMembers = async (req, res) => {
  try {
    const { groupId } = req.params;
    const group = await evacuationGroup.model.findById(groupId);
    if (!group) return res.status(404).json({ error: "Group not found" });
    res.json(group.members);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const getCitizens = async(req, res) => {
    try {
        const users = await userDAO.db.readResources("users", {});
        const sanitized = users.map(user => ({
          username: user.username,
          status: user.status,
          isOnline: user.isOnline || false
        }));
        res.json(sanitized);
      } catch (err) {
        res.status(500).json({ error: "Failed to fetch citizens" });
      }
};

export const renderGroupListPage = async (req, res) => {
    try {
      const username = await getUsernameFromCookie(req);
  
      const user = await userDAO.findByUsername(username);
  
      if (!user) {
        console.log("⚠️ User not found:", username);
        return res.status(404).send("User not found");
      }
  
      res.render("GroupList", {
        username: user.username,
        status: user.status
      });
    } catch (err) {
      res.status(500).send("Failed to render group list page.");
    }
  };


  