import express from "express";
import cookieParser from "cookie-parser";
import suspendNormalOperation from "../middlewares/suspendNormalOperation.js";

export function setupExpress(app, rootDir) {
  app.set("view engine", "ejs");
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());
  app.use(express.static(rootDir + "/public"));
  app.use(suspendNormalOperation);
}
