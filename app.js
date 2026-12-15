
const $ = id => document.getElementById(id);

const STORE = "humanity_rescue_demo_v1";

let currentUser = null;
let reports = [];

let config = {
    rescuePoints: 100,
    reporterPoints: 20
};

// ------------------------------
// STORAGE
// ------------------------------

function loadReports() {
    try {
        reports = JSON.parse(
            localStorage.getItem(STORE) || "[]"
        );
    } catch {
        reports = [];
    }
}

function saveReports() {
    try {
        localStorage.setItem(
            STORE,
            JSON.stringify(reports)
        );
    } catch {
        alert("Storage full. Please use smaller photos.");
    }
}

function escapeHTML(value = "") {
    return String(value).replace(/[&<>"']/g, c => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    }[c]));
}

function isStaff() {
    return currentUser?.role === "staff";
}

function pointsFor(user) {
    return reports.reduce((total, r) => {
        if (!r.verified) return total;

        if (r.reporter === user) {
            total += config.reporterPoints;
        }

        if (r.rescuer === user) {
            total += config.rescuePoints;
        }

        return total;
    }, 0);
}

// ------------------------------
// LOGIN
// ------------------------------

function login() {
    const role = $("loginRole").value;
    const name = $("loginName").value.trim();
    const code = $("loginCode").value;

    const valid =
        (role === "citizen" && code === "HELP123") ||
        (role === "staff" && code === "STAFF123");

    if (!name || !valid) {
        $("loginError").textContent =
            "Invalid name or access code.";
        return;
    }

    currentUser = { name, role };

    $("loginView").classList.add("hidden");
    $("appView").classList.remove("hidden");
    $("logoutBtn").classList.remove("hidden");

    document.body.classList.toggle(
        "staff-mode",
        role === "staff"
    );

    $("roleLabel").textContent =
        role === "staff"
            ? "GOVERNMENT STAFF DEMO"
            : "CITIZEN / VOLUNTEER";

    $("welcomeTitle").textContent =
        `Welcome, ${name}`;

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

// ------------------------------
// NAVIGATION
// ------------------------------

function showPage(page) {
    document.querySelectorAll(".page").forEach(p => {
        p.classList.add("hidden");
    });

    const selected = $("page-" + page);

    if (selected) {
        selected.classList.remove("hidden");
    }

    document.querySelectorAll(".tab").forEach(tab => {
        tab.classList.toggle(
            "active",
            tab.dataset.page === page
        );
    });

    render();
}

// ------------------------------
// CREATE REPORT
// ------------------------------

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

        completedAt: null,

        handoverPlace: "",

        handoverDetails: "",

        handoverPhoto: null,

        verified: false
    };

    reports.unshift(report);

    saveReports();

    return report;
}

// ------------------------------
// RESCUE STATUS
// ------------------------------

function getStatusText(status) {
    const statuses = {
        "Open": "Waiting for volunteer",
        "Accepted": "Responder on the way",
        "On the way": "Responder on the way",
        "At location": "Volunteer reached location",
        "Awaiting verification": "Waiting for staff verification",
        "Completed": "Rescue completed"
    };

    return statuses[status] || status;
}

// ------------------------------
// ISSUE CARD
// ------------------------------

function issueCard(r) {
    const canAccept =
        !isStaff() &&
        r.status === "Open" &&
        r.reporter !== currentUser.name;

    const canReach =
        !isStaff() &&
        ["Accepted", "On the way"].includes(r.status) &&
        r.rescuer === currentUser.name;

    const canComplete =
        !isStaff() &&
        r.status === "At location" &&
        r.rescuer === currentUser.name;

    const canVerify =
        isStaff() &&
        r.status === "Awaiting verification";

    const mapLink =
        r.lat && r.lng
            ? `https://www.google.com/maps?q=${r.lat},${r.lng}`
            : "";

    return `
    <article class="issue-card">

        <span class="status ${
            r.status === "Completed" ? "done" : ""
        }">
            ${escapeHTML(getStatusText(r.status))}
        </span>

        <span class="status">
            ${escapeHTML(r.type)}
            · ${escapeHTML(r.urgency)}
        </span>

        <h3>${escapeHTML(r.title)}</h3>

        <p class="issue-desc">
            ${escapeHTML(r.description)}
        </p>

        <div class="issue-meta">
            Report ID: ${escapeHTML(r.id)}<br>
            Location: ${escapeHTML(r.address)}<br>
            Reporter: ${escapeHTML(r.reporter)}<br>
            Responder: ${escapeHTML(r.rescuer || "Not accepted")}<br>
            Reported: ${new Date(r.createdAt).toLocaleString()}
        </div>

        ${mapLink ? `
            <p>
                <a href="${mapLink}"
                   target="_blank"
                   rel="noopener">
                   📍 Open incident location in Google Maps
                </a>
            </p>
        ` : ""}

        ${r.photo ? `
            <p><b>Incident photo</b></p>
            <img class="issue-photo"
                 src="${r.photo}"
                 alt="Incident photo">
        ` : ""}

        ${r.acceptedAt ? `
            <p class="hint">
                Accepted: ${new Date(r.acceptedAt).toLocaleString()}
            </p>
        ` : ""}

        ${r.reachedAt ? `
            <p class="hint">
                Reached location: ${new Date(r.reachedAt).toLocaleString()}
            </p>
        ` : ""}

        ${r.handoverPlace ? `
            <div class="panel">
                <b>Hospital / Blue Cross handover</b>
                <p>${escapeHTML(r.handoverPlace)}</p>
                <p>${escapeHTML(r.handoverDetails || "")}</p>

                ${r.handoverPhoto ? `
                    <img class="issue-photo"
                         src="${r.handoverPhoto}"
                         alt="Handover proof">
                ` : ""}
            </div>
        ` : ""}

        <div class="issue-actions">

            ${canAccept ? `
                <button class="btn btn-primary"
                    data-action="accept"
                    data-id="${r.id}">
                    ✓ Accept & I'm Going
                </button>
            ` : ""}

            ${canReach ? `
                <button class="btn btn-primary"
                    data-action="reach"
                    data-id="${r.id}">
                    📍 I Have Reached Location
                </button>
            ` : ""}

            ${canComplete ? `
                <button class="btn btn-primary"
                    data-action="complete"
                    data-id="${r.id}">
                    🏥 Complete Hospital Handover
                </button>
            ` : ""}

            ${canVerify ? `
                <button class="btn btn-primary"
                    data-action="verify"
                    data-id="${r.id}">
                    ✓ Verify & Complete
                </button>

                <button class="btn btn-secondary"
                    data-action="reject"
                    data-id="${r.id}">
                    Return for Review
                </button>
            ` : ""}

        </div>

    </article>
    `;
}

// ------------------------------
// COMPLETE RESCUE WITH PHOTO
// ------------------------------

function completeRescue(report) {

    if (
        report.status !== "At location" ||
        report.rescuer !== currentUser.name
    ) {
        alert("You must reach the incident location first.");
        return;
    }

    const destination = prompt(
        "Enter Hospital / Blue Cross name:"
    );

    if (!destination || !destination.trim()) {
        alert("Please enter the handover destination.");
        return;
    }

    const details = prompt(
        "Enter handover details:"
    );

    if (details === null) return;

    const upload = document.createElement("input");

    upload.type = "file";
    upload.accept = "image/*";

    upload.onchange = () => {

        const file = upload.files[0];

        if (!file) return;

        if (!file.type.startsWith("image/")) {
            alert("Please select a valid image.");
            return;
        }

        if (file.size > 2 * 1024 * 1024) {
            alert("Please select an image below 2 MB.");
            return;
        }

        const reader = new FileReader();

        reader.onload = () => {

            report.handoverPlace = destination.trim();

            report.handoverDetails =
                (details || "").trim();

            report.handoverPhoto = reader.result;

            report.status = "Awaiting verification";

            report.completedAt = new Date().toISOString();

            saveReports();

            render();

            alert(
                "Handover submitted successfully! Waiting for government staff verification."
            );
        };

        reader.readAsDataURL(file);
    };

    upload.click();
}

// ------------------------------
// UPDATE DASHBOARD
// ------------------------------

function render() {

    if (!currentUser) return;

    const openReports = reports.filter(r =>
        r.status !== "Completed"
    );

    const completedReports = reports.filter(
        r => r.status === "Completed"
    );

    $("openCount").textContent = openReports.length;

    $("statOpen").textContent = openReports.length;

    $("statDone").textContent =
        completedReports.length;

    $("statHuman").textContent =
        completedReports.filter(
            r => r.type === "Human"
        ).length;

    $("statAnimal").textContent =
        completedReports.filter(
            r => r.type === "Animal"
        ).length;

    // Recent activity

    $("recentReports").innerHTML =
        reports.slice(0, 4).map(r => `
            <div class="mini-issue">
                <div>
                    <strong>${escapeHTML(r.title)}</strong>
                    <small>
                        ${escapeHTML(r.type)}
                        · ${escapeHTML(r.address)}
                    </small>
                </div>
                <span class="status">
                    ${escapeHTML(getStatusText(r.status))}
                </span>
            </div>
        `).join("") ||
        '<p class="muted">No reports available.</p>';

    // Incomplete reports

    $("openIssues").innerHTML =
        openReports.map(issueCard).join("") ||
        '<div class="panel"><p>No incomplete issues.</p></div>';

    // Completed reports

    $("completedIssues").innerHTML =
        completedReports.map(issueCard).join("") ||
        '<div class="panel"><p>No completed issues.</p></div>';

    // Credits

    $("creditBalance").textContent =
        pointsFor(currentUser.name);

    const history = reports.filter(r =>
        r.verified &&
        (
            r.reporter === currentUser.name ||
            r.rescuer === currentUser.name
        )
    );

    $("creditHistory").innerHTML =
        history.map(r => {

            const isRescuer =
                r.rescuer === currentUser.name;

            const points = isRescuer
                ? config.rescuePoints
                : config.reporterPoints;

            return `
                <div class="mini-issue">
                    <div>
                        <strong>
                            ${isRescuer
                                ? "Verified Rescue"
                                : "Verified Report"}
                        </strong>
                        <small>${escapeHTML(r.title)}</small>
                    </div>
                    <b>+${points} points</b>
                </div>
            `;
        }).join("") ||
        '<p class="muted">No credit history yet.</p>';

    // Staff verification

    if (isStaff()) {

        const pending = reports.filter(
            r => r.status === "Awaiting verification"
        );

        $("staffQueue").innerHTML =
            pending.map(issueCard).join("") ||
            '<div class="panel"><p>No pending verification.</p></div>';
    }
}

// ------------------------------
// BUTTON ACTIONS
// ------------------------------

document.addEventListener("click", event => {

    const tab = event.target.closest("[data-page]");

    if (tab) {
        showPage(tab.dataset.page);
        return;
    }

    const go = event.target.closest("[data-goto]");

    if (go) {
        showPage(go.dataset.goto);
        return;
    }

    const button = event.target.closest("[data-action]");

    if (!button || !currentUser) return;

    const report = reports.find(
        r => r.id === button.dataset.id
    );

    if (!report) return;

    const action = button.dataset.action;

    // STEP 1: ACCEPT ISSUE

    if (
        action === "accept" &&
        report.status === "Open" &&
        !isStaff() &&
        report.reporter !== currentUser.name
    ) {

        report.status = "On the way";

        report.rescuer = currentUser.name;

        report.acceptedAt = new Date().toISOString();

        alert(
            "Issue accepted! Please proceed safely to the reported location."
        );
    }

    // STEP 2: REACH LOCATION

    else if (
        action === "reach" &&
        ["Accepted", "On the way"].includes(report.status) &&
        report.rescuer === currentUser.name
    ) {

        const confirmReach = confirm(
            "Have you actually reached the incident location?"
        );

        if (!confirmReach) return;

        report.status = "At location";

        report.reachedAt = new Date().toISOString();

        alert(
            "Location arrival recorded. Coordinate safe professional assistance and transport."
        );
    }

    // STEP 3: HOSPITAL / BLUE CROSS HANDOVER

    else if (
        action === "complete" &&
        report.status === "At location" &&
        report.rescuer === currentUser.name
    ) {

        completeRescue(report);

        return;
    }

    // STEP 4: GOVERNMENT STAFF VERIFICATION

    else if (
        action === "verify" &&
        isStaff() &&
        report.status === "Awaiting verification"
    ) {

        const confirmed = confirm(
            "Verify the handover evidence and complete this rescue?"
        );

        if (!confirmed) return;

        report.status = "Completed";

        report.verified = true;

        report.verifiedBy = currentUser.name;

        report.verifiedAt = new Date().toISOString();

        alert(
            "Rescue verified! Demo credits have been awarded."
        );
    }

    // RETURN FOR REVIEW

    else if (
        action === "reject" &&
        isStaff() &&
        report.status === "Awaiting verification"
    ) {

        report.status = "At location";

        alert(
            "Report returned for additional handover review."
        );
    }

    saveReports();

    render();
});

// ------------------------------
// GPS LOCATION
// ------------------------------

$("locationBtn").addEventListener("click", () => {

    if (!navigator.geolocation) {
        alert("GPS is not supported by this browser.");
        return;
    }

    $("locationBtn").disabled = true;

    $("locationBtn").textContent = "Finding location...";

    navigator.geolocation.getCurrentPosition(

        position => {

            const lat = position.coords.latitude;

            const lng = position.coords.longitude;

            $("coordinates").value =
                `${lat.toFixed(6)}, ${lng.toFixed(6)}`;

            $("locationBtn").disabled = false;

            $("locationBtn").textContent =
                "Location Captured";
        },

        () => {

            alert("Unable to capture GPS location.");

            $("locationBtn").disabled = false;

            $("locationBtn").textContent =
                "Share My Location";
        },

        {
            enableHighAccuracy: true,
            timeout: 12000
        }
    );
});

// ------------------------------
// INCIDENT PHOTO
// ------------------------------

$("issuePhoto").addEventListener("change", () => {

    const file = $("issuePhoto").files[0];

    $("photoPreview").innerHTML = "";

    if (!file) return;

    if (!file.type.startsWith("image/")) {
        alert("Select an image file.");
        return;
    }

    if (file.size > 2 * 1024 * 1024) {
        alert("Image must be below 2 MB.");
        $("issuePhoto").value = "";
        return;
    }

    const reader = new FileReader();

    reader.onload = () => {

        $("photoPreview").innerHTML = `
            <img src="${reader.result}"
                 alt="Incident preview">
        `;
    };

    reader.readAsDataURL(file);
});

// ------------------------------
// SUBMIT INCIDENT
// ------------------------------

$("reportForm").addEventListener("submit", event => {

    event.preventDefault();

    if (!currentUser) return;

    const coords = $("coordinates").value.split(",");

    const image = $("photoPreview").querySelector("img");

    createReport({

        type: $("issueType").value,

        urgency: $("urgency").value,

        title: $("issueTitle").value.trim(),

        description: $("issueDescription").value.trim(),

        address: $("issueAddress").value.trim(),

        phone: $("issuePhone").value.trim(),

        lat: coords.length === 2
            ? Number(coords[0])
            : null,

        lng: coords.length === 2
            ? Number(coords[1])
            : null,

        photo: image ? image.src : null

    });

    $("reportForm").reset();

    $("coordinates").value = "";

    $("photoPreview").innerHTML = "";

    $("reportMessage").textContent =
        "Report submitted successfully!";

    showPage("open");
});

// ------------------------------
// LOAD CONFIGURATION
// ------------------------------

async function loadConfig() {

    try {

        const response = await fetch("data.json");

        if (response.ok) {
            config = await response.json();
        }

    } catch (error) {

        console.log("Using default demo settings.");
    }
}

// ------------------------------
// START APPLICATION
// ------------------------------

$("loginBtn").addEventListener("click", login);

$("logoutBtn").addEventListener("click", logout);

$("loginCode").addEventListener("keydown", event => {
    if (event.key === "Enter") login();
});

$("brandHome").addEventListener("click", event => {
    event.preventDefault();

    if (currentUser) showPage("dashboard");
});

loadReports();

loadConfig();
