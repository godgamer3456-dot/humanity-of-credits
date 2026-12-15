
/* ==========================================
   HUMANITY - RESCUE NETWORK
   COMPLETE UPDATED APP.JS
   ========================================== */

const $ = id => document.getElementById(id);

const STORE = "humanity_rescue_demo_v2";

let currentUser = null;
let reports = [];

let config = {
  rescuePoints: 100,
  reporterPoints: 20
};

const openStatuses = [
  "Open",
  "On the way",
  "At location",
  "Awaiting verification"
];

/* ---------- SAFETY HELPERS ---------- */

const esc = value =>
  String(value ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));

const dateText = value =>
  value ? new Date(value).toLocaleString() : "—";

const isStaff = () =>
  currentUser?.role === "staff";

function save() {
  try {
    localStorage.setItem(STORE, JSON.stringify(reports));
  } catch (error) {
    alert("Storage is full. Please use smaller photos or clear demo data.");
    console.error(error);
  }
}

/* ---------- LOAD DATA ---------- */

function load() {
  try {
    const stored = localStorage.getItem(STORE);

    if (stored) {
      reports = JSON.parse(stored);
    } else {
      reports = JSON.parse(
        localStorage.getItem("humanity_rescue_demo_v1") || "[]"
      );

      reports = reports.map(r => ({
        ...r,
        status:
          r.status === "Accepted" ? "On the way" : r.status,
        acceptedAt: r.acceptedAt || null,
        reachedAt: r.reachedAt || null,
        handoverPlace: r.handoverPlace || "",
        handoverDetails: r.handoverDetails || "",
        handoverPhoto: r.handoverPhoto || "",
        verified: r.verified || false
      }));

      save();
    }

    if (!Array.isArray(reports)) reports = [];

  } catch (error) {
    console.error("Could not load reports:", error);
    reports = [];
  }
}

async function loadConfig() {
  try {
    const response = await fetch("data.json");

    if (response.ok) {
      config = {
        ...config,
        ...await response.json()
      };
    }
  } catch (error) {
    console.log("Using default demo credit settings.");
  }
}

/* ---------- LOGIN ---------- */

function login() {
  const role = $("loginRole")?.value;
  const name = $("loginName")?.value.trim();
  const code = $("loginCode")?.value;

  const valid =
    (role === "citizen" && code === "HELP123") ||
    (role === "staff" && code === "STAFF123");

  if (!name || !valid) {
    $("loginError").textContent =
      "Enter your name and the correct demo access code.";
    return;
  }

  currentUser = {
    name,
    role
  };

  $("loginError").textContent = "";

  $("loginView").classList.add("hidden");
  $("appView").classList.remove("hidden");
  $("logoutBtn").classList.remove("hidden");

  document.body.classList.toggle("staff-mode", role === "staff");

  $("roleLabel").textContent =
    role === "staff"
      ? "GOVERNMENT STAFF DEMO"
      : "CITIZEN / VOLUNTEER";

  $("welcomeTitle").textContent = `Welcome, ${name}`;

  showPage("dashboard");
}

function logout() {
  currentUser = null;

  $("appView").classList.add("hidden");
  $("loginView").classList.remove("hidden");
  $("logoutBtn").classList.add("hidden");

  document.body.classList.remove("staff-mode");

  if ($("loginCode")) $("loginCode").value = "";
}

/* ---------- NAVIGATION ---------- */

function showPage(name) {
  document.querySelectorAll(".page").forEach(page => {
    page.classList.add("hidden");
  });

  $("page-" + name)?.classList.remove("hidden");

  document.querySelectorAll(".tab").forEach(tab => {
    tab.classList.toggle(
      "active",
      tab.dataset.page === name
    );
  });

  render();
}

/* ---------- CREATE REPORT ---------- */

