import UserDAO from "./UserDAO.js";
import bcrypt from "bcryptjs";

class UserProfile {
  constructor() {
    this.userDAO = UserDAO.getInstance();
  }

  // Get a user profile by ID
  async getById(userId) {
    try {
      const user = await this.userDAO.db.readResource("users", {
        _id: this.userDAO.db.objectId(userId),
      });

      if (!user) return null;

      return {
        id: user._id,
        username: user.username,
        privilege: user.privilege || "Citizen",
        accountStatus: user.accountStatus || "Active",
        status: user.status || "undefined",
        isOnline: user.isOnline || false,
      };
    } catch (error) {
      console.error("Error getting user profile by ID:", error);
      throw error;
    }
  }

  // Get all user profiles
  async getAll() {
    try {
      const allUsers = await this.userDAO.db.readResources("users", {});
      return allUsers.map((user) => ({
        id: user._id,
        username: user.username,
        privilege: user.privilege || "Citizen",
        accountStatus: user.accountStatus || "Active",
        status: user.status || "undefined",
        isOnline: user.isOnline || false,
      }));
    } catch (error) {
      console.error("Error getting all user profiles:", error);
      throw error;
    }
  }

  // Validate username availability
  async validateUsername(username, currentUsername) {
    try {
      const basicValidationResult = this._validatePresenceAndFormat(username);
      if (!basicValidationResult.isValid) return basicValidationResult;
  
      const uniquenessResult = await this._checkUsernameUniqueness(username, currentUsername);
      return uniquenessResult;
    } catch (error) {
      console.error("Error validating username:", error);
      throw error;
    }
  }
  
  // --- Private Helpers ---
  
  _validatePresenceAndFormat(username) {
    if (!username) {
      return {
        success: false,
        message: "Username is required",
        isValid: false,
      };
    }
  
    const validationError = this.userDAO.validateUsername(username);
    if (validationError) {
      return {
        success: false,
        message: validationError,
        isValid: false,
      };
    }
  
    return { success: true, isValid: true };
  }
  
  async _checkUsernameUniqueness(username, currentUsername) {
    const lowercaseUsername = username.toLowerCase();
    const existingUser = await this.userDAO.findByUsername(lowercaseUsername);
  
    if (existingUser && existingUser.username !== currentUsername) {
      return {
        success: false,
        message: "Username already exists",
        isValid: false,
      };
    }
  
    return {
      success: true,
      message: "Username is valid",
      isValid: true,
    };
  }
  

  // Update user profile
  async update(userId, updates) {
    try {
      // Hash password if provided
      if (updates.newPassword) {
        const hashedPassword = await bcrypt.hash(updates.newPassword, 10);
        updates.password = hashedPassword;
        delete updates.newPassword;
      }

      await this.userDAO.db.updateResourceById("users", userId, updates);
      return await this.getById(userId);
    } catch (error) {
      console.error("Error updating user profile:", error);
      throw error;
    }
  }

  // Check if at least one active admin remains after changes
  async hasAtLeastOneActiveAdmin(username) {
    return await this.userDAO.checkAtLeastOneAdmin(username);
  }

  // Update username references across collections
  async updateUsernameReferences(oldUsername, newUsername) {
    try {
      const collections = await this.userDAO.db.connection.db
        .listCollections()
        .toArray();
      
      for (const collection of collections) {
        const collName = collection.name;
        
        // Skip the users collection as we've already updated it
        if (collName === "users") continue;
        
        await this._updateUsernameInCollection(collName, oldUsername, newUsername);
      }
      
      console.log("Successfully updated all username references in the database");
    } catch (error) {
      console.error("Error updating username references:", error);
      throw error;
    }
  }

  // Helper method to update username in a specific collection
  async _updateUsernameInCollection(collName, oldUsername, newUsername) {
    try {
      const hasMatches = await this._collectionHasUser(collName, oldUsername);
      if (!hasMatches) return;
  
      console.log(`Found potential matches in collection ${collName}`);
  
      await this._updateRegularFields(collName, oldUsername, newUsername);
  
      await this._handleSpecialCases(collName, oldUsername, newUsername);
    } catch (err) {
      console.log(`Error processing collection ${collName}:`, err.message);
    }
  }

  async _collectionHasUser(collName, username) {
    const result = await this.userDAO.db.connection
      .collection(collName)
      .find({
        $or: [
          { sender: username },
          { username: username },
          { author: username },
          { participants: username },
          { readBy: username },
        ],
      })
      .limit(1)
      .toArray();
  
    return result.length > 0;
  }
  
  async _handleSpecialCases(collName, oldUsername, newUsername) {
    if (collName === "chatrooms") {
      await this._updateChatroomCollection(collName, oldUsername, newUsername);
    } else {
      await this._updateArrayFields(collName, oldUsername, newUsername);
    }
  
    if (collName === "evacuationgroups") {
      await this._updateEvacuationGroups(oldUsername, newUsername);
    }
  }
  
