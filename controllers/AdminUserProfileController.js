import UserDAO from "../models/UserDAO.js";
import UserProfile from "../models/userProfile.js";
import { getPrivilegeFromCookie, getUsernameFromCookie } from "../middlewares/authHelper.js";

function extractPermittedUserUpdates(body, currentUser) {
  const updates = {};

  if (body.username) {
    updates.username = body.username;
    updates.lowercase_username = body.username.toLowerCase();
  }

  // Only admins can modify privilege
  if (
    currentUser?.privilege === "Administrator" &&
    ["Administrator", "Coordinator", "Citizen"].includes(body.privilege)
  ) {
    updates.privilege = body.privilege;
  }

  // Only admins can modify accountStatus
  if (
    currentUser?.privilege === "Administrator" &&
    ["Active", "Inactive"].includes(body.accountStatus)
  ) {
    updates.accountStatus = body.accountStatus;
  }

  if (body.newPassword) {
    updates.newPassword = body.newPassword; // hashing handled by UserProfile model
  }

  return updates;
}


// Get permitted user updates from data
function getPermittedUserUpdates(data) {
  const allowedFields = [
    "username",
    "privilege",
    "accountStatus",
    "newPassword",
  ];
  const updates = {};
  for (const field of allowedFields) {
    if (data[field] !== undefined) updates[field] = data[field];
  }
  return updates;
}

// Render the admin user profile page
const getAdminUserProfilePage = async (req, res) => {
  try {
    const adminUsername = await getUsernameFromCookie(req);
    const privilege = getPrivilegeFromCookie(req);
    if (!adminUsername) {
      return res.status(401).send("Invalid token");
    }
    const userDAO = UserDAO.getInstance();
    const currentUser = await userDAO.findByUsername(adminUsername);
    if (!currentUser || privilege !== "Administrator") {
      return res.status(403).send("Forbidden - Administrator access required");
    }

    // Get all users for the admin interface
    const userProfile = new UserProfile();
    const users = await userProfile.getAll();

    res.render("AdminProfile", {
      users,
      currentUsername: adminUsername,
    });
  } catch (error) {
    console.error("Error rendering admin user profile page:", error);
    res.status(500).send("Server error");
  }
};

