document.addEventListener("DOMContentLoaded", () => {
  initializeSocket();
  initializeSearch();
  initializeSearchToggle();
});

// --- SOCKET.IO HANDLING ---
function initializeSocket() {
  const socket = io();

  socket.on("connect", () => console.log("Connected to real-time updates"));
  socket.on("connect_error", (error) => console.error("Socket error:", error));
  socket.on("test", (data) => console.log("Test from server:", data));

  socket.on("online-change", async (data) => {
    console.log(`Status update: ${data.username} is ${data.isOnline}`);
    try {
      await updateUserList();
    } catch (error) {
      console.error("Fallback to direct status update:", error);
      updateUserStatusDirectly(data.username, data.isOnline);
    }
  });

  socket.on("statusUpdated", updateStatusIconAndTime);
  socket.on("unread-update", handleUnreadUpdate);
}

function updateUserStatusDirectly(username, status) {
  const statusEl = document.querySelector(`[data-status="${username}"]`);
  if (statusEl) {
    statusEl.textContent = status;
    statusEl.classList.add(status === "online" ? "text-indigo-500" : "text-gray-500");
  }
}

function updateStatusIconAndTime({ username, status, time }) {
  const iconMap = { ok: "✅", help: "🆘", emergency: "🚨", default: "❓" };
  const iconEl = document.getElementById(`status-icon-${username}`);
  const timeEl = document.getElementById(`status-time-${username}`);

  if (iconEl) iconEl.innerHTML = iconMap[status] || iconMap.default;
  if (timeEl) timeEl.textContent = `Last Updated: ${time}`;
}

async function handleUnreadUpdate(data) {
  if (data.to !== window.currentUsername) return;

  try {
    const res = await fetch(`/directory/partial/user/${data.from}`);
    if (!res.ok) throw new Error("Partial fetch failed");

    const html = await res.text();
    const userElem = document.querySelector(`[data-username='${data.from}']`);
    const container = userElem?.closest("[data-user-container]");

    if (container) container.outerHTML = html;
    else console.warn(`Row not found for ${data.from}`);
  } catch (error) {
    console.error("Unread partial update error:", error);
  }
}

// --- SEARCH HANDLING ---
function initializeSearch() {
  const inputs = document.querySelectorAll("[data-search-context]");
  inputs.forEach(input => {
    const checkbox = document.getElementById("searchByStatusCheckbox");

    input.addEventListener("input", async (e) => {
      const query = e.target.value.trim();
      const context = checkbox?.checked ? "citizen_status" : "citizen_username";
      const container = document.querySelector("[data-user-list]") || document.getElementById("userList");

      if (!query) {
        await reloadUserListFromDirectory();
        return;
      }

      try {
        const paramKey = context === "citizen_status" ? "status" : "username";
        const params = new URLSearchParams({ [paramKey]: query });
        const res = await axios.get(`/info/${context}?${params}`);

        updateUI(container, res.data.users || [], context);
      } catch (err) {
        console.error("Search failed:", err);
        container.innerHTML = `<p class="text-center text-red-500">Error loading results.</p>`;
      }
    }, 300);
  });
}

// --- SEARCH BAR TOGGLE ---
function initializeSearchToggle() {
  const toggleBtn = document.getElementById("searchToggle");
  if (!toggleBtn) return;

  toggleBtn.addEventListener("click", async () => {
    const searchBar = document.getElementById("searchBar");
    const userList = document.getElementById("userList");
    const wasOpen = !searchBar.classList.contains("hidden");

    searchBar.classList.toggle("hidden");
    searchBar.classList.contains("hidden")
      ? userList.classList.replace("pt-40", "pt-16")
      : (searchBar.querySelector("input")?.focus(), userList.classList.replace("pt-16", "pt-40"));

    if (wasOpen) {
      const input = document.getElementById("searchInputDirectory") || document.getElementById("searchByStatusCheckbox");
      if (input) input.value = "";
      await reloadUserListFromDirectory();
    }
  });
}

// --- UI HELPERS ---
async function updateUserList() {
  const response = await fetch("/directory");
  const html = await response.text();

  const tempDiv = document.createElement("div");
  tempDiv.innerHTML = html;

  const newList = tempDiv.querySelector("[data-user-list]");
  if (newList) {
    const currentList = document.querySelector("[data-user-list]");
    currentList.innerHTML = newList.innerHTML;
  }
}

async function reloadUserListFromDirectory() {
  try {
    await updateUserList();
  } catch (err) {
    console.error("Reload failed:", err);
    const container = document.querySelector("[data-user-list]");
    if (container) container.innerHTML = `<p class="text-center text-red-500">Failed to reload user list.</p>`;
  }
}

function updateUI(container, results, context) {
  container.innerHTML = "";

  if (results.length === 0) {
    container.innerHTML = `<p class="text-center text-gray-500">No users found.</p>`;
    return;
  }

  results.forEach(user => {
    if (!user.username) return;

    const isCurrent = user.username === window.currentUsername;
    const icon = user.status === "ok" ? "✅" : user.status === "help" ? "⚠️" : user.status === "emergency" ? "🚨" : "❓";
    const onlineClass = user.isOnline ? "text-indigo-500" : "text-gray-500";
    const onlineText = user.isOnline ? "online" : "offline";
    const unreadBadge = user.unreadCount > 0
      ? `<span class="absolute -top-2 -right-3 bg-red-600 text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center" title="Unread messages">${user.unreadCount}</span>`
      : "";

    const cardOpen = isCurrent
      ? `<div class="flex justify-between items-center bg-white p-6 rounded-lg shadow-md" data-user-container>`
      : `<a href="/private-chat/${user.username}" class="flex justify-between items-center bg-white p-6 rounded-lg shadow-md hover:bg-indigo-50 transition-all cursor-pointer border border-gray-100" data-user-container>`;

    const cardClose = isCurrent ? `</div>` : `</a>`;

    const html = `
      ${cardOpen}
        <div class="relative">
          <div class="relative flex">
            <p class="text-lg font-semibold text-gray-700" data-username="${user.username}">
              ${user.username}
            </p>
            <span id="status-icon-${user.username}" class="text-xl ml-2">${icon}</span>
            ${unreadBadge}
          </div>
        </div>
        <span data-status="${user.username}" class="${onlineClass} text-sm font-medium">
          ${onlineText}
        </span>
      ${cardClose}
    `;

    container.insertAdjacentHTML("beforeend", html);
  });
}
