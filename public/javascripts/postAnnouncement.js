// ===== [1] DOM References =====
const domRefs = {
  announcementsList: document.querySelector("[data-announcement-list]"),
  createAnnouncementBtn: document.getElementById("createAnnouncement"),
  createAnnouncementModal: document.getElementById("createAnnouncementModal"),
  closeModalBtn: document.getElementById("closeModalBtn"),
  cancelBtn: document.getElementById("cancelBtn"),
  announcementForm: document.getElementById("announcementForm"),
  messageInput: document.getElementById("message"),
  feedbackMessage: document.getElementById("feedbackMessage"),
  searchInput: document.getElementById("announcementSearchInput"),
  searchToggle: document.getElementById("searchToggle"),
  searchBar: document.getElementById("searchBar"),
  autoPadding: document.getElementById("auto-padding")
};

// ===== [2] Utility Functions =====
import { isOnlyStopWords } from "../utils/stopwords-util.js";


function formatDate(isoString) {
  const date = new Date(isoString);
  const weekday = date.toLocaleDateString(undefined, { weekday: "long" });
  const hour = date.getHours().toString().padStart(2, "0");
  const minute = date.getMinutes().toString().padStart(2, "0");
  const time = `${hour}:${minute}`;
  const monthDay = date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  return `${weekday} ${time} ${monthDay}`;
};

function createAnnouncementElement(announcement) {
  const element = document.createElement("div");
  element.className = "flex justify-between items-center bg-white p-6 rounded-lg shadow-md border border-gray-100 hover:shadow-lg transition-all duration-200";
  element.dataset.announcementContainer = "";

  const date = announcement.formattedDate || formatDate(announcement.date) || "No date";

  element.innerHTML = `
    <div class="w-full">
      <div class="flex justify-between items-center w-full">
        <p class="text-lg font-semibold text-gray-700">${announcement.username}</p>
        <span class="text-xs text-gray-500">${date}</span>
      </div>
      <p class="text-sm font-semibold text-gray-500 mt-1">${announcement.message}</p>
    </div>`;

  return element;
}


// ===== [3] Modal Control =====
function setupModalControls() {
  if (window.userPrivilege !== 'Coordinator' && window.userPrivilege !== 'Administrator') {
    return;
  }
  const { createAnnouncementBtn, createAnnouncementModal, closeModalBtn, cancelBtn, messageInput, announcementForm, feedbackMessage } = domRefs;

  const closeModal = () => {
    createAnnouncementModal.classList.add("hidden");
    announcementForm.reset();
    feedbackMessage?.classList.add("hidden");
  };

  createAnnouncementBtn?.addEventListener("click", () => {
    createAnnouncementModal.classList.remove("hidden");
    messageInput?.focus();
  });
  closeModalBtn?.addEventListener("click", closeModal);
  cancelBtn?.addEventListener("click", closeModal);
  createAnnouncementModal?.addEventListener("click", (e) => {
    if (e.target === createAnnouncementModal) closeModal();
  });
}

// ===== [4] Form Submission =====
function setupFormHandler() {
  if (window.userPrivilege !== 'Coordinator' && window.userPrivilege !== 'Administrator') {
    return;
  }
  const { announcementForm, messageInput, feedbackMessage, createAnnouncementModal } = domRefs;

  if (!announcementForm) return;

  const showFeedback = (msg, isError = false) => {
    if (!feedbackMessage) return;
    feedbackMessage.textContent = msg;
    feedbackMessage.className = isError
      ? "mt-2 p-3 rounded-md bg-red-100 text-red-800"
      : "mt-2 p-3 rounded-md bg-green-100 text-green-800";
    feedbackMessage.classList.remove("hidden");
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    const message = messageInput.value.trim();
    if (!message) return showFeedback("Please enter an announcement message", true);

    try {
      await axios.post("/api/announcement", { message }, { withCredentials: true });
      showFeedback("Announcement posted successfully!");
      setTimeout(() => {
        createAnnouncementModal.classList.add("hidden");
        announcementForm.reset();
        feedbackMessage?.classList.add("hidden");
      }, 1500);
    } catch (err) {
      const msg = err.response?.data?.message || "Failed to post announcement.";
      showFeedback(msg, true);
    }
  };

  announcementForm.addEventListener("submit", handleFormSubmit);
}

// ===== [5] Socket Setup =====
function setupAnnouncementSocket(socket) {
  socket.on("new_announcement", (announcement) => {
    const noAnnouncementsText = document.getElementById("no-announcements-text");
    if (noAnnouncementsText) noAnnouncementsText.remove();

    const element = createAnnouncementElement(announcement);
    if (domRefs.announcementsList.firstChild) {
      domRefs.announcementsList.insertBefore(element, domRefs.announcementsList.firstChild);
    } else {
      domRefs.announcementsList.appendChild(element);
    }
  });
}

