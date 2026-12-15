
const $ = (id) => document.getElementById(id);

const STORE = "humanity_rescue_demo_v1";

let currentUser = null;
let reports = [];

let config = {
    rescuePoints: 100,
    reporterPoints: 20
};

// Escape HTML to protect displayed user content
const escapeHTML = (value = "") =>
    String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    }[char]));

// Load saved reports
function loadReports() {
    try {
        reports = JSON.parse(
            localStorage.getItem(STORE) || "[]"
        );
    } catch {
        reports = [];
    }
}

// Save reports
function saveReports() {
    localStorage.setItem(
        STORE,
        JSON.stringify(reports)
    );
}

// Login role
function isStaff() {
    return currentUser?.role === "staff";
}

// Calculate verified credits
function pointsFor(user) {
    return reports.reduce((total, report) => {
        if (!report.verified) return total;

        if (report.reporter === user) {
            total += config.reporterPoints;
        }

        if (report.rescuer === user) {
            total += config.rescuePoints;
        }

        return total;
    }, 0);
}

// Date formatting
function formatDate(date) {
    return new Date(date).toLocaleString();
}

// Login system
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

    currentUser = {
        name: name,
        role: role
    };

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

// Logout
function logout() {

    currentUser = null;

    $("appView").classList.add("hidden");
    $("loginView").classList.remove("hidden");
    $("logoutBtn").classList.add("hidden");

    document.body.classList.remove("staff-mode");

    $("loginCode").value = "";
}

// Navigation
function showPage(page) {

    document.querySelectorAll(".page")
        .forEach(element =>
            element.classList.add("hidden")
        );

    const selected = $("page-" + page);

    if (selected) {
        selected.classList.remove("hidden");
    }

    document.querySelectorAll(".tab")
        .forEach(tab => {
            tab.classList.toggle(
                "active",
                tab.dataset.page === page
            );
        });

    render();
}

// Create emergency report
function createReport(data) {

    const report = {

        id: "HUM-" +
            Date.now().toString(36).toUpperCase(),

        ...data,

        reporter: currentUser.name,

        createdAt: new Date().toISOString(),

        status: "Open",

        rescuer: null,

        completedAt: null,

        verified: false
    };

    reports.unshift(report);

    saveReports();

    return report;
}

// Generate issue cards
function issueCard(report) {

    const canAccept =
        !isStaff() &&
        report.status === "Open" &&
        report.reporter !== currentUser.name;

    const canComplete =
        report.status === "Accepted" &&
        report.rescuer === currentUser.name;

    const canVerify =
        isStaff() &&
        report.status === "Awaiting verification";

    const mapLink =
        report.lat && report.lng
            ? `https://www.google.com/maps?q=${report.lat},${report.lng}`
            : "";

    return `
    <article class="issue-card">

        <span class="status ${
            report.status === "Completed" ? "done" : ""
        }">
            ${escapeHTML(report.status)}
        </span>

        <span class="status">
            ${escapeHTML(report.type)}
            · ${escapeHTML(report.urgency)}
        </span>

        <h3>${escapeHTML(report.title)}</h3>

        <p class="issue-desc">
            ${escapeHTML(report.description)}
        </p>

        <div class="issue-meta">

            Report ID: ${escapeHTML(report.id)}<br>

            Location: ${escapeHTML(report.address)}<br>

            Reported by: ${escapeHTML(report.reporter)}<br>

            Date: ${formatDate(report.createdAt)}

            ${report.rescuer
                ? `<br>Responder: ${escapeHTML(report.rescuer)}`
                : ""
            }

        </div>

        ${mapLink
            ? `<p><a href="${mapLink}"
                target="_blank"
                rel="noopener">
                View location on Google Maps
               </a></p>`
            : ""
        }

        ${report.photo
            ? `<img class="issue-photo"
                src="${report.photo}"
                alt="Issue photo">`
            : ""
        }

        ${report.status === "Awaiting verification"
            ? `<p class="hint">
                Completion note:
                ${escapeHTML(report.completionNote || "")}
               </p>`
            : ""
        }

        <div class="issue-actions">

            ${canAccept
                ? `<button class="btn btn-primary"
                    data-action="accept"
                    data-id="${report.id}">
                    Accept Issue
                   </button>`
                : ""
            }

            ${canComplete
                ? `<button class="btn btn-primary"
                    data-action="complete"
                    data-id="${report.id}">
                    Complete Rescue
                   </button>`
                : ""
            }

            ${canVerify
                ? `<button class="btn btn-primary"
                    data-action="verify"
                    data-id="${report.id}">
                    Verify Rescue
                   </button>

                   <button class="btn btn-secondary"
                    data-action="reject"
                    data-id="${report.id}">
                    Return for Review
                   </button>`
                : ""
            }

        </div>

    </article>
    `;
}