// Get all users for the admin panel
const getAllUsers = async (req, res) => {
  try {
    const adminUsername = await getUsernameFromCookie(req);
    if (!adminUsername) {
      return res.status(401).json({ success: false, message: "Invalid token" });
    }
    const userDAO = UserDAO.getInstance();
    const currentUser = await userDAO.findByUsername(adminUsername);
    const privilege = getPrivilegeFromCookie(req);
    if (!currentUser || privilege !== "Administrator") {
      return res.status(403).json({
        success: false,
        message: "Forbidden - Administrator access required",
      });
    }

    // Get all users from the database
    const userProfile = new UserProfile();
    const users = await userProfile.getAll();

    return res.status(200).json({
      success: true,
      users: users,
    });
  } catch (error) {
    console.error("Error getting all users:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

// Get a specific user profile by ID
const getUserProfile = async (req, res) => {
  try {
    const adminUsername = await getUsernameFromCookie(req);
    if (!adminUsername) {return res.status(401).json({ success: false, message: "Invalid token" });}
    const userDAO = UserDAO.getInstance();
    const currentUser = await userDAO.findByUsername(adminUsername);
    const privilege = getPrivilegeFromCookie(req);
    if (!currentUser || privilege !== "Administrator") {return res.status(403).json({success: false, message: "Forbidden - Administrator access required",});
    }
    const userId = req.params.id;
    const userProfile = new UserProfile();
    const user = await userProfile.getById(userId);
    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    }
    return res.status(200).json({success: true, user: user,});
  } catch (error) {
    console.error("Error getting user profile:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

//Update a user profile
const updateUserProfile = async (req, res) => {
  try {
    const currUser = await getUsernameFromCookie(req);
    const result = await validateAdminCredentials(req);
    if (!result.success) return respondAuthFailure(res, result);
    const userId = req.params.id;
    const updates = getPermittedUserUpdates(req.body);
    const userDAO = UserDAO.getInstance();
    const userProfile = new UserProfile();
    const targetUser = await fetchTargetUser(userDAO, userId);
    if (!targetUser) return respondNotFound(res);
    const currentUser = await userDAO.findByUsername(currUser);
    if (await shouldPreventAdminDemotion(targetUser, updates, userProfile)) {return respondDemotionBlocked(res);}
    const oldUsername = targetUser.username;
    const processedUpdates = extractPermittedUserUpdates(req.body, currentUser);
    const updatedUser = await userProfile.update(userId, processedUpdates);
    if (updates.username && updates.username !== oldUsername) {await handleUsernameChange(oldUsername, updates.username, userProfile);}
    if (updates.accountStatus === "Inactive" && targetUser.isOnline) {handleAccountDeactivation(req, targetUser, result.adminUsername);}
    broadcastProfileUpdate(req, updatedUser, result.adminUsername);
    return res.status(200).json({success: true, message: "User profile updated successfully", user: updatedUser,});
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

function respondAuthFailure(res, result) {
  return res.status(result.status).json({
    success: false,
    message: result.message,
  });
}

function respondNotFound(res) {
  return res.status(404).json({
    success: false,
    message: "User not found",
  });
}

function respondDemotionBlocked(res) {
  return res.status(400).json({
    success: false,
    message: "System must have at least one active Administrator",
  });
}

async function fetchTargetUser(userDAO, userId) {
  return await userDAO.db.readResource("users", {
    _id: userDAO.db.objectId(userId),
  });
}


// Helper function to validate admin credentials
async function validateAdminCredentials(req) {
  const adminUsername = await getUsernameFromCookie(req);
  if (!adminUsername) {
    return { 
      success: false, 
      status: 401, 
      message: "Invalid token" 
    };
  }
  
  const userDAO = UserDAO.getInstance();
  const currentUser = await userDAO.findByUsername(adminUsername);
  const currentPrivilege = getPrivilegeFromCookie(req);
  
  if (!currentUser || currentPrivilege !== "Administrator") {
    return { 
      success: false, 
      status: 403, 
      message: "Forbidden - Administrator access required" 
    };
  }
  
  return { 
    success: true, 
    adminUsername 
  };
}

// Check if admin demotion should be prevented
async function shouldPreventAdminDemotion(targetUser, updates, userProfile) {
  const isDowngrading = 
    (updates.privilege === "Coordinator" || 
     updates.privilege === "Citizen" ||
     updates.accountStatus === "Inactive") && 
    targetUser.privilege === "Administrator" && 
    targetUser.accountStatus === "Active";
    
  if (isDowngrading) {
    const canDemote = await userProfile.hasAtLeastOneActiveAdmin(targetUser.username);
    return !canDemote;
  }
  
  return false;
}

// Handle username change across the system
async function handleUsernameChange(oldUsername, newUsername, userProfile) {
  console.log(`Username changed from ${oldUsername} to ${newUsername}`);
  await userProfile.updateUsernameReferences(oldUsername, newUsername);
}

// Handle account deactivation for online users
function handleAccountDeactivation(req, targetUser, adminUsername) {
  if (!req.io) return;
  
  console.log(`Admin ${adminUsername} deactivated account for user ${targetUser.username}`);

  // Emit the account-deactivated event to the user's room
  req.io.to(targetUser.username).emit("account-deactivated", {
    message: "Your account has been deactivated by an administrator. You will now be logged out.",
  });

  console.log(`Sent account-deactivated notification to ${targetUser.username}`);
}

// Broadcast user profile update to admin room
function broadcastProfileUpdate(req, updatedUser, adminUsername) {
  if (!req.io) return;
  
  const userForBroadcast = {
    ...updatedUser,
    updatedBy: adminUsername,
  };

  // Broadcast to admin room
  req.io.to("admin-room").emit("user-profile-updated", userForBroadcast);
  console.log(`Broadcast user profile update for ${updatedUser.username} to all admins`);
}

// Validate a username before updating a user profile
// const validateUsername = async (req, res) => {
//   try {
//     const adminUsername = await getUsernameFromCookie(req);
//     if (!adminUsername) {
//       return res.status(401).json({ success: false, message: "Invalid token" });
//     }
//     const userDAO = UserDAO.getInstance();
//     const currentUser = await userDAO.findByUsername(adminUsername);
//     const privilege = getPrivilegeFromCookie(req);
//     if (!currentUser || privilege !== "Administrator") {
//       return res.status(403).json({
//         success: false,
//         message: "Forbidden - Administrator access required",
//       });
//     }

//     const { username, currentUsername } = req.body;
//     const userProfile = new UserProfile();
//     const validationResult = await userProfile.validateUsername(username, currentUsername);
    
//     return res.status(validationResult.success ? 200 : 400).json(validationResult);
//   } catch (error) {
//     console.error("Error validating username:", error);
//     return res.status(500).json({
//       success: false,
//       message: "Server error",
//       isValid: false,
//     });
//   }
// };
const validateUsername = async (req, res) => {
  try {
    const adminUsername = await getUsernameFromCookie(req);
    if (!adminUsername) return respondUnauthorized(res);

    const userDAO = UserDAO.getInstance();
    const currentUser = await userDAO.findByUsername(adminUsername);
    const privilege = getPrivilegeFromCookie(req);

    if (!isAdmin(currentUser, privilege)) return respondForbidden(res);

    const { username, currentUsername } = req.body;
    const userProfile = new UserProfile();
    const validationResult = await userProfile.validateUsername(username, currentUsername);

    return res.status(validationResult.success ? 200 : 400).json(validationResult);
  } catch (error) {
    console.error("Error validating username:", error);
    return respondServerError(res);
  }
};
function respondUnauthorized(res) {
  return res.status(401).json({ success: false, message: "Invalid token" });
}

function respondForbidden(res) {
  return res.status(403).json({
    success: false,
    message: "Forbidden - Administrator access required",
  });
}

function respondServerError(res) {
  return res.status(500).json({
    success: false,
    message: "Server error",
    isValid: false,
  });
}

function isAdmin(user, privilege) {
  return user && privilege === "Administrator";
}


export {
  getAdminUserProfilePage,
  getUserProfile,
  getAllUsers,
  updateUserProfile,
  validateUsername,
  getPermittedUserUpdates,
  extractPermittedUserUpdates,
};