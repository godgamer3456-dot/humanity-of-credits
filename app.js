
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

const save = () => {
  localStorage.setItem(STORE, JSON.stringify(reports));
};

const load = () => {
  try {
    const current = localStorage.getItem(STORE);

    if (current) {
      reports = JSON.parse(current);
    } else {
      // Load reports from the previous demo version
      reports = JSON.parse(
        localStorage.getItem("humanity_rescue_demo_v1") || "[]"
      );

      reports = reports.map(r => ({
        ...r,
        status:
          r.status === "Completed"
            ? "Completed"
            : r.status === "Awaiting verification"
            ? r.status
            : r.status === "Accepted"
            ? "On the way"
            : r.status,

        acceptedAt: r.acceptedAt || null,
        reachedAt: r.reachedAt || null,
        handoverPlace: r.handoverPlace || "",
        handoverDetails: r.handoverDetails || "",
        handoverPhoto: r.handoverPhoto || ""
      }));

      save();
    }
  } catch {
    reports = [];
  }
};

const getPoints = name => {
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
};

const myCredits = name =>
  reports.filter(r =>
    r.verified &&
    r.status === "Completed" &&
    (r.reporter === name || r.rescuer === name)
  );

// LOAD CONFIGURATION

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
    console.log("Using default credit settings.");
  }
}

// LOGIN SYSTEM

function login() {
  const role = $("loginRole").value;
  const name = $("loginName").value.trim();
  const code = $("loginCode").value;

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
  $("loginCode").value = "";
}

// PAGE NAVIGATION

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

// CREATE NEW ISSUE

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
    verified: false
  };

  reports.unshift(report);

  save();

  return report;
}

// BUTTON CREATION

function actionButton(action, id, label, kind = "primary") {
  return `
    <button
      class="btn ${kind === "soft" ? "btn-soft" : "btn-primary"}"
      data-action="${action}"
      data-id="${esc(id)}"
    >
      ${label}
    </button>
  `;
}

// ISSUE CARD

function issueCard(r) {
  const mine = currentUser?.name;

  const canAccept =
    !isStaff() &&
    r.status === "Open" &&
    r.reporter !== mine;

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
    r.lat && r.lng
      ? `https://www.google.com/maps?q=${encodeURIComponent(
          r.lat + "," + r.lng
        )}`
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

        Report ID: ${esc(r.id)}<br>

        Location: ${esc(r.address)}<br>

        Reported by: ${esc(r.reporter)}<br>

        Reported: ${dateText(r.createdAt)}

        ${r.rescuer
          ? `<br>Volunteer: ${esc(r.rescuer)}`
          : ""
        }

        ${r.acceptedAt
          ? `<br>Accepted: ${dateText(r.acceptedAt)}`
          : ""
        }

        ${r.reachedAt
          ? `<br>Reached: ${dateText(r.reachedAt)}`
          : ""
        }

        ${r.handoverPlace
          ? `<br>Handover centre: ${esc(r.handoverPlace)}`
          : ""
        }

        ${r.handoverDetails
          ? `<br>Handover details: ${esc(r.handoverDetails)}`
          : ""
        }

        ${r.verifiedAt
          ? `<br>Verified: ${dateText(r.verifiedAt)} by ${esc(r.verifiedBy)}`
          : ""
        }

      </div>

      ${mapLink
        ? `<p>
            <a href="${mapLink}" target="_blank" rel="noopener">
              Open location in Maps ↗
            </a>
          </p>`
        : ""
      }

      ${r.photo
        ? `<img class="issue-photo"
            src="${r.photo}"
            alt="Issue report photo">`
        : ""
      }

      ${r.handoverPhoto
        ? `<p class="hint"><b>Handover proof photo</b></p>
           <img class="issue-photo"
             src="${r.handoverPhoto}"
             alt="Rescue handover proof">`
        : ""
      }

      ${r.completionNote
        ? `<p class="hint">
            Rescue note: ${esc(r.completionNote)}
           </p>`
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

        ${canAccept
          ? actionButton(
              "accept",
              r.id,
              "Accept · I'm going"
            )
          : ""
        }

        ${canReach
          ? actionButton(
              "reach",
              r.id,
              "I have reached"
            )
          : ""
        }

        ${canHandover
          ? actionButton(
              "handover",
              r.id,
              "Hospital / rescue handover"
            )
          : ""
        }

        ${canVerify
          ? actionButton(
              "verify",
              r.id,
              "Verify & award credits"
            )
          : ""
        }

        ${canVerify
          ? actionButton(
              "reject",
              r.id,
              "Return for review",
              "soft"
            )
          : ""
        }

      </div>

    </article>
  `;
}

// DASHBOARD AND CREDIT DISPLAY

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

          <small>
            ${esc(r.type)} · ${esc(r.address)}
          </small>
        </div>

        <span class="status ${
          r.status === "Completed" ? "done" : ""
        }">
          ${esc(r.status)}
        </span>

      </div>
    `).join("") ||
    '<p class="muted">No reports yet. Be the first to report an issue.</p>';

  $("openIssues").innerHTML =
    open.map(issueCard).join("") ||
    '<div class="panel"><p class="muted">There are no incomplete issues right now.</p></div>';

  $("completedIssues").innerHTML =
    done.map(issueCard).join("") ||
    '<div class="panel"><p class="muted">Verified completed issues will appear here.</p></div>';

  // CREDIT BALANCE

  $("creditBalance").textContent =
    getPoints(currentUser.name);

  // CREDIT HISTORY

  $("creditHistory").innerHTML =
    myCredits(currentUser.name).map(r => {

      const rows = [];

      if (r.rescuer === currentUser.name) {
        rows.push(`
          <div class="mini-issue">

            <div>
              <strong>Verified rescue · ${esc(r.id)}</strong>

              <small>
                ${esc(r.title)} · ${dateText(r.verifiedAt)}
              </small>
            </div>

            <b>+${config.rescuePoints} pts</b>

          </div>
        `);
      }

      if (r.reporter === currentUser.name) {
        rows.push(`
          <div class="mini-issue">

            <div>
              <strong>Verified report · ${esc(r.id)}</strong>

              <small>
                ${esc(r.title)} · ${dateText(r.verifiedAt)}
              </small>
            </div>

            <b>+${config.reporterPoints} pts</b>

          </div>
        `);
      }

      return rows.join("");

    }).join("") ||
    '<p class="muted">Verified credit activity will appear here.</p>';

  // GOVERNMENT STAFF VERIFICATION

  if (isStaff()) {
    $("staffQueue").innerHTML =
      reports
        .filter(r => r.status === "Awaiting verification")
        .map(issueCard)
        .join("") ||
      '<div class="panel"><p class="muted">No rescue claims waiting for verification.</p></div>';
  }
}

