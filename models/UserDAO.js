import MongoDB from "../dao/MongoDB.js";
import bcrypt from "bcryptjs";
import path from "path";
import { fileURLToPath } from "url";
import fs from "fs";
import { ObjectId } from "mongodb";

let instance = null;

class UserDAO {
  constructor(dbConnection) {
    this.db = new MongoDB(dbConnection);

    const __filename = fileURLToPath(import.meta.url);
    const __dirname = path.dirname(__filename);
    this.bannedUsernamesPath = path.join(__dirname, "../bannedUsernames.json");
    this.bannedUsernamesSet = this.loadBannedUsernames();
  }

  static getInstance(dbConnection) {
    if (!instance || dbConnection) {
      instance = new UserDAO(dbConnection || process.env.MONGO_URI);
    }
    return instance;
  }

  static resetInstance() {
    instance = null;
  }

  async findById(id) {
  try {
    const objectId = new ObjectId(id);
    const user = await this.db.readResource("users", {
      _id: objectId
    });
    return user;
  } catch (error) {
    console.error("Error finding user by ID:", error);
    return null;
  }
}

  isValidLength(username) {
    if (!username) return "Username is required.";
    if (username.length < 3)
      return "Username must be at least 3 characters long.";
    return null;
  }

  hasInvalidCharacters(username) {
    const usernameRegex =
      /^(?!-)(?!.*-$)(?!.*\.)[A-Za-z0-9_]+(?:-[A-Za-z0-9_]+)*$/;
    if (!usernameRegex.test(username)) {
      return "Username contains invalid characters. Only letters, numbers, underscore, and hyphen (only in the middle) are allowed. Dots are not allowed.";
    }
    return null;
  }

  isBannedUsername(username) {
    if (this.bannedUsernamesSet.has(username.toLowerCase())) {
      return "This username is not allowed. Please choose a different username.";
    }
    return null;
  }

  validateUsername(username) {
    return (
      this.isValidLength(username) ||
      this.hasInvalidCharacters(username) ||
      this.isBannedUsername(username) ||
      null
    ); // No errors
  }
  validatePassword(password) {
    if (!password) return "Password is required.";
    if (password.length < 4)
      return "Password must be at least 4 characters long.";

    return null; // No errors
  }
  validateRegistration(username, username_lower, password) {
    const errors = [];
    const usernameError = this.validateUsername(username_lower);
    if (usernameError) errors.push(usernameError);

    const passwordError = this.validatePassword(password);
    if (passwordError) errors.push(passwordError);

    return errors;
  }


  async register(username, username_lower, password) {
    return this.validateRegistration(username, username_lower, password);
  }


  async findById(id) {
    try {
      const objectId = new ObjectId(id);
      const user = await this.db.readResource("users", {
        _id: objectId
      });
      return user;
    } catch (error) {
      console.error("Error finding user by ID:", error);
      return null;
    }
  }

  
  async createUser(username, password, status = "undefined", accountStatus = "Active") {
    const hashedPassword = await bcrypt.hash(password, 10);
    return this.db.createResource("users", {
      username,
      password: hashedPassword,
      status,
      lowercase_username: username.toLowerCase(),
      accountStatus,
    });
  }

  async findByUsername(username) {
    const lowercase_username = username.toLowerCase();
    const user = await this.db.readResource("users", {
      lowercase_username,
    });

    if (!user) return null;

    if (!user.password) {
      console.error(`User ${username} found but has no password stored.`);
    }

    return user;
  }

  

  async searchCitizensByUsername(keyword) {
    const users = await this.db.readResources("users", {
      lowercase_username: { $regex: keyword.toLowerCase(), $options: "i" },
      accountStatus: { $ne: "Inactive" }  
    });

    return users.map(user => ({
      username: user.username?.trim(),
      lowercase_username: user.lowercase_username,
      status: user.status || "undefined",
      isOnline: user.isOnline || false
    }));
  }

  async searchCitizensByStatus(status) {
    const users = await this.db.readResources("users", {
      status: { $regex: `^${status.trim()}\\b`, $options: "i" },
      accountStatus: { $ne: "Inactive" }  
    });

    return users.map((user) => ({
      username: user.username?.trim().replace(/,+$/, ""),
      status: user.status?.trim().replace(/,+$/, "") || "undefined",
      isOnline: user.isOnline || false,
    }));
  }

  async getStatusHistory(username, limit = 10) {
    return this.db.readResources(
      "statusLogs",
      {
        username: username,
      },
      {
        sort: { time: -1 },
        limit,
      }
    );
  }

  async authenticate(username, password) {
    const user = await this.findByUsername(username.toLowerCase());
    if (!user) return null;

    const isMatch = await bcrypt.compare(password, user.password);
    return isMatch ? user : null;
  }

  loadBannedUsernames() {
    try {
      const bannedUsernamesArray = JSON.parse(
        fs.readFileSync(this.bannedUsernamesPath, "utf-8")
      );
      return new Set(
        bannedUsernamesArray.map((username) => username.toLowerCase())
      );
    } catch (err) {
      console.error("Error reading bannedUsernames.json:", err);
      return new Set();
    }
  }

  async updateCitizen(username, updatedData) {
    return await this.db.updateResource("users", username, updatedData);
  }

  async updateCitizenStatus(username, updatedData) {
    const updateObject = {
      $set: {
        status: updatedData.status,
        statusTime: updatedData.statusTime,
      },
      $push: {
        statusHistory: {
          status: updatedData.status,
          time: updatedData.statusTime,
        },
      },
    };
    console.log("Updating user with:", updateObject);

  
    return await this.db.updateResource("users", username, updateObject);
  }

  async getStatusHistoryByUsername(username) {
    const user = await this.findByUsername(username);
    return user?.statusHistory || [];
  }

  async userExists(username) {
    const lowercase_username = username.toLowerCase();
    const existingUser = await this.db.readResource("users", {
      lowercase_username,
    });
    return existingUser ? true : false;
  }
  async getInactiveUsernames() {
    const inactiveUsers = await this.db.readResources("users", {
      accountStatus: "Inactive"
    }, {
      projection: { username: 1 }
    });
  
    return new Set(inactiveUsers.map(user => user.username));
  }
  async getUsersByUsernames(usernames) {
    return this.db.readResources(
      "users",
      { username: { $in: usernames } },
      { projection: { username: 1, accountStatus: 1 } }
    );
  }

  async checkAtLeastOneAdmin(targetUsername) {
    const activeAdmins = await this.db.readResources("users", {
      privilege: "Administrator",
      accountStatus: "Active",
      username: { $ne: targetUsername }
    });
    return activeAdmins.length > 0;
  }

  async isActiveUser(username){
    const user = await this.findByUsername(username);
    if (!user) return false;
    return user.accountStatus==='Active' ? true : false;
  }
  
}

export default UserDAO;
