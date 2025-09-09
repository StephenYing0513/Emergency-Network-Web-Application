import UserDAO from "../../models/UserDAO.js";
const MONGO_URI = "mongodb://localhost:27017/test_db5";
beforeAll(async () => {
    global.citizenDAO = new UserDAO(MONGO_URI);
  });
  
  afterAll(async () => {
      await global.citizenDAO.db.connection.dropDatabase();
      await global.citizenDAO.db.close();
  });


  describe("updateCitizenStatus", () => {
    it("should update status and push to statusHistory", async () => {
        await global.citizenDAO.createUser("StatusTestUser", "testpass");
      
        const statusUpdate = {
          status: "ok",
          statusTime: new Date().toISOString(),
        };
      
        await global.citizenDAO.updateCitizenStatus("StatusTestUser", statusUpdate);
      
        const user = await global.citizenDAO.findByUsername("StatusTestUser");
        expect(user.status).toBe("ok");
        expect(user.statusHistory.at(-1).status).toBe("ok");
      });
      
  });

  describe("getStatusHistoryByUsername", () => {
    it("should return status history array", async () => {
      const username = "HistoryUser";
      await global.citizenDAO.createUser(username, "pass123");
  
      await global.citizenDAO.updateCitizenStatus(username, {
        status: "ok",
        statusTime: new Date().toISOString(),
      });
  
      const history = await global.citizenDAO.getStatusHistoryByUsername(username);
      expect(Array.isArray(history)).toBe(true);
      expect(history[0].status).toBe("ok");
    });
  
    it("should return empty array for nonexistent user", async () => {
      const history = await global.citizenDAO.getStatusHistoryByUsername("nonexistent_user");
      expect(history).toEqual([]);
    });
  });

  describe("userExists", () => {
    it("should return true if user exists", async () => {
      const username = "ExistUser";
      await global.citizenDAO.createUser(username, "password");
  
      const exists = await global.citizenDAO.userExists(username);
      expect(exists).toBe(true);
    });
  
    it("should return false if user does not exist", async () => {
      const exists = await global.citizenDAO.userExists("ghostUser");
      expect(exists).toBe(false);
    });
  });
  
  describe("searchCitizensByStatus", () => {
    beforeAll(async () => {
      await global.citizenDAO.createUser("User1", "pass1", "ok");
      await global.citizenDAO.createUser("User2", "pass2", "ok");
      await global.citizenDAO.createUser("User3", "pass3", null);
      await global.citizenDAO.db.createResource("users", {
        username: "User4",
        password: "pass4",
        status: "undefined",
        isOnline: true,
        lowercase_username: "user4"
      });
    });
  
    it("should return users whose status starts with 'ok'", async () => {
      const results = await global.citizenDAO.searchCitizensByStatus("ok");
  
      expect(results.length).toBeGreaterThanOrEqual(2);
      const usernames = results.map(u => u.username);
      expect(usernames).toEqual(expect.arrayContaining(["User1", "User2"]));
  
      results.forEach((user) => {
        expect(user.status).toBe("ok");
        expect(typeof user.isOnline).toBe("boolean");
      });
    });
  
    it("should fallback to 'undefined' if user.status is null", async () => {
      const results = await global.citizenDAO.searchCitizensByUsername("user3");
      const user3 = results.find((u) => u.username === "User3");
      expect(user3).toBeDefined();
      expect(user3.status).toBe("undefined");
    });
  });
  