
const STORAGE_KEY = "humanity_rescue_cases_v2";
const CREDIT_KEY = "humanity_rescue_credits_v2";

let currentUser = null;
let selectedPhoto = "";
let currentLocation = null;

const $ = (id) => document.getElementById(id);

function getCases() {
  return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
}

function saveCases(cases) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(cases));
}

function getCredits() {
  return JSON.parse(localStorage.getItem(CREDIT_KEY) || "[]");
}

function saveCredits(items) {
  localStorage.setItem(CREDIT_KEY, JSON.stringify(items));
}

function notify(message) {
  const toast = $("toast");
  toast.textContent = message;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 3000);
}

function escapeHTML(value = "") {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

function makeId() {
  const date = new Date();
  const day = date.toISOString().slice(0, 10).replaceAll("-", "");
  const random = Math.floor(10000 + Math.random() * 90000);
  return `HUM-${day}-${random}`;
}

function addCredit(userName, amount, reason, caseId) {
  const history = getCredits();

  const alreadyAdded = history.some(item =>
    item.userName === userName &&
    item.caseId === caseId &&
    item.reason === reason
  );

  if (alreadyAdded) return;

  history.push({
    userName,
    amount,
    reason,
    caseId,
    date: new Date().toISOString()
  });

  saveCredits(history);
}

function userCreditTotal() {
  if (!currentUser) return 0;

  return getCredits()
    .filter(item => item.userName === currentUser.name)
    .reduce((sum, item) => sum + item.amount, 0);
}

// LOGIN
$("loginForm").addEventListener("submit", event => {
  event.preventDefault();

  const name = $("userName").value.trim();
  const role = $("userRole").value;
  const code = $("accessCode").value.trim();

  if (!name) {
    notify("Please enter your name.");
    return;
  }

  if (role === "staff" && code !== "STAFF123") {
    notify("Incorrect staff demo code.");
    return;
  }

  if (role !== "staff" && code !== "HELP123") {
    notify("Incorrect demo code.");
    return;
  }

  currentUser = { name, role };

  $("loginScreen").classList.add("hidden");
  $("appScreen").classList.remove("hidden");

  $("userLabel").textContent = `${name} · ${roleLabel(role)}`;

  renderAll();
  showTab("dashboard");
  notify("Welcome to HUMANITY!");
});

function roleLabel(role) {
  return {
    citizen: "Citizen",
    volunteer: "Volunteer",
    partner: "NGO / Hospital Partner",
    staff: "Government Staff Demo"
  }[role] || role;
}

$("logoutBtn").addEventListener("click", () => {
  currentUser = null;
  selectedPhoto = "";
  $("appScreen").classList.add("hidden");
  $("loginScreen").classList.remove("hidden");
  $("loginForm").reset();
});

// NAVIGATION
function showTab(tabName) {
  document.querySelectorAll(".panel").forEach(panel => {
    panel.classList.add("hidden");
  });

  document.querySelectorAll(".tab").forEach(tab => {
    tab.classList.toggle("active", tab.dataset.tab === tabName);
  });

  $(`${tabName}Panel`).classList.remove("hidden");

  if (tabName === "cases") renderActiveCases();
  if (tabName === "completed") renderCompletedCases();
  if (tabName === "credits") renderCredits();
}

document.querySelectorAll(".tab").forEach(button => {
  button.addEventListener("click", () => showTab(button.dataset.tab));
});

document.querySelectorAll("[data-go]").forEach(button => {
  button.addEventListener("click", () => showTab(button.dataset.go));
});

// IMAGE UPLOAD AND PREVIEW
$("photo").addEventListener("change", event => {
  const file = event.target.files[0];

  selectedPhoto = "";
  $("photoPreview").classList.add("hidden");

  if (!file) return;

  if (!file.type.startsWith("image/")) {
    notify("Please select an image file.");
    event.target.value = "";
    return;
  }

  if (file.size > 8 * 1024 * 1024) {
    notify("Image must be smaller than 8 MB.");
    event.target.value = "";
    return;
  }

  const reader = new FileReader();

  reader.onload = () => {
    const image = new Image();

    image.onload = () => {
      const maxSize = 1000;
      const scale = Math.min(1, maxSize / Math.max(image.width, image.height));

      const canvas = document.createElement("canvas");
      canvas.width = Math.round(image.width * scale);
      canvas.height = Math.round(image.height * scale);

      const context = canvas.getContext("2d");
      context.drawImage(image, 0, 0, canvas.width, canvas.height);

      selectedPhoto = canvas.toDataURL("image/jpeg", 0.7);
      $("photoPreview").src = selectedPhoto;
      $("photoPreview").classList.remove("hidden");
    };

    image.src = reader.result;
  };

  reader.readAsDataURL(file);
});

// GPS LOCATION
$("gpsBtn").addEventListener("click", () => {
  if (!navigator.geolocation) {
    notify("GPS is not supported by this browser.");
    return;
  }

  $("gpsStatus").textContent = "Getting your location...";

  navigator.geolocation.getCurrentPosition(
    position => {
      currentLocation = {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude
      };

      $("location").value =
        `${currentLocation.latitude.toFixed(5)}, ${currentLocation.longitude.toFixed(5)}`;

      $("gpsStatus").textContent = "Location captured successfully.";
    },
    () => {
      $("gpsStatus").textContent = "Could not get location. Enter it manually.";
      notify("Location permission denied or unavailable.");
    },
    { enableHighAccuracy: true, timeout: 12000 }
  );
});

// CREATE REPORT
$("reportForm").addEventListener("submit", event => {
  event.preventDefault();

  if (!currentUser) return;

  const title = $("reportTitle").value.trim();
  const description = $("description").value.trim();
  const location = $("location").value.trim();

  if (!title || !description || !location) {
    notify("Please complete all required fields.");
    return;
  }

  const cases = getCases();

  const newCase = {
    id: makeId(),
    category: $("category").value,
    priority: $("priority").value,
    title,
    description,
    location,
    contact: $("contact").value.trim(),
    photo: selectedPhoto,
    gps: currentLocation,
    reporter: currentUser.name,
    rescuer: "",
    status: "Open",
    handover: null,
    followUp: [],
    createdAt: new Date().toISOString(),
    completedAt: null,
    verified: false
  };

  cases.unshift(newCase);

  try {
    saveCases(cases);
  } catch (error) {
    notify("Storage is full. Try uploading a smaller image.");
    return;
  }

  $("reportForm").reset();
  $("photoPreview").classList.add("hidden");
  $("gpsStatus").textContent = "";
  selectedPhoto = "";
  currentLocation = null;

  renderAll();
  showTab("cases");
  notify(`Report submitted. Rescue ID: ${newCase.id}`);
});

// RENDER DASHBOARD
function renderAll() {
  const cases = getCases();

  $("totalCount").textContent = cases.length;
  $("openCount").textContent = cases.filter(c => c.status === "Open").length;

  $("progressCount").textContent = cases.filter(c =>
    ["Accepted", "At location", "Awaiting verification"].includes(c.status)
  ).length;

  $("completedCount").textContent =
    cases.filter(c => c.status === "Completed").length;

  $("creditCount").textContent = userCreditTotal();

  $("recentReports").innerHTML = cases.length
    ? cases.slice(0, 4).map(createCaseCard).join("")
    : emptyMessage("No reports yet. Submit the first community report.");
}

// CASE CARD
function createCaseCard(item) {
  const statusClass = {
    "Open": "status-open",
    "Accepted": "status-progress",
    "At location": "status-progress",
    "Awaiting verification": "status-pending",
    "Completed": "status-completed"
  }[item.status] || "";

  const photo = item.photo
    ? `<img class="case-photo" src="${item.photo}" alt="Report image">`
    : "";

  const mapLink = item.gps
    ? `<a target="_blank" rel="noopener" href="https://www.google.com/maps?q=${item.gps.latitude},${item.gps.longitude}">View GPS location</a>`
    : "";

  return `
    <article class="case-card">
      <div class="case-top">
        <span class="case-id">${escapeHTML(item.id)}</span>
        <span class="pill ${statusClass}">${escapeHTML(item.status)}</span>
      </div>

      <h3>${escapeHTML(item.title)}</h3>
      <p>${escapeHTML(item.description)}</p>

      <div class="case-meta">
        <span class="pill">${escapeHTML(item.category)}</span>
        <span class="pill">${escapeHTML(item.priority)} priority</span>
      </div>

      <p><strong>Location:</strong> ${escapeHTML(item.location)}</p>
      <p><strong>Reported by:</strong> ${escapeHTML(item.reporter)}</p>
      ${item.rescuer ? `<p><strong>Volunteer:</strong> ${escapeHTML(item.rescuer)}</p>` : ""}
      ${photo}
      ${mapLink ? `<p>${mapLink}</p>` : ""}

      ${item.handover ? `
        <p><strong>Handover:</strong> ${escapeHTML(item.handover.organisation)}</p>
        <p>${escapeHTML(item.handover.note)}</p>
      ` : ""}

      ${item.followUp?.length ? `
        <p><strong>Latest follow-up:</strong> ${escapeHTML(item.followUp[item.followUp.length - 1].note)}</p>
      ` : ""}

      <div class="case-actions">
        ${caseActions(item)}
      </div>
    </article>
  `;
}

function caseActions(item) {
  if (!currentUser) return "";

  const buttons = [];

  if (currentUser.role === "volunteer" && item.status === "Open") {
    buttons.push(`<button class="primary-btn" data-action="accept" data-id="${item.id}">Accept Case</button>`);
  }

  if (
    currentUser.role === "volunteer" &&
    item.rescuer === currentUser.name &&
    item.status === "Accepted"
  ) {
    buttons.push(`<button class="primary-btn" data-action="arrived" data-id="${item.id}">Mark At Location</button>`);
  }

  if (
    currentUser.role === "volunteer" &&
    item.rescuer === currentUser.name &&
    item.status === "At location"
  ) {
    buttons.push(`<button class="primary-btn" data-action="handover" data-id="${item.id}">Submit Handover</button>`);
  }

  if (currentUser.role === "staff" && item.status === "Awaiting verification") {
    buttons.push(`<button class="primary-btn" data-action="verify" data-id="${item.id}">Verify & Complete</button>`);
    buttons.push(`<button class="outline-btn danger-btn" data-action="return" data-id="${item.id}">Return for Correction</button>`);
  }

  if (
    currentUser.role !== "staff" &&
    (item.reporter === currentUser.name || item.rescuer === currentUser.name) &&
    item.status === "Completed"
  ) {
    buttons.push(`<button class="outline-btn" data-action="followup" data-id="${item.id}">Add Follow-up</button>`);
  }

  return buttons.join("");
}

// ACTIVE CASES AND SEARCH
function renderActiveCases() {
  const search = $("caseSearch").value.toLowerCase();
  const status = $("statusFilter").value;

  const cases = getCases().filter(item => {
    const active = item.status !== "Completed";
    const text = `${item.id} ${item.title} ${item.location}`.toLowerCase();

    return active &&
      text.includes(search) &&
      (status === "all" || item.status === status);
  });

  $("activeCases").innerHTML = cases.length
    ? cases.map(createCaseCard).join("")
    : emptyMessage("No matching active cases.");
}

$("caseSearch").addEventListener("input", renderActiveCases);
$("statusFilter").addEventListener("change", renderActiveCases);

// COMPLETED CASES
function renderCompletedCases() {
  const cases = getCases().filter(item => item.status === "Completed");

  $("completedCases").innerHTML = cases.length
    ? cases.map(createCaseCard).join("")
    : emptyMessage("No completed cases yet.");
}

// CREDITS
function renderCredits() {
  const history = getCredits().filter(item =>
    item.userName === currentUser.name
  );

  $("creditTotal").textContent = userCreditTotal();

  $("creditHistory").innerHTML = history.length
    ? history.map(item => `
      <div class="history-item">
        <div>
          <strong>${escapeHTML(item.reason)}</strong>
          <div class="muted">${escapeHTML(item.caseId)} · ${new Date(item.date).toLocaleDateString()}</div>
        </div>
        <strong>+${item.amount} credits</strong>
      </div>
    `).join("")
    : emptyMessage("No credits earned yet.");
}

function emptyMessage(message) {
  return `<div class="empty-state">${escapeHTML(message)}</div>`;
}

// CASE ACTIONS
document.addEventListener("click", event => {
  const button = event.target.closest("[data-action]");
  if (!button || !currentUser) return;

  const id = button.dataset.id;
  const action = button.dataset.action;

  const cases = getCases();
  const item = cases.find(c => c.id === id);

  if (!item) {
    notify("Case not found.");
    return;
  }

  if (action === "accept") {
    if (currentUser.role !== "volunteer" || item.status !== "Open") return;

    item.rescuer = currentUser.name;
    item.status = "Accepted";
    saveCases(cases);
    notify("Case accepted successfully.");
  }

  else if (action === "arrived") {
    if (
      currentUser.role !== "volunteer" ||
      item.rescuer !== currentUser.name ||
      item.status !== "Accepted"
    ) return;

    item.status = "At location";
    saveCases(cases);
    notify("Your arrival has been recorded.");
  }

  else if (action === "handover") {
    if (
      currentUser.role !== "volunteer" ||
      item.rescuer !== currentUser.name ||
      item.status !== "At location"
    ) return;

    const organisation = prompt("Enter the hospital, NGO or authorised partner name:");
    if (!organisation?.trim()) return;

    const note = prompt("Describe the assistance and handover outcome:");
    if (!note?.trim()) return;

    item.handover = {
      organisation: organisation.trim(),
      note: note.trim(),
      submittedBy: currentUser.name,
      submittedAt: new Date().toISOString()
    };

    item.status = "Awaiting verification";
    saveCases(cases);
    notify("Handover submitted for staff verification.");
  }

  else if (action === "verify") {
    if (
      currentUser.role !== "staff" ||
      item.status !== "Awaiting verification" ||
      !item.handover
    ) return;

    const confirmed = confirm(
      `Verify case ${item.id} and mark it completed?`
    );

    if (!confirmed) return;

    item.status = "Completed";
    item.verified = true;
    item.verifiedBy = currentUser.name;
    item.completedAt = new Date().toISOString();

    addCredit(item.rescuer, 100, "Verified rescue assistance", item.id);
    addCredit(item.reporter, 20, "Verified report contribution", item.id);

    saveCases(cases);
    notify("Case verified and completed. Demo credits awarded.");
  }

  else if (action === "return") {
    if (
      currentUser.role !== "staff" ||
      item.status !== "Awaiting verification"
    ) return;

    const reason = prompt("Reason for returning this case for correction:");
    if (!reason?.trim()) return;

    item.status = "At location";
    item.handover = null;
    item.returnReason = reason.trim();

    saveCases(cases);
    notify("Case returned to the volunteer for correction.");
  }

  else if (action === "followup") {
    if (
      item.status !== "Completed" ||
      ![item.reporter, item.rescuer].includes(currentUser.name)
    ) return;

    const note = prompt("Enter a rehabilitation or follow-up update:");
    if (!note?.trim()) return;

    item.followUp = item.followUp || [];
    item.followUp.push({
      note: note.trim(),
      addedBy: currentUser.name,
      date: new Date().toISOString()
    });

    saveCases(cases);
    notify("Follow-up update added.");
  }

  renderAll();
  renderActiveCases();
  renderCompletedCases();
  renderCredits();
});

// INITIAL DISPLAY
function renderInitialState() {
  $("loginScreen").classList.remove("hidden");
  $("appScreen").classList.add("hidden");
}

renderInitialState();
