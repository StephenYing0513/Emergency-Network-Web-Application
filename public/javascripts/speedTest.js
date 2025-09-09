let postCount = 0;
let postSentCount = 0; // total # of POST attempts
let getCount = 0;
let testStartTime = null;
let testEndTime = null;
let intervalId = null;
let totalTestDuration = 0;
let requestInterval = 0;
let isTestActive = false;

function updateProgressRing(percent) {
  const ring = document.getElementById("progressRing");
  if (ring) {
    ring.style.setProperty("--progress", percent);
  }
  const ringValue = document.getElementById("progressRingValue");
  if (ringValue) {
    ringValue.textContent = `${Math.floor(percent)}%`;
  }
}

async function startSpeedTest() {
  if (isTestActive) {
    alert("A test is already running. Please stop it before starting another.");
    return;
  }

  isTestActive = true;

  // Read inputs
  const durationInput = document.getElementById("testDuration");
  const intervalInput = document.getElementById("requestInterval");
  totalTestDuration = parseInt(durationInput.value, 10);
  requestInterval = parseInt(intervalInput.value, 10);

  if (isNaN(totalTestDuration) || totalTestDuration <= 0 ||
      isNaN(requestInterval) || requestInterval <= 0) {
    alert("Please enter valid positive numbers for duration and interval.");
    isTestActive = false;
    return;
  }

  // Update UI
  document.getElementById("testStatusMsg").textContent = "Starting test...";
  document.getElementById("spinnerOverlay").classList.remove("hidden");
  updateProgressRing(0);

  // Reset counters
  postCount = 0;
  postSentCount = 0;
  getCount = 0;
  document.getElementById("postCount").textContent = 0;
  document.getElementById("getCount").textContent = 0;
  document.getElementById("postThroughput").textContent = 0;
  document.getElementById("getThroughput").textContent = 0;

  // Tell the server we're starting
  try {
    await axios.post("/speed-test/start", { duration: totalTestDuration });
  } catch (err) {
    console.error("Failed to start speed test on server:", err);
    isTestActive = false;
    document.getElementById("spinnerOverlay").classList.add("hidden");
    
    // Check for permission errors
    if (err.response && err.response.status === 403) {
      document.getElementById("testStatusMsg").textContent = "Permission denied: Administrator access required";
    } else {
    document.getElementById("testStatusMsg").textContent = "Failed to start test";
    }
    return;
  }

  testStartTime = Date.now();
  document.getElementById("testStatusMsg").textContent = "Running... (POST phase)";
  const halfDuration = Math.floor(totalTestDuration / 2);

  // Repeatedly post or get at the specified interval
  intervalId = setInterval(async () => {
    // If the test is no longer active, skip immediately
    if (!isTestActive) return;

    // 1) If we've already attempted 1000, forcibly end the test
    if (postSentCount >= 1000) {
      console.log("Reached 1000 POST attempts. Stopping test immediately.");
      document.getElementById("testStatusMsg").textContent =
        "POST limit reached (1000). Stopping...";
      endSpeedTest("Reached POST limit");
      return; // exit the interval callback, no further updates
    }

    const elapsedSeconds = (Date.now() - testStartTime) / 1000;

    // 2) If we pass the total test duration, end normally
    if (elapsedSeconds > totalTestDuration) {
      endSpeedTest();
      return;
    }

    // 3) Update the ring
    const progress = Math.min((elapsedSeconds / totalTestDuration) * 100, 100);
    updateProgressRing(progress);

    // 4) Decide if we are in POST or GET phase
    if (elapsedSeconds <= halfDuration) {
      // POST phase
      document.getElementById("testStatusMsg").textContent = "Running... (POST phase)";

      try {
        postSentCount++; // increment attempts
        const testPayload = "X".repeat(20);
        await axios.post("/speed-test/postMessage", { message: testPayload });

        // If still active, increment completed POST count
        if (isTestActive) {
          postCount++;
          document.getElementById("postCount").textContent = postCount;
        }
      } catch (err) {
        console.error("POST error:", err.response?.data || err.message);

        // If server says "No active speed test", it means the server ended it
        const serverMsg = err.response?.data?.message;
        if (serverMsg === "No active speed test. Please start a new test first.") {
          console.log("Server ended the test. Stopping UI now.");
          endSpeedTest("Server ended test");
          return; 
        }
      }

    } else {
      // GET phase
      document.getElementById("testStatusMsg").textContent = "Running... (GET phase)";
      try {
        const response = await axios.get("/speed-test/getMessages");
        if (response.data && response.data.success && isTestActive) {
          getCount++;
          document.getElementById("getCount").textContent = getCount;
        }
      } catch (err) {
        console.error("GET error:", err.response?.data || err.message);
        const serverMsg = err.response?.data?.message;
        if (serverMsg === "No active speed test. Please start a new test first." && isTestActive) {
          endSpeedTest("Server ended test");
          return; 
        }
      }
    }
  }, requestInterval);

  console.log("Speed test started w/ totalDuration:", totalTestDuration, " interval:", requestInterval);
}

