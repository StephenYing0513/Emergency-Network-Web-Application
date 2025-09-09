import express from "express";
import jwt from "jsonwebtoken";
import verifyJWT from "../middlewares/verifyJWT.js";
import { getDirectory } from "../controllers/LoginLogoutController.js";
import { renderGroupListPage } from "../controllers/CreateGroupController.js";

const router = express.Router();

router.get("/", (req, res) => {
  res.render("index");
});

router.get("/register", (req, res) => {
  res.render("register");
});

router.get("/directory", verifyJWT, getDirectory);

router.get("/public-chat", verifyJWT, async (req, res) => {
  const token = req.cookies.token;
  const decoded = jwt.verify(token, process.env.JWT_SECRET);
  const currentUsername = decoded.id;
  res.render("public-chat", { currentUsername });
});

router.get("/group-list", verifyJWT, renderGroupListPage);

export default router;
