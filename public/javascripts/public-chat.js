import { isOnlyStopWords } from "../utils/stopwords-util.js";
let latestSearchToken = 0;

// Using socket defined in suspendOverlaySocket.js
socket.on("newMessage", (msg) => {
  console.log("received new message:", msg);
  displayMessage(msg);
  scrollToBottom();
});

function displayMessage(msg) {
  const container = document.getElementById("messagesContainer");
  const msgDiv = document.createElement("div");
  const currentUser = window.currentUsername;
  const messageAuthor = msg.author || msg.username;
  const messageContent = msg.data || msg.message;
  const userStatus = msg.status;
  const isCurrentUser = messageAuthor === currentUser;
  const dateStr = msg.formattedDate || new Date(msg.date).toLocaleTimeString();

  msgDiv.className = `flex flex-col ${isCurrentUser ? 'items-end' : 'items-start'} mb-4`;

  const statusTextColor = {
    ok: "text-green-500",
    help: "text-yellow-500",
    emergency: "text-red-500",
    undefined: isCurrentUser ? "text-white-200" : "text-gray-500",
  }[userStatus] || "text-gray-500";

  msgDiv.innerHTML = `
    <div class="flex items-center mb-1 ${isCurrentUser ? 'justify-end' : 'justify-start'} w-full">
      <span class="font-bold text-sm">${isCurrentUser ? 'Me' : messageAuthor}</span>
      <span class="${statusTextColor} text-xs font-medium ml-2">${userStatus}</span>
    </div>
    <div class="max-w-xs sm:max-w-md px-3 sm:px-4 py-2 rounded-lg ${
      isCurrentUser ? 'bg-indigo-500 text-white' : 'bg-gray-200 text-gray-800'
    }">
      <p class="break-words">${messageContent}</p>
    </div>
    <div class="text-xs mt-1 text-gray-500">${dateStr}</div>
  `;

  container.appendChild(msgDiv);
}

function scrollToBottom() {
  const container = document.getElementById("messagesContainer");
  if (container) container.scrollTop = container.scrollHeight;
}

async function fetchMessages() {
  try {
    const response = await axios.get('/api/public-chat', { withCredentials: true });
    const messages = response.data.messages;
    const container = document.getElementById("messagesContainer");
    container.innerHTML = '';

    if (!messages || messages.length === 0) {
      container.innerHTML = '<p class="text-center text-gray-500">No messages yet.</p>';
    } else {
      messages.forEach(msg => {
        displayMessage({
          username: msg.author || msg.username,
          message: msg.data || msg.message,
          date: msg.date,
          formattedDate: msg.formattedDate || new Date(msg.date).toLocaleTimeString(),
          status: msg.status,
        });
      });
    }
    scrollToBottom();
  } catch (error) {
    console.error("Error fetching messages:", error);
  }
}

document.getElementById("messageInput").addEventListener("keypress", (event) => {
  if (event.key === "Enter") writeNewMessage();
});

document.getElementById("sendMessageBtn").addEventListener("click", writeNewMessage);



async function writeNewMessage() {
  const messageInput = document.getElementById("messageInput");
  if (!messageInput) return;

  const messageText = messageInput.value.trim();
  if (!messageText) return;

  try {
    await axios.post("/public-chat", { message: messageText }, { withCredentials: true });
    messageInput.value = "";
  } catch (error) {
    console.error("Error posting message:", error);
  }
}

function scrollToTop() {
  const container = document.getElementById("messagesContainer");
  if (container) container.scrollTop = 0;
}

let allSearchResults = [];
let currentPage = 1;
const resultsPerPage = 10;

fetchMessages();

const searchInput = document.getElementById("publicSearchInput");

searchInput.addEventListener("input", debounce(handleSearchInput, 300));

function debounce(fn, delay) {
  let timeout;
  return function (...args) {
    clearTimeout(timeout);
    timeout = setTimeout(() => fn.apply(this, args), delay);
  };
}

async function handleSearchInput(e) {
  const query = e.target.value.trim();
  if (query === "") {
    document.getElementById("publicSearchInput").value = "";
    allSearchResults = [];
    currentPage = 1;
    await fetchMessages();
    removeShowMoreButton();
    return;
  }

  const searchToken = ++latestSearchToken;

  if (!query || isOnlyStopWords(query)) {
    document.getElementById("messagesContainer").innerHTML = `<p class="text-center text-gray-500 mt-4">No results – only stop words entered.</p>`;
    removeShowMoreButton();
    return;
  }

  try {
    const response = await axios.get("/info/public_messages", { params: { keywords: query } });
    if (searchToken !== latestSearchToken) return;

    allSearchResults = response.data.messages || [];
    currentPage = 1;

    const container = document.getElementById("messagesContainer");
    container.innerHTML = "";

    if (allSearchResults.length === 0) {
      container.innerHTML = `<p class="text-center text-gray-500 mt-4">No messages found.</p>`;
      removeShowMoreButton();
    } else {
      displaySearchResults();
      scrollToTop();
    }
  } catch (err) {
    console.error("Search error:", err);
  }
}

function removeShowMoreButton() {
  const showMoreButton = document.getElementById("showMoreButton");
  if (showMoreButton) showMoreButton.remove();
}

function displaySearchResults() {
  const container = document.getElementById("messagesContainer");
  const startIndex = (currentPage - 1) * resultsPerPage;
  const endIndex = currentPage * resultsPerPage;
  const resultsToDisplay = allSearchResults.slice(startIndex, endIndex);

  if (currentPage === 1) container.innerHTML = "";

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
    container.appendChild(showMoreDiv);
  }
}

function loadMoreResults() {
  currentPage++;
  displaySearchResults();
}

document.getElementById('searchToggle').addEventListener('click', async function () {
  const searchBar = document.getElementById('searchBar');
  const wasOpen = !searchBar.classList.contains('hidden');

  searchBar.classList.toggle('hidden');

  if (!searchBar.classList.contains('hidden')) {
    searchBar.querySelector('input').focus();
  }

  if (wasOpen) {
    const input = document.getElementById("publicSearchInput");
    if (input) input.value = "";
    allSearchResults = [];
    currentPage = 1;
    await fetchMessages();
  }
});
