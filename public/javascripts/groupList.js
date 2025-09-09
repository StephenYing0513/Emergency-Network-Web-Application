let pendingGroupId = null;
let pendingButton = null;

document.addEventListener("DOMContentLoaded", () => {
  initGroupList();
});

async function initGroupList() {
  try {
    const res = await fetch("/groups", {
      headers: {
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
    });
    const groups = await res.json();
    renderGroups(groups);
  } catch (err) {
    console.error("Failed to fetch groups:", err);
  }
}

function renderGroups(groups) {
  const container = document.getElementById("group-list");
  const currentUser = (window.currentUsername || "").trim();
  container.innerHTML = "";

  if (!groups.length) {
    container.innerHTML = `<p class="text-center text-gray-500 text-sm mt-10">No evacuation groups available.</p>`;
    return;
  }

  groups.forEach((group) => {
    const card = createGroupCard(group, currentUser);
    container.appendChild(card);
  });

  container.addEventListener("click", handleJoinButtonClick);
  setupModalHandlers();
}

function createGroupCard(group, currentUser) {
  const card = document.createElement("div");
  card.className = "bg-white p-4 rounded shadow border mb-4";
  const isMember = group.members?.some((m) => m.trim() === currentUser);

  card.innerHTML = `
    <h3 class="text-lg font-semibold">${group.name}</h3>
    <p class="text-sm text-gray-600">Area: ${group.area}</p>
    <p class="text-sm text-gray-600 member-count">Members: ${group.members.length}</p>
    ${
      isMember
        ? `<a href="/groups/${group._id}" class="text-indigo-600 underline">Open Group</a>`
        : `<button class="text-indigo-600 underline join-btn" data-id="${group._id}">Join Group</button>`
    }
  `;

  return card;
}

function handleJoinButtonClick(e) {
  if (e.target.classList.contains("join-btn")) {
    pendingGroupId = e.target.dataset.id;
    pendingButton = e.target;
    document.getElementById("join-confirm-modal").classList.remove("hidden");
  }
}

function setupModalHandlers() {
  document.getElementById("confirm-yes").addEventListener("click", confirmJoinGroup);
  document.getElementById("confirm-no").addEventListener("click", closeModal);
}

async function confirmJoinGroup() {
  if (!pendingGroupId || !pendingButton) return;

  try {
    const joinRes = await fetch(`/groups/${pendingGroupId}/members`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
    });

    if (joinRes.ok) {
      updateGroupCard();
    } else {
      const err = await joinRes.json();
      alert(err.error || "Failed to join group.");
    }
  } catch (err) {
    console.error("Error joining group:", err);
  } finally {
    closeModal();
  }
}

function updateGroupCard() {
  const groupCard = pendingButton.closest(".bg-white");
  const memberText = groupCard.querySelector(".member-count");

  pendingButton.outerHTML = `<a href="/groups/${pendingGroupId}" class="text-indigo-600 underline">Open Group</a>`;

  if (memberText) {
    const match = memberText.textContent.match(/Members: (\d+)/);
    if (match) {
      const newCount = parseInt(match[1]) + 1;
      memberText.textContent = `Members: ${newCount}`;
    }
  }
}

function closeModal() {
  document.getElementById("join-confirm-modal").classList.add("hidden");
  pendingGroupId = null;
  pendingButton = null;
}