function createReport(data) {
  const report = {
    id: "HUM-" + Date.now().toString(36).toUpperCase(),
    ...data,
    reporter: currentUser.name,
    createdAt: new Date().toISOString(),
    status: "Open",
    rescuer: null,
    acceptedAt: null,
    reachedAt: null,
    handoverPlace: "",
    handoverDetails: "",
    handoverPhoto: "",
    completedAt: null,
    verified: false,
    verifiedAt: null,
    verifiedBy: null
  };

  reports.unshift(report);
  save();

  return report;
}

/* ---------- BUTTON DESIGN ---------- */

function actionButton(action, id, label, kind = "primary") {
  return `
    <button
      type="button"
      class="btn ${kind === "soft" ? "btn-soft" : "btn-primary"}"
      data-action="${action}"
      data-id="${esc(id)}"
      style="display:inline-block;visibility:visible;opacity:1;cursor:pointer;"
    >
      ${label}
    </button>
  `;
}

/* ---------- ISSUE CARD ---------- */

function issueCard(r) {
  const mine = currentUser?.name;

  /*
    FIXED ACCEPT BUTTON:
    Show for every Open issue to citizen/volunteer accounts.
    Own report displays a disabled button.
  */

  const canAccept =
    !isStaff() &&
    r.status === "Open";

  const isMyReport =
    r.reporter === mine;

  const canReach =
    !isStaff() &&
    r.status === "On the way" &&
    r.rescuer === mine;

  const canHandover =
    !isStaff() &&
    r.status === "At location" &&
    r.rescuer === mine;

  const canVerify =
    isStaff() &&
    r.status === "Awaiting verification";

  const mapLink =
    r.lat != null && r.lng != null
      ? `https://www.google.com/maps?q=${encodeURIComponent(r.lat + "," + r.lng)}`
      : "";

  const statusClass =
    r.status === "Completed"
      ? "done"
      : r.status === "Awaiting verification"
      ? "info"
      : "";

  return `
    <article class="issue-card">

      <div>
        <span class="status ${statusClass}">
          ${esc(r.status)}
        </span>

        <span class="status">
          ${esc(r.type)} · ${esc(r.urgency)}
        </span>
      </div>

      <h3>${esc(r.title)}</h3>

      <p class="issue-desc">
        ${esc(r.description)}
      </p>

      <div class="issue-meta">
        <b>Report ID:</b> ${esc(r.id)}<br>
        <b>Location:</b> ${esc(r.address)}<br>
        <b>Reported by:</b> ${esc(r.reporter)}<br>
        <b>Reported:</b> ${dateText(r.createdAt)}

        ${r.rescuer
          ? `<br><b>Volunteer:</b> ${esc(r.rescuer)}`
          : ""
        }

        ${r.acceptedAt
          ? `<br><b>Accepted:</b> ${dateText(r.acceptedAt)}`
          : ""
        }

        ${r.reachedAt
          ? `<br><b>Reached:</b> ${dateText(r.reachedAt)}`
          : ""
        }

        ${r.handoverPlace
          ? `<br><b>Handover centre:</b> ${esc(r.handoverPlace)}`
          : ""
        }

        ${r.handoverDetails
          ? `<br><b>Handover details:</b> ${esc(r.handoverDetails)}`
          : ""
        }

        ${r.verifiedAt
          ? `<br><b>Verified:</b> ${dateText(r.verifiedAt)} by ${esc(r.verifiedBy)}`
          : ""
        }
      </div>

      ${mapLink
        ? `<p><a href="${mapLink}" target="_blank" rel="noopener">Open location in Maps ↗</a></p>`
        : ""
      }

      ${r.photo
        ? `<img class="issue-photo" src="${r.photo}" alt="Issue report photo">`
        : ""
      }

      ${r.handoverPhoto
        ? `<p><b>Handover proof photo</b></p>
           <img class="issue-photo" src="${r.handoverPhoto}" alt="Handover proof">`
        : ""
      }

      ${r.completionNote
        ? `<p class="hint">${esc(r.completionNote)}</p>`
        : ""
      }

      ${r.verified
        ? `<p class="success">
            <b>Verified credits:</b>
            ${config.rescuePoints} to ${esc(r.rescuer)}
            · ${config.reporterPoints} to ${esc(r.reporter)}
           </p>`
        : ""
      }

      <div class="issue-actions">

        ${
          canAccept
            ? (
                isMyReport
                  ? `<button type="button" class="btn btn-soft" disabled>
                       Your own report
                     </button>`
                  : actionButton(
                      "accept",
                      r.id,
                      "✓ ACCEPT ISSUE – I'M GOING"
                    )
              )
            : ""
        }

        ${canReach
          ? actionButton(
              "reach",
              r.id,
              "📍 I HAVE REACHED"
            )
          : ""
        }

        ${canHandover
          ? actionButton(
              "handover",
              r.id,
              "🏥 HOSPITAL / RESCUE HANDOVER"
            )
          : ""
        }

        ${canVerify
          ? actionButton(
              "verify",
              r.id,
              "✓ VERIFY & AWARD CREDITS"
            )
          : ""
        }

        ${canVerify
          ? actionButton(
              "reject",
              r.id,
              "RETURN FOR REVIEW",
              "soft"
            )
          : ""
        }

      </div>

    </article>
  `;
}

