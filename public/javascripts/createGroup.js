document.addEventListener("DOMContentLoaded", async () => {
  const res = await fetch("/citizens", {
    headers: {
      Authorization: `Bearer ${localStorage.getItem("token")}`,
    },
  });
  const citizens = await res.json();

  const container = document.getElementById("members-list");
  citizens.forEach(c => {
    const label = document.createElement("label");
    label.className = "flex items-center space-x-2";
    label.innerHTML = `
      <input type="checkbox" name="members" value="${c.username}" />
      <span>${c.username}</span>
    `;
    container.appendChild(label);
  });
});

document.getElementById("create-group-form").addEventListener("submit", async e => {
  e.preventDefault();
  const form = e.target;
  const name = form.name.value;
  const area = form.area.value;
  const members = Array.from(document.querySelectorAll("input[name='members']:checked"))
    .map(i => i.value);

  const body = { name, area, members };

  const res = await fetch("/groups", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${localStorage.getItem("token")}`,
    },
    body: JSON.stringify(body),
  });

  if (res.status === 201) {
    alert("Group created!");
    window.location.href = "/group-list";
  } else {
    const err = await res.json();
    alert(err.error || "Failed to create group");
  }
});