// IMAGE READER

function readImage(file, maxBytes = 1200000) {
  return new Promise((resolve, reject) => {

    if (!file || !file.type.startsWith("image/")) {
      return reject(new Error("Choose an image file."));
    }

    if (file.size > maxBytes) {
      return reject(
        new Error("Please choose an image smaller than 1.2 MB for this demo.")
      );
    }

    const reader = new FileReader();

    reader.onload = () => resolve(reader.result);

    reader.onerror = () =>
      reject(new Error("Could not read the image."));

    reader.readAsDataURL(file);
  });
}

// HOSPITAL / BLUE CROSS HANDOVER

async function submitHandover(r) {

  const place = prompt(
    r.type === "Human"
      ? "Enter hospital / medical centre name:"
      : "Enter veterinary hospital / animal rescue centre name:"
  );

  if (place === null) return;

  if (!place.trim()) {
    alert("Please enter the handover centre name.");
    return;
  }

  const details = prompt(
    "Briefly describe the handover. Do not include private medical details:"
  );

  if (details === null) return;

  const input = document.createElement("input");

  input.type = "file";
  input.accept = "image/*";

  input.onchange = async () => {

    const file = input.files?.[0];

    if (!file) {
      alert("A handover proof photo is required to submit this demo completion.");
      return;
    }

    try {

      const photo = await readImage(file);

      r.handoverPlace = place.trim().slice(0, 120);

      r.handoverDetails = details.trim().slice(0, 400);

      r.handoverPhoto = photo;

      r.completionNote = details.trim().slice(0, 400);

      r.completedAt = new Date().toISOString();

      // Wait for government staff verification
      r.status = "Awaiting verification";

      save();

      render();

      alert(
        "Handover submitted. The issue will move to Completed only after staff verification."
      );

    } catch (error) {
      alert(error.message);
    }
  };

  input.click();
}

