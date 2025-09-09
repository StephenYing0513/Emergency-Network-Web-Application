import registerRoutes from "./registerRoute.js";
import loginLogoutRoutes from "./loginLogoutRoute.js";
import chatPubliclyRoutes from "./chatPubliclyRoute.js";
import chatPrivateRoutes from "./chatPrivatelyRoute.js";
import shareStatusRoutes from "./shareStatusRoute.js";
import searchInfoRoutes from "./searchInfoRoute.js";
import postAnnouncementRoutes from "./postAnnouncementRoute.js";
import settingsRoutes from "./settingsRoute.js";
import speedTestRoute from "./speedTestRoute.js";
import manageSafeSpotRoutes from "./manageSafeSpotRoute.js";
import findSafeSpotRoutes from "./findSafeSpotRoute.js";
import directoryPartialRoutes from './directoryPartialRoute.js';
import postMissingRoute from "./postMissingRoute.js";
import reportFoundRoute from "./reportFoundRoute.js";
import emergencyReportRoutes from './emergencyReportRoute.js';
import createGroupRoutes from "./CreateGroupRoute.js";
import groupRoutes from "./GroupRoute.js";
import customRoutes from "./customRoutes.js";
import adminRoute from "./adminRoute.js"

export default function registerAllRoutes(app) {
  app.use("/", registerRoutes);
  app.use("/", loginLogoutRoutes);
  app.use("/", chatPubliclyRoutes);
  app.use("/", chatPrivateRoutes);
  app.use("/", shareStatusRoutes);
  app.use("/", searchInfoRoutes);
  app.use("/", postAnnouncementRoutes);
  app.use("/", settingsRoutes);
  app.use("/", speedTestRoute);
  app.use("/", postMissingRoute);
  app.use("/", reportFoundRoute);
  app.use("/", emergencyReportRoutes);
  app.use("/directory", directoryPartialRoutes);
  app.use("/", createGroupRoutes);
  app.use("/", groupRoutes);
  app.use("/", manageSafeSpotRoutes);
  app.use("/", findSafeSpotRoutes);
  app.use("/", customRoutes);
  app.use("/", adminRoute);
}
