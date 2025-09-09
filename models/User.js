class User {
  constructor({username, password}) {
    this.username = username;
    this.password = password;
    this.privilege = privilege;
    status = "undefined";
    statusTime = null;
    statusHistory = [];
  }
  markAsOnline() {
    this.isOnline = true;
  }

  markAsOffline() {
    this.isOnline = false;
  }
}

export default User;
