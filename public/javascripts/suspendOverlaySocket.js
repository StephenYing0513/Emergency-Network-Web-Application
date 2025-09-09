
console.log("suspendOverlaySocket.js loaded");

// 1) Get the current user from EJS
const currentUser = window.currentUsername || "anonymous";
console.log("Current user is", currentUser);

// 2) Create one socket connection
const socket = io();

// 3) Listen for systemSuspended
socket.on("systemSuspended", ({ reason, timeLeft, initiator }) => {
  console.log("systemSuspended => initiator:", initiator, "timeLeft:", timeLeft);

  // Skip overlay if I'm the one who started it
  if (initiator === currentUser) {
    console.log("Skipping overlay for initiator", initiator);
    return;
  }

  // Otherwise, show it
  const overlay = document.getElementById("systemBlockOverlay");
  if (!overlay) return;

  overlay.classList.remove("hidden");

  const reasonEl = document.getElementById("systemBlockReason");
  if (reasonEl && reason) {
    reasonEl.textContent = reason;
  }

  const timeEl = document.getElementById("systemBlockTime");
  if (timeEl && typeof timeLeft === "number") {
    timeEl.textContent = `Time left: ${timeLeft}s`;
  }
});

// 4) Listen for systemResumed
socket.on("systemResumed", () => {
  console.log("systemResumed => hiding overlay");
  const overlay = document.getElementById("systemBlockOverlay");
  if (overlay) {
    overlay.classList.add("hidden");
  }
});