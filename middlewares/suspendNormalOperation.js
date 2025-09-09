import { getTestRunning } from "../controllers/speedTestState.js";

export default function suspendNormalOperation(req, res, next) {
  if (getTestRunning()) {
    if (!req.path.startsWith("/speed-test")) {
      return res.status(200).json({
        suspended: true,
        message: "System is under performance test. Please wait.",
      });
    }
  }
  next();
}