/* ---------- CREDITS ---------- */

function getPoints(name) {
  return reports.reduce((sum, r) => {
    if (!r.verified || r.status !== "Completed") {
      return sum;
    }

    if (r.reporter === name) {
      sum += config.reporterPoints;
    }

    if (r.rescuer === name) {
      sum += config.rescuePoints;
    }

    return sum;
  }, 0);
}

function myCredits(name) {
  return reports.filter(r =>
    r.verified &&
    r.status === "Completed" &&
    (r.reporter === name || r.rescuer === name)
  );
}

/* ---------- DISPLAY DATA ---------- */

function render() {
  if (!currentUser) return;

  const open = reports.filter(r =>
    openStatuses.includes(r.status)
  );

  const done = reports.filter(r =>
    r.status === "Completed" && r.verified
  );

  $("openCount").textContent = open.length;
  $("statOpen").textContent = open.length;
  $("statDone").textContent = done.length;

  $("statHuman").textContent =
    done.filter(r => r.type === "Human").length;

  $("statAnimal").textContent =
    done.filter(r => r.type === "Animal").length;

  $("recentReports").innerHTML =
    reports.slice(0, 4).map(r => `
      <div class="mini-issue">
        <div>
          <strong>${esc(r.title)}</strong>
          <small>${esc(r.type)} · ${esc(r.address)}</small>
        </div>
        <span class="status ${r.status === "Completed" ? "done" : ""}">
          ${esc(r.status)}
        </span>
      </div>
    `).join("") ||
    '<p class="muted">No reports yet.</p>';

  $("openIssues").innerHTML =
    open.map(issueCard).join("") ||
    '<div class="panel"><p class="muted">No incomplete issues right now.</p></div>';

  $("completedIssues").innerHTML =
    done.map(issueCard).join("") ||
    '<div class="panel"><p class="muted">Verified completed issues will appear here.</p></div>';

  $("creditBalance").textContent =
    getPoints(currentUser.name);

  $("creditHistory").innerHTML =
    myCredits(currentUser.name).map(r => {

      let rows = "";

      if (r.rescuer === currentUser.name) {
        rows += `
          <div class="mini-issue">
            <div>
              <strong>Verified rescue · ${esc(r.id)}</strong>
              <small>${esc(r.title)} · ${dateText(r.verifiedAt)}</small>
            </div>
            <b>+${config.rescuePoints} pts</b>
          </div>
        `;
      }

      if (r.reporter === currentUser.name) {
        rows += `
          <div class="mini-issue">
            <div>
              <strong>Verified report · ${esc(r.id)}</strong>
              <small>${esc(r.title)} · ${dateText(r.verifiedAt)}</small>
            </div>
            <b>+${config.reporterPoints} pts</b>
          </div>
        `;
      }

      return rows;

    }).join("") ||
    '<p class="muted">No verified credit activity yet.</p>';

  if (isStaff()) {
    $("staffQueue").innerHTML =
      reports
        .filter(r => r.status === "Awaiting verification")
        .map(issueCard)
        .join("") ||
      '<div class="panel"><p class="muted">No claims waiting for verification.</p></div>';
  }
}