function endSpeedTest(reason = null) {
  if (!isTestActive) return;

  isTestActive = false;

  // Stop the interval so the ring & time won't keep updating
  if (intervalId) {
    clearInterval(intervalId);
    intervalId = null;
  }

  testEndTime = Date.now();
  const actualTestDuration = (testEndTime - testStartTime) / 1000;
  const halfDuration = Math.floor(totalTestDuration / 2);

  // Throughput calculation
  const postTime = Math.min(actualTestDuration, halfDuration);
  const getTime = Math.min(actualTestDuration - postTime, halfDuration);

  const postThroughputVal = postTime > 0 ? (postCount / postTime).toFixed(2) : 0;
  const getThroughputVal = getTime > 0 ? (getCount / getTime).toFixed(2) : 0;

  document.getElementById("postThroughput").textContent = postThroughputVal;
  document.getElementById("getThroughput").textContent = getThroughputVal;

  // Hide spinner
  document.getElementById("spinnerOverlay").classList.add("hidden");

  // Show final message
  if (reason === "Reached POST limit") {
    document.getElementById("testStatusMsg").textContent =
      `Test forcibly stopped after reaching 1000 POST attempts at ${actualTestDuration.toFixed(2)}s.`;
    updateProgressRing(100);
  } else if (reason === "Stopped by user") {
    document.getElementById("testStatusMsg").textContent =
      `Test stopped by user at ${actualTestDuration.toFixed(2)}s.`;
    updateProgressRing(100);
  } else if (reason === "Server ended test") {
    document.getElementById("testStatusMsg").textContent =
      "Server indicates the test is no longer active. Stopping UI.";
    updateProgressRing(100);
  } else {
    // Normal completion
    updateProgressRing(100);
    document.getElementById("testStatusMsg").textContent =
      `Test completed in ${actualTestDuration.toFixed(2)}s`;
  }

  // If we ended locally (due to limit or user stop or normal complete), call server to finalize
  // If reason is "Server ended test", that means server already ended it, so skip.
  if (reason !== "Server ended test") {
    stopOnServer();
  }
}

async function stopOnServer() {
  try {
    await axios.post("/speed-test/stop");
    console.log("Server test mode stopped. Data cleared.");
  } catch (err) {
    console.error("Error stopping test on server:", err.message);
    // Check for permission errors
    if (err.response && err.response.status === 403) {
      document.getElementById("testStatusMsg").textContent = "Permission denied: Administrator access required";
    }
  }
}

async function stopSpeedTest() {
  if (!isTestActive) {
    document.getElementById("testStatusMsg").textContent = "No test is running.";
    return;
  }
  // If user clicks "Stop Test"
  endSpeedTest("Stopped by user");
}

document.addEventListener("DOMContentLoaded", () => {
  const startBtn = document.getElementById("startTestBtn");
  const stopBtn = document.getElementById("stopTestBtn");

  // Check if user has administrator privileges
  if (!window.isAdministrator) {
    // Disable buttons and show a message
    if (startBtn) {
      startBtn.disabled = true;
      startBtn.classList.add('opacity-50', 'cursor-not-allowed');
    }
    if (stopBtn) {
      stopBtn.disabled = true;
      stopBtn.classList.add('opacity-50', 'cursor-not-allowed');
    }
    
    document.getElementById("testStatusMsg").textContent = 
      "Administrator access required to run speed tests";
    return;
  }

  if (startBtn) {
    startBtn.addEventListener("click", startSpeedTest);
  }
  if (stopBtn) {
    stopBtn.addEventListener("click", stopSpeedTest);
  }
});