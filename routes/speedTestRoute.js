// routes/speedTestRoute.js
import express from "express";
import verifyJWT from "../middlewares/verifyJWT.js";
import {
  getSpeedTestPage,
  startSpeedTest,
  postTestMessage,
  getTestMessages,
  stopSpeedTest,
} from "../controllers/SpeedTestController.js";

const router = express.Router();

/**
 * GET /speed-test
 * Render the page for administering the performance test.
 */
router.get("/speed-test", verifyJWT, getSpeedTestPage);

/**
 * POST /speed-test/start
 * Start a new performance test (clears old data, sets isTestRunning).
 */
router.post("/speed-test/start", verifyJWT, startSpeedTest);

/**
 * POST /speed-test/postMessage
 * Insert a test message (20 chars) into the test DB
 */
router.post("/speed-test/postMessage", verifyJWT, postTestMessage);

/**
 * GET /speed-test/getMessages
 * Retrieve all test messages (for GET throughput).
 */
router.get("/speed-test/getMessages", verifyJWT, getTestMessages);

/**
 * POST /speed-test/stop
 * Stop the test early.
 */
router.post("/speed-test/stop", verifyJWT, stopSpeedTest);

export default router;