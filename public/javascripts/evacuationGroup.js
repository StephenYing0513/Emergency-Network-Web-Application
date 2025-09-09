document.addEventListener("DOMContentLoaded", () => {
  const modal = document.getElementById("groupMemberModal");
  const openBtn = document.getElementById("open-member-modal");
  const closeBtn = document.getElementById("close-member-modal");

  if (openBtn)
    openBtn.addEventListener("click", () => modal.classList.remove("hidden"));
  if (closeBtn)
    closeBtn.addEventListener("click", () => modal.classList.add("hidden"));

  initGoalFormHandler();
  initResolveGoalHandler();
  initTaskModalHandlers();
  initClaimTaskHandlers();
  initDeleteTaskHandlers();
  initResolveTaskHandlers();
});

function initGoalFormHandler() {
  const goalForm = document.getElementById("goal-form");
  if (!goalForm) return;

  goalForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const goal = document.getElementById("goal-input").value;
    const groupId = window.location.pathname.split("/").pop();

    const res = await fetch(`/groups/${groupId}/goal`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
      body: JSON.stringify({ goal }),
    });

    res.ok ? location.reload() : alert("Failed to add goal.");
  });
}

function initResolveGoalHandler() {
  const resolveBtn = document.getElementById("resolve-goal-btn");
  if (!resolveBtn) return;

  resolveBtn.addEventListener("click", async () => {
    const groupId = resolveBtn.dataset.groupId;

    const res = await fetch(`/groups/${groupId}/goal`, {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
    });

    if (res.ok) {
      alert("Goal marked as resolved.");
      location.reload();
    } else {
      alert("Failed to resolve goal.");
    }
  });
}

function initTaskModalHandlers() {
  const openTaskModal = document.getElementById("open-task-modal");
  const cancelTask = document.getElementById("cancel-task");
  const submitTask = document.getElementById("submit-task");

  if (!openTaskModal || !cancelTask || !submitTask) return;

  openTaskModal.addEventListener("click", () => {
    document.getElementById("task-modal").classList.remove("hidden");
  });

  cancelTask.addEventListener("click", () => {
    document.getElementById("task-modal").classList.add("hidden");
  });

  submitTask.addEventListener("click", async (e) => {
    e.preventDefault();
    const desc = document.getElementById("task-desc").value;
    const groupId = window.location.pathname.split("/").pop();

    if (!desc) {
      alert("Please enter a task description.");
      return;
    }

    const res = await fetch(`/groups/${groupId}/tasks`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
      body: JSON.stringify({ description: desc }),
    });

    if (res.ok) {
      alert("Task created!");
      location.reload();
    } else {
      alert("Failed to create task.");
    }
  });
}

function initClaimTaskHandlers() {
  document.querySelectorAll(".claim-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const taskId = btn.dataset.id;
      const groupId = window.location.pathname.split("/").pop();

      const res = await fetch(`/groups/${groupId}/tasks/${taskId}/owner`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });

      const data = await res.json();

      if (res.ok) {
        alert("Task claimed!");

        const taskCard = btn.closest(".task-card");
        const ownerElem = taskCard.querySelector(".task-owner");
        ownerElem.innerHTML = `
          <i class="fas fa-user mr-1 text-gray-400"></i>
          ${data.owner}
        `;
        btn.remove();

        const myTasksDiv = document.getElementById("my-tasks");
        const noMyTasks = document.getElementById("no-my-tasks");
        if (noMyTasks) noMyTasks.classList.add("hidden");

        const card = document.createElement("div");
        card.className = "border rounded-lg p-3 mb-3 bg-white shadow-sm transition-all";
        card.dataset.id = taskId;
        card.innerHTML = `
          <div class="flex flex-row justify-between items-center">
            <p class="font-medium break-all mr-2">${data.description}</p>
            <button class="resolve-btn text-white bg-indigo-500 px-3 py-1 rounded text-sm hover:bg-indigo-600 transition flex-shrink-0" data-id="${taskId}">
              Mark as Resolved
            </button>
          </div>`;

        myTasksDiv.appendChild(card);
        card.querySelector(".resolve-btn").addEventListener("click", () => {
          handleResolveTask(taskId, card);
        });
      } else {
        alert(data.error || "Failed to claim.");
      }
    });
  });
}

function initDeleteTaskHandlers() {
  document.querySelectorAll(".delete-task-btn").forEach((button) => {
    button.addEventListener("click", async (e) => {
      const taskId = e.currentTarget.dataset.id;
      const groupId = window.location.pathname.split("/").pop();
      const confirmed = confirm("Are you sure you want to delete this task?");
      if (!confirmed) return;

      try {
        const res = await fetch(`/groups/${groupId}/tasks/${taskId}`, {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        });

        if (res.ok) {
          document.querySelector(`.task-card[data-id="${taskId}"]`)?.remove();
          document.querySelector(`#my-tasks [data-id="${taskId}"]`)?.remove();

          const myTaskList = document.querySelectorAll("#my-tasks > div[data-id]");
          if (myTaskList.length === 0) {
            document.querySelector("#no-my-tasks")?.classList.remove("hidden");
          }
        } else {
          alert("Failed to delete task.");
        }
      } catch (err) {
        console.error("Delete failed:", err);
        alert("Error deleting task.");
      }
    });
  });
}

function initResolveTaskHandlers() {
  document.querySelectorAll(".resolve-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const taskId = btn.dataset.id;
      const card = btn.closest(".task-card, .bg-white.shadow");
      handleResolveTask(taskId, card);
    });
  });
}

async function handleResolveTask(taskId, cardElement) {
  const groupId = window.location.pathname.split("/").pop();

  try {
    const res = await fetch(`/groups/${groupId}/tasks/${taskId}/status`, {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${localStorage.getItem("token")}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ status: "resolved" })
    });

    if (res.ok) {
      alert("Task marked as resolved.");
      cardElement?.remove();
      if (!document.querySelector("#my-tasks > div[data-id]")) {
        document.getElementById("no-my-tasks")?.classList.remove("hidden");
      }

      const mainCard = document.querySelector(`.task-card[data-id="${taskId}"]`);
      if (mainCard) {
        const statusElem = mainCard.querySelector(".task-status");
        if (statusElem) {
          statusElem.innerHTML = `
            <i class="fas fa-circle text-xs mr-1 text-gray-500"></i>
            resolved
          `;
        }

        mainCard.classList.remove("bg-white");
        mainCard.classList.add("bg-gray-100");
        mainCard.parentElement?.appendChild(mainCard);
      }
    } else {
      const errorData = await res.json();
      alert(errorData.error || "Failed to resolve task.");
    }
  } catch (err) {
    console.error("Error resolving task:", err);
    alert("An error occurred while resolving the task.");
  }
}
