// controllers/SpeedTestController.js
import speedTestData from "../models/SpeedTestData.js";
import { io } from "../app.js";
import { setTestRunning, getTestRunning } from "./speedTestState.js";
import UserDAO from "../models/UserDAO.js";
import { getUsernameFromCookie, getPrivilegeFromCookie } from "../middlewares/authHelper.js";

// let isTestRunning = false;
let testStartTime = null;
let testDurationInSeconds = 0;
let broadcastInterval = null;
let currentInitiator = null;

// Helper function to check if user is admin
function isUserAdmin(req) {
  try {
    const privilege = getPrivilegeFromCookie(req);
    return privilege === 'Administrator';
  } catch (error) {
    console.error("Error checking user privileges:", error);
    return false;
  }
}

export const getSpeedTestPage = async (req, res) => {
  try {
    const username = req.currentUsername;
    
    // Check if the user is an admin
    const isAdmin =  isUserAdmin(req);
    if (!isAdmin) {
      return res.redirect('/settings');
    }
    
    return res.render("speedTest", { currentUsername: username });
  } catch (error) {
    console.error("Error rendering speed test page:", error);
    return res.redirect('/settings');
  }
};

export const startSpeedTest = async (req, res) => {
  try {
    if (!await isUserAuthorized(req, res)) return;

    if (getTestRunning()) {
      return res.status(400).json({ success: false, message: "Already running." });
    }

    const username = req.currentUsername;
    const duration = parseTestDuration(req.body.duration, res);
    if (!duration) return;

    await startTestSequence(username, duration);

    return res.json({ success: true, message: "Speed test started." });
  } catch (error) {
    console.error("Error starting speed test:", error);
    return res.status(500).json({ success: false, message: "Failed to start speed test." });
  }
};
async function isUserAuthorized(req, res) {
  const authorized = await isAuthorizedForSpeedTest(req);
  if (!authorized) {
    res.status(403).json({
      success: false,
      message: "Only Administrators can start the speed test."
    });
  }
  return authorized;
}

function parseTestDuration(input, res) {
  try {
    return validateAndParseDuration(input);
  } catch (err) {
    res.status(400).json({
      success: false,
      message: "Invalid duration"
    });
    return null;
  }
}

async function startTestSequence(username, duration) {
  await initializeSpeedTest(username, duration);
  setupBroadcastInterval();
}


// Check if the user is authorized to run speed tests
async function isAuthorizedForSpeedTest(req) {
  return isUserAdmin(req);
}

// Validate and parse test duration
function validateAndParseDuration(rawDurationInput) {
  let duration = parseInt(rawDurationInput, 10);
  if (!Number.isFinite(duration) || duration <= 0) {
    duration = 30; // Default duration
  }
  return duration;
}

// Initialize the speed test
async function initializeSpeedTest(initiatorUsername, duration) {
  setTestRunning(true);
  
  // Set global test state
  currentInitiator = initiatorUsername || "unknownUser";
  testStartTime = Date.now();
  testDurationInSeconds = duration;
  
  // Clear previous test data
  await speedTestData.clearAllTestMessages();
  
  // Initial broadcast
  broadcastSuspendedState(duration);
}

// Set up the broadcast interval
function setupBroadcastInterval() {
  // Clear any existing interval first
  if (broadcastInterval) {
    clearInterval(broadcastInterval);
  }
  
  // Broadcast time left every second
  broadcastInterval = setInterval(() => {
    const now = Date.now();
    const elapsed = (now - testStartTime) / 1000;
    const timeLeft = Math.floor(testDurationInSeconds - elapsed);

    if (timeLeft <= 0) {
      endCurrentTest("Time's up");
    } else {
      broadcastSuspendedState(timeLeft);
    }
  }, 1000);
}

// Broadcast the suspended state to all clients
function broadcastSuspendedState(timeLeft) {
  io.emit("systemSuspended", {
    reason: "Performance test in progress. Please wait.",
    timeLeft,
    initiator: currentInitiator,
  });
}