// BUTTON ACTIONS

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

  if (!button) return;

  const r = reports.find(
    x => x.id === button.dataset.id
  );

  if (!r) return;

  const action = button.dataset.action;

  // ACCEPT ISSUE

  if (
    action === "accept" &&
    r.status === "Open" &&
    !isStaff() &&
    r.reporter !== currentUser.name
  ) {

    r.status = "On the way";

    r.rescuer = currentUser.name;

    r.acceptedAt = new Date().toISOString();

  }

  // REACHED LOCATION

  else if (
    action === "reach" &&
    r.status === "On the way" &&
    r.rescuer === currentUser.name &&
    !isStaff()
  ) {

    r.status = "At location";

    r.reachedAt = new Date().toISOString();

  }

  // HOSPITAL / RESCUE CENTRE HANDOVER

  else if (
    action === "handover" &&
    r.status === "At location" &&
    r.rescuer === currentUser.name &&
    !isStaff()
  ) {

    await submitHandover(r);

    return;
  }

  // GOVERNMENT STAFF VERIFICATION

  else if (
    action === "verify" &&
    isStaff() &&
    r.status === "Awaiting verification"
  ) {

    if (!r.handoverPhoto || !r.handoverPlace) {
      alert("Handover details and proof photo are required.");
      return;
    }

    r.status = "Completed";

    r.verified = true;

    r.verifiedBy = currentUser.name;

    r.verifiedAt = new Date().toISOString();

    r.creditAwarded = true;

    alert(
      `Verified! ${config.rescuePoints} demo points awarded to ${r.rescuer}; ${config.reporterPoints} demo points awarded to ${r.reporter}.`
    );

  }

  // RETURN FOR REVIEW

  else if (
    action === "reject" &&
    isStaff() &&
    r.status === "Awaiting verification"
  ) {

    r.status = "At location";

    r.handoverPhoto = "";

    r.handoverPlace = "";

    r.handoverDetails = "";

    r.completionNote =
      "Returned for additional review. Volunteer must submit handover evidence again.";

  }

  else {
    return;
  }

  save();

  render();
});

// LOGIN BUTTON

$("loginBtn").addEventListener("click", login);

$("logoutBtn").addEventListener("click", logout);

$("loginCode").addEventListener("keydown", e => {
  if (e.key === "Enter") login();
});

$("brandHome").addEventListener("click", e => {
  e.preventDefault();

  if (currentUser) {
    showPage("dashboard");
  }
});

// GPS LOCATION

$("locationBtn").addEventListener("click", () => {

  if (!navigator.geolocation) {
    alert("Geolocation is not supported by this browser.");
    return;
  }

  $("locationBtn").disabled = true;

  $("locationBtn").textContent = "Finding location…";

  navigator.geolocation.getCurrentPosition(

    position => {

      $("coordinates").value =
        `${position.coords.latitude.toFixed(6)}, ${position.coords.longitude.toFixed(6)}`;

      $("coordinates").dataset.lat =
        position.coords.latitude;

      $("coordinates").dataset.lng =
        position.coords.longitude;

      $("locationBtn").disabled = false;

      $("locationBtn").textContent =
        "✓ Location captured";
    },

    () => {

      alert(
        "Could not get location. Check browser permission or enter a landmark."
      );

      $("locationBtn").disabled = false;

      $("locationBtn").textContent =
        "◎ Share my location";
    },

    {
      enableHighAccuracy: true,
      timeout: 12000
    }

  );
});

// REPORT PHOTO PREVIEW

$("issuePhoto").addEventListener("change", async () => {

  const file = $("issuePhoto").files[0];

  $("photoPreview").innerHTML = "";

  if (!file) return;

  try {

    const src = await readImage(file, 1200000);

    $("photoPreview").innerHTML =
      `<img src="${src}" alt="Selected photo preview">`;

  } catch (error) {

    alert(error.message);

    $("issuePhoto").value = "";
  }
});

// SUBMIT NEW REPORT

$("reportForm").addEventListener("submit", async e => {

  e.preventDefault();

  if (!currentUser) return;

  const coords = $("coordinates").value.split(",");

  let photo = "";

  const img = $("photoPreview").querySelector("img");

  if (img) {
    photo = img.src;
  }

  createReport({

    type: $("issueType").value,

    urgency: $("urgency").value,

    title: $("issueTitle").value.trim(),

    description: $("issueDescription").value.trim(),

    address: $("issueAddress").value.trim(),

    phone: $("issuePhone").value.trim(),

    lat: coords.length === 2 ? Number(coords[0]) : null,

    lng: coords.length === 2 ? Number(coords[1]) : null,

    photo

  });

  $("reportForm").reset();

  $("coordinates").value = "";

  $("photoPreview").innerHTML = "";

  $("reportMessage").textContent =
    "Your demo report has been submitted successfully.";

  render();

  showPage("open");
});

// START APPLICATION

load();

loadConfig();
