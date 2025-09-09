import { isOnlyStopWords } from "../utils/stopwords-util.js";

let latestSearchToken = 0;
let allSearchResults = [];
let currentPage = 1;
const resultsPerPage = 10;

function setupSocket(chatRoomId) {
  const socket = io();
  socket.emit("joinPrivateRoom", chatRoomId);
  console.log("Joined room:", chatRoomId);
  return socket;
}

function bindMessageInputEvents(inputEl, buttonEl, sendCallback) {
  inputEl.addEventListener("keypress", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      sendCallback();
    }
  });

  buttonEl.addEventListener("click", sendCallback);
}

document.addEventListener("DOMContentLoaded", function () {
  const dataEl = document.getElementById("privateChatData");
  const messageInput = document.getElementById("messageInput");
  const messagesContainer = document.getElementById("messagesContainer");
  const messagesEl = document.getElementById("private-chat-messages");
  const postMessageBtn = document.getElementById("postMessageBtn");

  // Extract data from data attributes
  const chatRoomId = dataEl.dataset.chatRoomId;
  const currentUser = dataEl.dataset.currentUser;
  const targetUser = dataEl.dataset.targetUser;

  // Socket setup
  const socket = setupSocket(chatRoomId);

  // On "Enter" key, send message
  bindMessageInputEvents(messageInput, postMessageBtn, () => {
    writeNewMessage();
  });

  // // On "Post" button click, send message
  // postMessageBtn.addEventListener("click", function () {
  //   writeNewMessage();
  // });

  async function writeNewMessage() {
    const text = messageInput.value.trim();
    if (!text) return;

    try {
      await axios.post(`/private-chat/${targetUser}`, { message: text });
      messageInput.value = "";
    } catch (err) {
      console.error("Error sending message:", err);
    }
  }
  socket.on("privateMessage", handleIncomingPrivateMessage);
  function handleIncomingPrivateMessage(msg) {
    displayMessage(msg);
    scrollToBottom();

    if (msg.sender !== currentUser) {
      markMessageAsRead(msg._id);
    }
  }

  function markMessageAsRead(messageId) {
    axios
      .patch("/private-chat/mark-read", {
        messageIds: [messageId],
      })
      .then(() => console.log("Marked message as read:", messageId))
      .catch((err) => console.error("Error marking as read:", err));
  }

  function displayMessage(msg) {
    const noMessagesText = document.getElementById("no-messages-text");
    if (noMessagesText) noMessagesText.remove();

    const isCurrentUser = msg.sender === currentUser;
    const statusTextColor =
      {
        ok: "text-green-500",
        help: "text-yellow-500",
        emergency: "text-red-500",
      }[msg.status] || "text-gray-500";

    const msgDiv = document.createElement("div");
    msgDiv.className = `flex flex-col ${
      isCurrentUser ? "items-end" : "items-start"
    } mb-4`;

    msgDiv.innerHTML = `
      <div class="flex items-center mb-1 ${
        isCurrentUser ? "justify-end" : "justify-start"
      } w-full">
        <span class="font-bold text-sm">${
          isCurrentUser ? "Me" : msg.sender
        }</span>
        <span class="${statusTextColor} text-xs font-medium ml-2">${
      msg.status
    }</span>
      </div>
      <div class="max-w-xs sm:max-w-md px-3 sm:px-4 py-2 rounded-lg ${
        isCurrentUser ? "bg-indigo-500 text-white" : "bg-gray-200 text-gray-800"
      }">
        <p class="break-words">${msg.message}</p>
      </div>
      <div class="text-xs mt-1 text-gray-500">${
        msg.formattedDate || new Date(msg.date).toLocaleTimeString()
      }</div>
    `;

    messagesEl.appendChild(msgDiv);
  }

  function scrollToBottom() {
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
  }

  function scrollToTop() {
    messagesContainer.scrollTop = 0;
  }

  // Immediately scroll to bottom on page load
  scrollToBottom();

  const searchInput = document.querySelector("#privateSearchInput");

  searchInput?.addEventListener("input", handleSearchInput, 300);

  async function handleSearchInput(e) {
    const query = e.target.value.trim();
    if (query === "") return restorePrivateChat();

    const searchToken = ++latestSearchToken;

    if (!query || isOnlyStopWords(query)) {
      displayStopResults();
      removeShowMoreButton();
      return;
    }

    try {
      const res = await axios.get(`/info/private-chat/${targetUser}`, {
        params: { keywords: query },
      });

      if (searchToken !== latestSearchToken) return;

      if (res.data.statusHistory) {
        displayStatusHistory(res.data.statusHistory.slice(0, 9));
        removeShowMoreButton();
      } else if (res.data.messages) {
        allSearchResults = res.data.messages || [];
        currentPage = 1;
        messagesEl.innerHTML = "";

        if (allSearchResults.length === 0) {
          displayNoResults();
          removeShowMoreButton();
        } else {
          displaySearchResults();
          scrollToTop();
        }
      } else {
        displayNoResults();
        removeShowMoreButton();
      }
    } catch (err) {
      console.error("Private chat search error:", err);
    }
  }

  function removeShowMoreButton() {
    const showMoreButton = document.getElementById("showMoreButton");
    if (showMoreButton) showMoreButton.remove();
  }

  function displaySearchResults() {
    const startIndex = (currentPage - 1) * resultsPerPage;
    const endIndex = currentPage * resultsPerPage;
    const resultsToDisplay = allSearchResults.slice(startIndex, endIndex);

    if (currentPage === 1) messagesEl.innerHTML = "";
    resultsToDisplay.forEach(displayMessage);
    removeShowMoreButton();

    if (endIndex < allSearchResults.length) {
      const showMoreDiv = document.createElement("div");
      showMoreDiv.id = "showMoreButton";
      showMoreDiv.className = "w-full mt-4 flex items-center cursor-pointer";
      showMoreDiv.innerHTML = `
        <hr class="flex-grow border-t border-indigo-600" />
        <div class="mx-3 flex items-center">
          <span class="text-indigo-600 hover:text-indigo-800">Show more </span>
          <span class="text-indigo-600 hover:text-indigo-800 ml-1" style="line-height: 1;">
            <svg width="18" height="20" viewBox="0 0 12 12" xmlns="http://www.w3.org/2000/svg">
              <path d="M2 4 L6 8 L10 4" stroke="currentColor" stroke-width="1" fill="none" />
            </svg>
          </span>
        </div>
        <hr class="flex-grow border-t border-indigo-600" />
      `;
      showMoreDiv.addEventListener("click", loadMoreResults);
      messagesEl.appendChild(showMoreDiv);
    }
  }

  function loadMoreResults() {
    currentPage++;
    displaySearchResults();
  }

  function displayStatusHistory(history) {
    if (history.length === 0) {
      const messagesEl = document.getElementById("private-chat-messages");
      messagesEl.innerHTML =
        "<p class='text-center text-gray-500'>No status change history.</p>";
      return;
    }
    const messagesEl = document.getElementById("private-chat-messages");
    messagesEl.innerHTML = "";
    history.forEach((item) => {
      const statusDiv = document.createElement("div");
      statusDiv.className = "text-center text-sm text-gray-600 my-4";
      statusDiv.innerText = `Status: ${item.status} (Updated at: ${new Date(
        item.time
      ).toLocaleString()})`;
      messagesEl.appendChild(statusDiv);
    });
  }

  function displayNoResults() {
    const messagesEl = document.getElementById("private-chat-messages");
    messagesEl.innerHTML =
      "<p class='text-center text-gray-500'>No messages found.</p>";
  }

  function displayStopResults() {
    const messagesEl = document.getElementById("private-chat-messages");
    messagesEl.innerHTML =
      "<p class='text-center text-gray-500'>No results – only stop words entered.</p>";
  }

  async function restorePrivateChat() {
    const dataEl = document.getElementById("privateChatData");
    const targetUser = dataEl.dataset.targetUser;
    const messagesEl = document.getElementById("private-chat-messages");

    try {
      const res = await axios.get(`/api/private-chat/${targetUser}`);

      messagesEl.innerHTML = "";

      if (!res.data.messages || res.data.messages.length === 0) {
        messagesEl.innerHTML =
          "<p id='no-messages-text' class='text-center text-gray-500'>No messages yet.</p>";
      } else {
        res.data.messages.forEach((msg) => displayMessage(msg));
      }
    } catch (err) {
      console.error("Failed to restore private chat:", err);
      messagesEl.innerHTML =
        "<p class='text-center text-red-500'>Failed to load messages.</p>";
    }
  }

  const searchToggleBtn = document.getElementById("searchToggle");
  if (searchToggleBtn) {
    searchToggleBtn.addEventListener("click", handleSearchToggle);
  }
  async function handleSearchToggle() {
    const searchBar = document.getElementById("searchBar");
    const wasOpen = !searchBar.classList.contains("hidden");

    toggleSearchBar(searchBar);

    if (!searchBar.classList.contains("hidden")) {
      focusSearchInput();
    }

    if (wasOpen) {
      await resetSearchStateAndRestore();
    }
  }

  function toggleSearchBar(searchBar) {
    searchBar.classList.toggle("hidden");
  }

  function focusSearchInput() {
    const input = document.querySelector("#searchBar input");
    input?.focus();
  }

  async function resetSearchStateAndRestore() {
    const input = document.getElementById("privateSearchInput");
    if (input) input.value = "";

    allSearchResults = [];
    currentPage = 1;

    await restorePrivateChat();
  }
});