function endCurrentTest(reason) {
  setTestRunning(false);
  console.log("Ending speed test:", reason);
  // isTestRunning = false;
  currentInitiator = null;
  if (broadcastInterval) {
    clearInterval(broadcastInterval);
    broadcastInterval = null;
  }
  io.emit("systemResumed");

  // speedTestData.clearAllTestMessages().catch((err) => {
  //   console.error("Error clearing test data on stop:", err);
  // });
  // Wait a short grace period (e.g. 3 seconds)
  setTimeout(() => {
    // 3) Clear all test data after concurrency window
    speedTestData.clearAllTestMessages()
      .then(() => {
        console.log("All speed test messages cleared after concurrency window!");
      })
      .catch((err) => {
        console.error("Error clearing test data on stop:", err);
      });
  }, 3000);
}

// export const postTestMessage = async (req, res) => {
//   try {
//     if (!getTestRunning()){ return res.status(400).json({success: false,message: "No active speed test. Please start a new test first.",}); }

//     const count = await speedTestData.countMessages();
//     if (count >= 1000) {
//       endCurrentTest("POST request limit exceeded");
//       return res.status(400).json({ success: false, message: "POST request limit exceeded (1000). Test aborted.",});
//     }
//     const { message } = req.body;
//     if (!message || message.length !== 20) { return res.status(400).json({success: false,message: "POST test message must be exactly 20 characters.",});
//     }
//     await speedTestData.createTestMessage(message);
//     return res.status(201).json({ success: true, message: "Test message posted successfully." });
//   } catch (error) {
//     console.error("Error posting test message:", error);
//     return res.status(500).json({ success: false, message: "Server error." });
//   }
// };
export const postTestMessage = async (req, res) => {
  try {
    if (!isTestRunning(res)) return;

    if (await isPostLimitReached(res)) return;

    const { message } = req.body;
    if (!isValidTestMessage(message, res)) return;

    await speedTestData.createTestMessage(message);

    return res.status(201).json({
      success: true,
      message: "Test message posted successfully."
    });
  } catch (error) {
    console.error("Error posting test message:", error);
    return res.status(500).json({ success: false, message: "Server error." });
  }
};
function isTestRunning(res) {
  if (!getTestRunning()) {
    res.status(400).json({
      success: false,
      message: "No active speed test. Please start a new test first."
    });
    return false;
  }
  return true;
}

async function isPostLimitReached(res) {
  const count = await speedTestData.countMessages();
  if (count >= 1000) {
    endCurrentTest("POST request limit exceeded");
    res.status(400).json({
      success: false,
      message: "POST request limit exceeded (1000). Test aborted."
    });
    return true;
  }
  return false;
}

function isValidTestMessage(message, res) {
  if (!message || message.length !== 20) {
    res.status(400).json({
      success: false,
      message: "POST test message must be exactly 20 characters."
    });
    return false;
  }
  return true;
}

export const getTestMessages = async (req, res) => {
  try {
    if (!getTestRunning()) {
      return res.status(400).json({
        success: false,
        message: "No active speed test. Please start a new test first.",
      });
    }

    const messages = await speedTestData.getAllTestMessages();
    return res.status(200).json({ success: true, data: messages });
  } catch (error) {
    console.error("Error retrieving test messages:", error);
    return res.status(500).json({ success: false, message: "Server error." });
  }
};

export const stopSpeedTest = async (req, res) => {
  try {
    const username = req.currentUsername;
    
    // Check if the user is an admin
    const isAdmin = isUserAdmin(req);
    if (!isAdmin) {
      return res.status(403).json({ 
        success: false, 
        message: "Only Administrators can stop the speed test." 
      });
    }
    
    if (!getTestRunning()) {
      return res.json({ success: true, message: "No active test to stop." });
    }
    endCurrentTest("Stopped by user");
    return res.json({ success: true, message: "Speed test stopped. Test data cleared." });
  } catch (error) {
    console.error("Error stopping speed test:", error);
    return res.status(500).json({ success: false, message: "Server error." });
  }
};

// export const isSpeedTestRunning = () => isTestRunning;