  // async _updateUsernameInCollection(collName, oldUsername, newUsername) {
  //   try {
  //     // Check if this collection has any documents with the old username
  //     const result = await this.userDAO.db.connection
  //       .collection(collName)
  //       .find({
  //         $or: [
  //           { sender: oldUsername },
  //           { username: oldUsername },
  //           { author: oldUsername },
  //           { participants: oldUsername },
  //           { readBy: oldUsername },
  //         ],
  //       })
  //       .limit(1)
  //       .toArray();

  //     if (result.length === 0) return;

  //     console.log(`Found potential matches in collection ${collName}`);

  //     // Update regular fields (sender, username, author)
  //     await this._updateRegularFields(collName, oldUsername, newUsername);

  //     // Handle special collections
  //     if (collName === "chatrooms") {
  //       await this._updateChatroomCollection(collName, oldUsername, newUsername);
  //     } else {
  //       // For other collections, update array fields (participants, readBy)
  //       await this._updateArrayFields(collName, oldUsername, newUsername);
  //     }

  //     // Handle special case for evacuation groups
  //     if (collName === "evacuationgroups") {
  //       await this._updateEvacuationGroups(oldUsername, newUsername);
  //     }
  //   } catch (err) {
  //     console.log(`Error processing collection ${collName}:`, err.message);
  //   }
  // }

  // Update regular fields in a collection
  async _updateRegularFields(collName, oldUsername, newUsername) {
    const updateFields = ["sender", "username", "author"];
    for (const field of updateFields) {
      const updateQuery = {};
      updateQuery[field] = oldUsername;

      const updateOp = {};
      updateOp[`$set`] = {};
      updateOp[`$set`][field] = newUsername;

      const updateResult = await this.userDAO.db.connection
        .collection(collName)
        .updateMany(updateQuery, updateOp);

      if (updateResult.matchedCount > 0) {
        console.log(
          `Updated ${updateResult.modifiedCount} documents in ${collName} for field ${field}`
        );
      }
    }
  }

  // Update array fields in a collection
  async _updateArrayFields(collName, oldUsername, newUsername) {
    const arrayFields = ["participants", "readBy"];
    for (const field of arrayFields) {
      const arrayQuery = {};
      arrayQuery[field] = oldUsername;

      const arrayUpdate = { $set: {} };
      arrayUpdate.$set[`${field}.$`] = newUsername;

      const arrayUpdateResult = await this.userDAO.db.connection
        .collection(collName)
        .updateMany(arrayQuery, arrayUpdate);

      if (arrayUpdateResult.matchedCount > 0) {
        console.log(
          `Updated ${arrayUpdateResult.modifiedCount} documents in ${collName} for array field ${field}`
        );
      }
    }
  }

  // Update chatroom collection
  async _updateChatroomCollection(collName, oldUsername, newUsername) {
    const collection = this.userDAO.db.connection.collection(collName);
  
    await this._updateParticipants(collection, oldUsername, newUsername);
    await this._updateRoomNames(collection, oldUsername, newUsername);
  }
  
  // --- Subtasks ---
  
  async _updateParticipants(collection, oldUsername, newUsername) {
    const rooms = await collection.find({ participants: oldUsername }).toArray();
  
    for (const room of rooms) {
      const updatedParticipants = room.participants
        .map((p) => (p === oldUsername ? newUsername : p))
        .sort();
  
      await collection.updateOne(
        { _id: room._id },
        { $set: { participants: updatedParticipants } }
      );
  
      console.log(
        `Updated room participants from ${JSON.stringify(room.participants)} to ${JSON.stringify(updatedParticipants)}`
      );
    }
  }
  
  async _updateRoomNames(collection, oldUsername, newUsername) {
    const rooms = await collection
      .find({ name: { $regex: oldUsername, $options: "i" } })
      .toArray();
  
    for (const room of rooms) {
      const newName = room.name.replace(oldUsername, newUsername);
      await collection.updateOne(
        { _id: room._id },
        { $set: { name: newName } }
      );
      console.log(`Updated room name from "${room.name}" to "${newName}"`);
    }
  }
  

  // Update evacuation groups collection
  async _updateEvacuationGroups(oldUsername, newUsername) {
    const evacGroups = await this.userDAO.db.connection
      .collection("evacuationgroups")
      .find({ members: oldUsername })
      .toArray();

    for (const group of evacGroups) {
      const updatedMembers = group.members.map((m) =>
        m === oldUsername ? newUsername : m
      );
      const updatedTasks = (group.tasks || []).map((task) => ({
        ...task,
        owner: task.owner === oldUsername ? newUsername : task.owner,
        createdBy:
          task.createdBy === oldUsername ? newUsername : task.createdBy,
      }));
      await this.userDAO.db.connection
        .collection("evacuationgroups")
        .updateOne(
          { _id: group._id },
          { $set: { members: updatedMembers, tasks: updatedTasks } }
        );
      console.log(
        `Updated group ${group._id} members and tasks from ${oldUsername} to ${newUsername}`
      );
    }
  }
}

export default UserProfile;