// ===== [6] Search + Pagination =====
let allSearchResults = [];
let currentPage = 1;
const resultsPerPage = 10;

function displaySearchResults() {
  const startIndex = (currentPage - 1) * resultsPerPage;
  const endIndex = currentPage * resultsPerPage;
  const resultsToDisplay = allSearchResults.slice(startIndex, endIndex);

  if (currentPage === 1) {
    domRefs.announcementsList.innerHTML = "";
  }

  resultsToDisplay.forEach((announcement) => {
    domRefs.announcementsList.appendChild(createAnnouncementElement(announcement));
  });

  const existingButton = document.getElementById("showMoreButton");
  if (existingButton) existingButton.remove();

  if (endIndex < allSearchResults.length) {
    const showMoreDiv = document.createElement("div");
    showMoreDiv.id = "showMoreButton";
    showMoreDiv.className = "w-full mt-4 flex items-center cursor-pointer";
    showMoreDiv.innerHTML = `
      <hr class="flex-grow border-t border-indigo-600" />
      <div class="mx-3 flex items-center">
        <span class="text-indigo-600 hover:text-indigo-800">Show more</span>
        <span class="text-indigo-600 hover:text-indigo-800 ml-1">
          <svg width="18" height="20" viewBox="0 0 12 12"><path d="M2 4 L6 8 L10 4" stroke="currentColor" stroke-width="1" fill="none" /></svg>
        </span>
      </div>
      <hr class="flex-grow border-t border-indigo-600" />`;
    showMoreDiv.addEventListener("click", () => {
      currentPage++;
      displaySearchResults();
    });
    domRefs.announcementsList.appendChild(showMoreDiv);
  }
}

function displayStopResults() {
  const noResults = document.createElement("p");
  noResults.className = "text-center py-8 text-gray-500";
  noResults.textContent = "No results – only stop words entered.";
  domRefs.announcementsList.appendChild(noResults);
}

function setupSearchHandler() {
  if (!domRefs.searchInput) return;

  const handleSearchInput = async () => {
    const keywords = domRefs.searchInput.value.trim();

    if (keywords === "") {
      allSearchResults = [];
      currentPage = 1;
      fetchAnnouncements();
      return;
    }

    if (!keywords || isOnlyStopWords(keywords)) {
      renderStopWordsFeedback();
      return;
    }

    try {
      const res = await axios.get("/info/public_announcements", { params: { keywords } });
      allSearchResults = res.data.announcements || [];
      currentPage = 1;
      if (allSearchResults.length === 0) {
        renderNoSearchResults();
      } else {
        displaySearchResults();
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    } catch (err) {
      console.error("Search failed:", err);
    }
  };

  const handleSearchToggle = () => {
    const wasOpen = !domRefs.searchBar.classList.contains("hidden");
    domRefs.searchBar.classList.toggle("hidden");
    domRefs.autoPadding?.classList.toggle("h-14");

    if (!domRefs.searchBar.classList.contains("hidden")) {
      domRefs.searchInput?.focus();
    }

    if (wasOpen) {
      domRefs.searchInput.value = "";
      allSearchResults = [];
      currentPage = 1;
      fetchAnnouncements();
    }
  };

  domRefs.searchInput.addEventListener("input", handleSearchInput);
  domRefs.searchToggle?.addEventListener("click", handleSearchToggle);
}

function renderStopWordsFeedback() {
  domRefs.announcementsList.innerHTML = "";
  const showMoreButton = document.getElementById("showMoreButton");
  if (showMoreButton) showMoreButton.remove();
  displayStopResults();
}

function renderNoSearchResults() {
  domRefs.announcementsList.innerHTML = "<p class='text-center py-8 text-gray-500'>No announcements found.</p>";
  const showMoreButton = document.getElementById("showMoreButton");
  if (showMoreButton) showMoreButton.remove();
}

async function fetchAnnouncements() {
  try {
    const res = await axios.get("/api/announcements", { withCredentials: true });
    const announcements = res.data.announcements || [];
    domRefs.announcementsList.innerHTML = "";
    if (announcements.length > 0) {
      announcements.forEach((a) => {
        domRefs.announcementsList.appendChild(createAnnouncementElement(a));
      });
    } else {
      domRefs.announcementsList.innerHTML = "<p id='no-announcements-text' class='text-center py-8 text-gray-500'>No announcements available</p>";
    }
  } catch (err) {
    console.error("Error fetching announcements:", err);
  }
}

// ===== [7] Init =====
document.addEventListener("DOMContentLoaded", () => {
  const socket = io();
  setupAnnouncementSocket(socket);
  setupModalControls();
  setupFormHandler();
  setupSearchHandler();
  fetchAnnouncements();
});