/* ---------- IMAGE READER ---------- */

function readImage(file, maxBytes = 1200000) {
  return new Promise((resolve, reject) => {

    if (!file || !file.type.startsWith("image/")) {
      return reject(new Error("Choose an image file."));
    }

    if (file.size > maxBytes) {
      return reject(new Error("Choose an image smaller than 1.2 MB."));
    }

    const reader = new FileReader();

    reader.onload = () => resolve(reader.result);

    reader.onerror = () =>
      reject(new Error("Could not read the image."));

    reader.readAsDataURL(file);
  });
}

/* ---------- HANDOVER ---------- */

async function submitHandover(r) {

  const place = prompt(
    r.type === "Human"
      ? "Enter hospital / medical centre name:"
      : "Enter veterinary hospital / animal rescue centre name:"
  );

  if (place === null || !place.trim()) {
    alert("Please enter the handover centre name.");
    return;
  }

  const details = prompt("Enter handover details:");

  if (details === null || !details.trim()) {
    alert("Please enter handover details.");
    return;
  }

  const input = document.createElement("input");

  input.type = "file";
  input.accept = "image/*";

  input.onchange = async () => {
    const file = input.files?.[0];

    if (!file) {
      alert("Please select a handover proof photo.");
      return;
    }

    try {
      const photo = await readImage(file);

      r.handoverPlace = place.trim().slice(0, 120);
      r.handoverDetails = details.trim().slice(0, 400);
      r.handoverPhoto = photo;
      r.completionNote = details.trim().slice(0, 400);

      r.completedAt = new Date().toISOString();
      r.status = "Awaiting verification";

      save();
      render();

      alert("Handover submitted. Waiting for government verification.");

    } catch (error) {
      alert(error.message);
    }
  };

  input.click();
}

/* ---------- ALL BUTTON ACTIONS ---------- */

document.addEventListener("click", async e => {

  const tab = e.target.closest("[data-page]");

  if (tab) {
    showPage(tab.dataset.page);
    return;
  }

  const go = e.target.closest("[data-goto]");

  if (go) {
    showPage(go.dataset.goto);
    return;
  }

  const button = e.target.closest("[data-action]");

  if (!button || button.disabled) return;

  const action = button.dataset.action;

  const r = reports.find(
    x => x.id === button.dataset.id
  );

  if (!r) return;

  /* ACCEPT ISSUE */

  if (action === "accept") {

    if (isStaff()) {
      alert("Government staff cannot accept rescue issues.");
      return;
    }

    if (r.status !== "Open") {
      alert("This issue has already been accepted.");
      return;
    }

    if (r.reporter === currentUser.name) {
      alert("You cannot accept your own report.");
      return;
    }

    r.status = "On the way";
    r.rescuer = currentUser.name;
    r.acceptedAt = new Date().toISOString();

    alert("Issue accepted! Please travel safely to the location.");
  }

  /* REACHED LOCATION */

  else if (action === "reach") {

    if (
      isStaff() ||
      r.status !== "On the way" ||
      r.rescuer !== currentUser.name
    ) return;

    r.status = "At location";
    r.reachedAt = new Date().toISOString();

    alert("Arrival recorded. Please arrange a safe handover.");
  }

  /* HANDOVER */

  else if (action === "handover") {

    if (
      isStaff() ||
      r.status !== "At location" ||
      r.rescuer !== currentUser.name
    ) return;

    await submitHandover(r);
    return;
  }

  /* VERIFY AND AWARD CREDITS */

  else if (action === "verify") {

    if (
      !isStaff() ||
      r.status !== "Awaiting verification"
    ) return;

    if (!r.handoverPhoto || !r.handoverPlace) {
      alert("Handover details and proof photo are required.");
      return;
    }

    r.status = "Completed";
    r.verified = true;
    r.verifiedBy = currentUser.name;
    r.verifiedAt = new Date().toISOString();

    alert(
      "Rescue verified!\n\n" +
      config.rescuePoints + " demo credits to rescuer: " + r.rescuer +
      "\n" +
      config.reporterPoints + " demo credits to reporter: " + r.reporter
    );
  }

  /* RETURN FOR REVIEW */

  else if (action === "reject") {

    if (
      !isStaff() ||
      r.status !== "Awaiting verification"
    ) return;

    r.status = "At location";
    r.handoverPhoto = "";
    r.handoverPlace = "";
    r.handoverDetails = "";

    r.completionNote =
      "Returned for review. Please submit handover evidence again.";

    alert("Claim returned for review.");
  }

  else {
    return;
  }

  save();
  render();
});

