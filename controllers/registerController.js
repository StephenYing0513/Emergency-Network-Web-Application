import bcrypt from 'bcryptjs';
import UserDAO from '../models/UserDAO.js';
import jwt from 'jsonwebtoken';

const tokenExpiration = 3600;

async function validateUserRegistration(userDAO, username, password) {
  const username_lower = username.toLowerCase();
  const errors = await userDAO.register(username, username_lower, password);
  return { errors, username_lower };
}

async function authenticateExistingUser(userDAO, username_lower, password, res) {
  const existingUser = await userDAO.findByUsername(username_lower);
  if (existingUser) {
    if (!existingUser.password) {
      return res.status(500).json({ message: "Server error: User password missing from database." });
    }

    const passwordMatch = await bcrypt.compare(password, existingUser.password);
    if (passwordMatch) {
      await userDAO.updateCitizen(existingUser.username, { isOnline: true });
      const token = generateToken(existingUser._id, existingUser.privilege);
      res.cookie('token', token, { httpOnly: true });
      return res.status(201).json({
        message: "User already registered. Redirecting to Directory.",
        redirect: true,
        token: token
      });
    } else {
      return res.status(400).json({
        message: "Please re-enter username and/or password."
      });
    }
  }
  return null; // Not an existing user
}

async function confirmUserCreation(confirm, res) {
  if (!confirm) {
    return res.status(200).json({
      message: "The username and password are available. Do you want to create a new user?",
      needConfirmation: true
    });
  }
  return null;
}

async function createNewUser(userDAO, username, password, res) {
  const newUser = await userDAO.createUser(username, password);
  await userDAO.updateCitizen(newUser.username, { isOnline: true });
  const token = generateToken(newUser._id, newUser.privilege);
  res.cookie('token', token, { httpOnly: true });
  return res.status(201).json({ 
    message: "User registered successfully",
    user: newUser,
    token: token
  });
}

function generateToken(userId, privilege) {
  return jwt.sign({ userId, privilege }, process.env.JWT_SECRET, { expiresIn: tokenExpiration });
}

// Controller method
const registerController = {
  registerUser: async (req, res) => {
    try {
      const userDAO = new UserDAO(process.env.MONGO_URI);
      const { username, password, confirm } = req.body;

      const { errors, username_lower } = await validateUserRegistration(userDAO, username, password);
      if (errors.length > 0) return res.status(400).json({ errors });

      const existingUserResponse = await authenticateExistingUser(userDAO, username_lower, password, res);
      if (existingUserResponse) return existingUserResponse;

      const confirmResponse = await confirmUserCreation(confirm, res);
      if (confirmResponse) return confirmResponse;

      return await createNewUser(userDAO, username, password, res);
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: "Server error", error });
    }
  }
};

export default registerController;
