import UserDAO from "../models/UserDAO.js";
import { configureAuthHelpers } from "../middlewares/authHelper.js";

export function setupAuthHelpers() {
  configureAuthHelpers({
    getUsernameById: async (id) => {
      const user = await UserDAO.getInstance().findById(id);
      return user?.username || null;
    },
  });
}