/* ---------- LOGIN / LOGOUT EVENTS ---------- */

$("loginBtn").addEventListener("click", login);
$("logoutBtn").addEventListener("click", logout);

$("loginCode").addEventListener("keydown", e => {
  if (e.key === "Enter") login();
});

$("brandHome")?.addEventListener("click", e => {
  e.preventDefault();

  if (currentUser) {
    showPage("dashboard");
  }
});

/* ---------- GPS LOCATION ---------- */

$("locationBtn").addEventListener("click", () => {

  if (!navigator.geolocation) {
    alert("Geolocation is not supported.");
    return;
  }

  $("locationBtn").disabled = true;
  $("locationBtn").textContent = "Finding location...";

  navigator.geolocation.getCurrentPosition(

    position => {
      $("coordinates").value =
        `${position.coords.latitude.toFixed(6)}, ${position.coords.longitude.toFixed(6)}`;

      $("coordinates").dataset.lat =
        position.coords.latitude;

      $("coordinates").dataset.lng =
        position.coords.longitude;

      $("locationBtn").disabled = false;
      $("locationBtn").textContent = "✓ Location captured";
    },

    () => {
      alert("Could not get location. Check browser permission.");

      $("locationBtn").disabled = false;
      $("locationBtn").textContent = "◎ Share my location";
    },

    {
      enableHighAccuracy: true,
      timeout: 12000
    }
  );
});

/* ---------- REPORT IMAGE PREVIEW ---------- */

$("issuePhoto").addEventListener("change", async () => {

  const file = $("issuePhoto").files[0];

  $("photoPreview").innerHTML = "";

  if (!file) return;

  try {
    const src = await readImage(file);

    $("photoPreview").innerHTML =
      `<img src="${src}" alt="Selected issue photo">`;

  } catch (error) {
    alert(error.message);
    $("issuePhoto").value = "";
  }
});

/* ---------- SUBMIT REPORT ---------- */

$("reportForm").addEventListener("submit", async e => {

  e.preventDefault();

  if (!currentUser || isStaff()) {
    alert("Only citizen accounts can submit reports.");
    return;
  }

  let photo = "";

  const img = $("photoPreview").querySelector("img");

  if (img) photo = img.src;

  const coordinates = $("coordinates").value.split(",");

  createReport({

    type: $("issueType").value,
    urgency: $("urgency").value,
    title: $("issueTitle").value.trim(),
    description: $("issueDescription").value.trim(),
    address: $("issueAddress").value.trim(),
    phone: $("issuePhone").value.trim(),

    lat: coordinates.length === 2
      ? Number(coordinates[0])
      : null,

    lng: coordinates.length === 2
      ? Number(coordinates[1])
      : null,

    photo
  });

  $("reportForm").reset();
  $("coordinates").value = "";
  $("photoPreview").innerHTML = "";

  $("reportMessage").textContent =
    "Your report has been submitted successfully!";

  render();
  showPage("open");
});

/* ---------- START APP ---------- */

load();
loadConfig();
