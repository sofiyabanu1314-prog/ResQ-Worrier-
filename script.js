const STORAGE_KEY = "resq_warrior_alerts_v1";
const sosForm = document.getElementById("sosForm");
const alertLog = document.getElementById("alertLog");
const gpsBtn = document.getElementById("gpsBtn");
const clearResolvedBtn = document.getElementById("clearResolvedBtn");
const locationInput = document.getElementById("locationText");
const activeCountEl = document.getElementById("activeCount");
const resolvedCountEl = document.getElementById("resolvedCount");

let alerts = loadAlerts();

function loadAlerts() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveAlerts() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(alerts));
  } catch {
    // Ignore storage quota errors
  }
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

function renderAlerts() {
  const activeCount = alerts.filter((a) => !a.resolved).length;
  const resolvedCount = alerts.filter((a) => a.resolved).length;
  activeCountEl.textContent = String(activeCount);
  resolvedCountEl.textContent = String(resolvedCount);

  if (alerts.length === 0) {
    alertLog.innerHTML = `<p style="color: var(--muted); font-size: 0.9rem;">No alerts logged yet. Submit the form to test an SOS dispatch.</p>`;
    return;
  }

  alertLog.innerHTML = alerts
    .map(
      (item) => `
      <div class="alert-item ${item.resolved ? "resolved" : ""}" data-id="${escapeHtml(item.id)}">
        <div class="alert-top">
          <strong>[${escapeHtml(item.time)}] ${escapeHtml(item.type)}</strong>
          <span class="pill">${item.resolved ? "Resolved" : escapeHtml(item.severity)}</span>
        </div>
        <div><strong>Reporter:</strong> ${escapeHtml(item.name)}</div>
        <div><strong>Location:</strong> ${escapeHtml(item.location)}</div>
        ${item.notes ? `<div><strong>Details:</strong> ${escapeHtml(item.notes)}</div>` : ""}
        <div class="alert-actions">
          <button type="button" class="btn btn-outline btn-sm toggle-resolve">${item.resolved ? "Reopen" : "Mark Resolved"}</button>
          <button type="button" class="btn btn-outline btn-sm delete-alert">Delete</button>
        </div>
      </div>
    `
    )
    .join("");
}

gpsBtn.addEventListener("click", () => {
  if (!navigator.geolocation) {
    alert("Geolocation is not supported by this browser.");
    return;
  }
  gpsBtn.disabled = true;
  gpsBtn.textContent = "Fetching GPS...";
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      const { latitude, longitude } = pos.coords;
      locationInput.value = `Lat ${latitude.toFixed(5)}, Lng ${longitude.toFixed(5)}`;
      gpsBtn.disabled = false;
      gpsBtn.textContent = "Use GPS Location";
    },
    () => {
      alert("Unable to fetch location. Please enter it manually.");
      gpsBtn.disabled = false;
      gpsBtn.textContent = "Use GPS Location";
    }
  );
});

sosForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const name = document.getElementById("callerName").value.trim();
  const type = document.getElementById("incidentType").value;
  const severity = document.getElementById("severity").value;
  const location = locationInput.value.trim();
  const notes = document.getElementById("notes").value.trim();

  if (!name || !location) return;

  const newAlert = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
    name,
    type,
    severity,
    location,
    notes,
    resolved: false
  };

  alerts.unshift(newAlert);
  saveAlerts();
  renderAlerts();
  sosForm.reset();
});

alertLog.addEventListener("click", (e) => {
  const card = e.target.closest(".alert-item");
  if (!card) return;
  const id = card.getAttribute("data-id");

  if (e.target.classList.contains("toggle-resolve")) {
    alerts = alerts.map((a) => (a.id === id ? { ...a, resolved: !a.resolved } : a));
    saveAlerts();
    renderAlerts();
  } else if (e.target.classList.contains("delete-alert")) {
    alerts = alerts.filter((a) => a.id !== id);
    saveAlerts();
    renderAlerts();
  }
});

clearResolvedBtn.addEventListener("click", () => {
  alerts = alerts.filter((a) => !a.resolved);
  saveAlerts();
  renderAlerts();
});

renderAlerts();
