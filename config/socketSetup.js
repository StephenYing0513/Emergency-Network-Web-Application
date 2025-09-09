import setupMissingSoundHandler from "../utils/missingSoundHandler.js";
import setupSocketHandlers from "../utils/socketHandler.js";

export function setupSocket(io) {
  setupMissingSoundHandler(io);
  setupSocketHandlers(io);
}