// Update dashboard
function render() {

    if (!currentUser) return;

    const openReports = reports.filter(report =>
        ["Open", "Accepted", "Awaiting verification"]
            .includes(report.status)
    );

    const completedReports = reports.filter(
        report => report.status === "Completed"
    );

    $("openCount").textContent = openReports.length;

    $("statOpen").textContent = openReports.length;

    $("statDone").textContent =
        completedReports.length;

    $("statHuman").textContent =
        completedReports.filter(
            report => report.type === "Human"
        ).length;

    $("statAnimal").textContent =
        completedReports.filter(
            report => report.type === "Animal"
        ).length;

    // Recent reports
    $("recentReports").innerHTML =
        reports.slice(0, 4).map(report => `
            <div class="mini-issue">

                <div>
                    <strong>
                        ${escapeHTML(report.title)}
                    </strong>

                    <small>
                        ${escapeHTML(report.type)}
                        · ${escapeHTML(report.address)}
                    </small>
                </div>

                <span class="status">
                    ${escapeHTML(report.status)}
                </span>

            </div>
        `).join("") ||
        '<p class="muted">No reports available.</p>';

    // Incomplete issues
    $("openIssues").innerHTML =
        openReports.map(issueCard).join("") ||
        '<div class="panel"><p>No incomplete issues.</p></div>';

    // Completed issues
    $("completedIssues").innerHTML =
        completedReports.map(issueCard).join("") ||
        '<div class="panel"><p>No completed issues.</p></div>';

    // Credits
    $("creditBalance").textContent =
        pointsFor(currentUser.name);

    const history = reports.filter(report =>
        report.verified &&
        (
            report.reporter === currentUser.name ||
            report.rescuer === currentUser.name
        )
    );

    $("creditHistory").innerHTML =
        history.map(report => {

            const isRescuer =
                report.rescuer === currentUser.name;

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

                        <small>
                            ${escapeHTML(report.title)}
                        </small>
                    </div>

                    <b>+${points} points</b>

                </div>
            `;
        }).join("") ||
        '<p class="muted">No credit history yet.</p>';

    // Government staff verification queue
    if (isStaff()) {

        const pending = reports.filter(
            report =>
                report.status === "Awaiting verification"
        );

        $("staffQueue").innerHTML =
            pending.map(issueCard).join("") ||
            '<div class="panel"><p>No pending verification.</p></div>';
    }
}

// Handle buttons and navigation
document.addEventListener("click", event => {

    const tab = event.target.closest("[data-page]");

    if (tab) {
        showPage(tab.dataset.page);
        return;
    }

    const navigation = event.target.closest("[data-goto]");

    if (navigation) {
        showPage(navigation.dataset.goto);
        return;
    }

    const button = event.target.closest("[data-action]");

    if (!button) return;

    const report = reports.find(
        item => item.id === button.dataset.id
    );

    if (!report) return;

    const action = button.dataset.action;

    // Accept rescue
    if (
        action === "accept" &&
        report.status === "Open" &&
        !isStaff() &&
        report.reporter !== currentUser.name
    ) {

        report.status = "Accepted";
        report.rescuer = currentUser.name;
    }

    // Complete rescue
    else if (
        action === "complete" &&
        report.status === "Accepted" &&
        report.rescuer === currentUser.name
    ) {

        const note = prompt(
            "Describe the assistance provided:"
        );

        if (note === null) return;

        report.completionNote = note.slice(0, 400);

        report.status = "Awaiting verification";

        report.completedAt = new Date().toISOString();
    }

    // Staff verifies rescue
    else if (
        action === "verify" &&
        isStaff() &&
        report.status === "Awaiting verification"
    ) {

        report.status = "Completed";

        report.verified = true;

        report.verifiedBy = currentUser.name;

        report.verifiedAt = new Date().toISOString();
    }

    // Return for review
    else if (
        action === "reject" &&
        isStaff() &&
        report.status === "Awaiting verification"
    ) {

        report.status = "Accepted";

        report.completionNote =
            "Returned for additional review";
    }

    saveReports();

    render();
});

// Login and logout events
$("loginBtn").addEventListener("click", login);

$("logoutBtn").addEventListener("click", logout);

$("loginCode").addEventListener("keydown", event => {

    if (event.key === "Enter") {
        login();
    }
});

// Home navigation
$("brandHome").addEventListener("click", event => {

    event.preventDefault();

    if (currentUser) {
        showPage("dashboard");
    }
});

// GPS location
$("locationBtn").addEventListener("click", () => {

    if (!navigator.geolocation) {
        alert("Location is not supported.");
        return;
    }

    $("locationBtn").disabled = true;

    $("locationBtn").textContent = "Finding location...";

    navigator.geolocation.getCurrentPosition(

        position => {

            const latitude =
                position.coords.latitude;

            const longitude =
                position.coords.longitude;

            $("coordinates").value =
                `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;

            $("locationBtn").disabled = false;

            $("locationBtn").textContent =
                "Location Captured";
        },

        () => {

            alert(
                "Unable to get location. Please allow location access."
            );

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

// Image preview
$("issuePhoto").addEventListener("change", () => {

    const file = $("issuePhoto").files[0];

    $("photoPreview").innerHTML = "";

    if (!file) return;

    if (!file.type.startsWith("image/")) {
        alert("Please select an image.");
        return;
    }

    if (file.size > 2 * 1024 * 1024) {
        alert("Image must be smaller than 2 MB.");
        $("issuePhoto").value = "";
        return;
    }

    const reader = new FileReader();

    reader.onload = () => {

        $("photoPreview").innerHTML = `
            <img src="${reader.result}"
                 alt="Selected image preview">
        `;
    };

    reader.readAsDataURL(file);
});

// Submit new emergency report
$("reportForm").addEventListener("submit", event => {

    event.preventDefault();

    if (!currentUser) return;

    const coordinateText =
        $("coordinates").value.split(",");

    const photo =
        $("photoPreview").querySelector("img");

    createReport({

        type: $("issueType").value,

        urgency: $("urgency").value,

        title: $("issueTitle").value.trim(),

        description:
            $("issueDescription").value.trim(),

        address: $("issueAddress").value.trim(),

        phone: $("issuePhone").value.trim(),

        lat: coordinateText.length === 2
            ? Number(coordinateText[0])
            : null,

        lng: coordinateText.length === 2
            ? Number(coordinateText[1])
            : null,

        photo: photo ? photo.src : null
    });

    $("reportForm").reset();

    $("coordinates").value = "";

    $("photoPreview").innerHTML = "";

    $("reportMessage").textContent =
        "Your report has been submitted successfully.";

    showPage("open");
});

// Load configuration
async function loadConfig() {

    try {

        const response = await fetch("data.json");

        if (response.ok) {
            config = await response.json();
        }

    } catch (error) {

        console.log(
            "Using default demo credit settings."
        );
    }
}

// Start application
loadReports();

loadConfig();
