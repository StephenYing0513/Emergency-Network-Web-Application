import express from "express";
import dotenv from "dotenv";
import connectDB from "./config/db.js";
import path from "path";
import { fileURLToPath } from "url";
import http from "http";
import { Server } from "socket.io";
import setupSwagger from "./routes/swaggerConfig.js";
import registerAllRoutes from "./routes/index.js";
import { setupExpress } from "./config/expressSetup.js";
import { setupSocket } from "./config/socketSetup.js";
import { setupAuthHelpers } from "./config/authHelperSetup.js";
import DAO from "./dao/DAO.js";
import MongoDB from "./dao/MongoDB.js";
import setupMissingSoundHandler from "./utils/missingSoundHandler.js";
import registerAllRoutes from "./routes/index.js";
import setupSocketHandlers from "./utils/socketHandler.js";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const server = http.createServer(app);
const io = new Server(server, { pingInterval: 25000, pingTimeout: 60000 });

// Bind io to req
app.use((req, res, next) => {
  req.io = io;
  next();
});

// Setup modular responsibilities
setupSocket(io);
setupExpress(app, __dirname);
setupSwagger(app);
setupAuthHelpers();

// Route setup
registerAllRoutes(app);

// Database setup (remains here)
if (process.env.NODE_ENV === "test") {
  console.log("Using local/in-memory db for testing");
} else {
  connectDB();
  const mongoDB = new MongoDB(process.env.MONGO_URI);
  mongoDB.init().then(() => {
    DAO.db = mongoDB;
    console.log("MongoDB Initialized");
  });
}

// Start server
const PORT = process.env.PORT || 5000;
if (process.env.NODE_ENV !== "test") {
  server.listen(PORT, () => console.log(`Server running on port ${PORT}`));
}

export default app;
export { io };
