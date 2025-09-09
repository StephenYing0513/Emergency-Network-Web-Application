import MongoDB from "../dao/MongoDB.js";
import { formatDate } from '../utils/dateFormatter.js';

class ESNDirectory {
  constructor(dbConnection) {
    this.db = new MongoDB(dbConnection);
    // console.log("Connecting to:", dbConnection);

    this.UserModel = this.db.getModel("users"); 
  }

  async getAllUsersWithStatus() {
    const users = await this.UserModel.find(
      { accountStatus: { $ne: "Inactive" } }, 
      "username isOnline status statusTime accountStatus"
    ).lean();
  
    const mappedUsers = users.map(user => ({
      username: user.username,
      isOnline: user.isOnline ? "online" : "offline",
      status: user.status,
      statusTime: user.statusTime ? formatDate(user.statusTime) : null
    }));
  
    return mappedUsers.sort((a, b) => {
      if (!a.username || !b.username) return 0;
      if (a.isOnline === "online" && b.isOnline !== "online") return -1;
      if (a.isOnline !== "online" && b.isOnline === "online") return 1;
      return a.username.localeCompare(b.username);
    });
  }
  
  

  async getAllOnlineUsers() {
    const users = await this.UserModel.find(
      { isOnline: true, accountStatus: { $ne: "Inactive" } },
      "username"
    ).lean();
    return users.map(user => user.username);
  }
  
  async getAllOfflineUsers() {
    const users = await this.UserModel.find(
      { isOnline: false, accountStatus: { $ne: "Inactive" } },
      "username"
    ).lean();
    return users.map(user => user.username);
  }
  

  async getUserRecordsById(id) {
    return await this.UserModel.findById(id);
  }
}



export {ESNDirectory};

let esnDirectory = null;
if (process.env.MONGO_URI) {
  esnDirectory = new ESNDirectory(process.env.MONGO_URI);
}
export default esnDirectory;