const FT_KEYS = {
    theme: "ft_theme_mode",
    className: "ft_class_view",
    studentName: "ft_student_name"
};

let ftDomReady = false;
let ftDbReady = Boolean(window.neon);

function escapeHtml(str) {
    return String(str ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function isSafeUrl(url) {
    const parsed = new URL(String(url || ""), window.location.origin);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
}

// --- Day / Night Theme ---
function initDayNightTheme() {
    const saved = localStorage.getItem(FT_KEYS.theme) || "night";
    applyDayNightTheme(saved);
}

function applyDayNightTheme(mode) {
    const isDay = mode === "day";
    document.body.classList.toggle("theme-day", isDay);
    localStorage.setItem(FT_KEYS.theme, isDay ? "day" : "night");
    const btn = document.getElementById("theme-toggle-btn");
    if (btn) btn.textContent = isDay ? "🌙 Night" : "☀️ Day";
}

function toggleDayNightTheme() {
    const current = localStorage.getItem(FT_KEYS.theme) || "night";
    applyDayNightTheme(current === "day" ? "night" : "day");
}

// --- Right-Corner Menu ---
function toggleRightMenu() {
    document.getElementById("right-corner-menu")?.classList.toggle("hidden");
}

function closeRightMenu() {
    document.getElementById("right-corner-menu")?.classList.add("hidden");
}

async function navigateAndCloseMenu(target) {
    closeRightMenu();
    await navigateTo(target);
}

document.addEventListener("click", (e) => {
    const menu = document.getElementById("right-corner-menu");
    const btn = document.getElementById("menu-drawer-btn");
    if (!menu || !btn || menu.classList.contains("hidden")) return;
    if (!menu.contains(e.target) && !btn.contains(e.target)) {
        menu.classList.add("hidden");
    }
});

// --- Class & Student Name Cache ---
function getActiveClassView() {
    return localStorage.getItem(FT_KEYS.className) || "All";
}

function syncClassChips() {
    const active = getActiveClassView();
    document.querySelectorAll(".class-chip").forEach(el => {
        el.classList.toggle("active", el.dataset.class === active);
    });
}

function selectStudentClass(cls) {
    const allowed = ["All", "8th", "9th", "10th", "11th", "12th"];
    localStorage.setItem(FT_KEYS.className, allowed.includes(cls) ? cls : "All");
    syncClassChips();

    if (typeof onClassViewChanged === "function") {
        onClassViewChanged(getActiveClassView());
    }
}

function getSavedStudentName() {
    return (localStorage.getItem(FT_KEYS.studentName) || "").trim();
}

function saveStudentName(name) {
    const clean = String(name || "").trim();
    if (clean) localStorage.setItem(FT_KEYS.studentName, clean);
}

// --- In-Page Admin Login ---
function renderInPageAdminLogin(errorMsg = "") {
    const app = document.getElementById("app");
    if (!app) return;

    app.innerHTML = `
        <div class="max-w-md mx-auto panel-card p-7 rounded-3xl space-y-4 anim-enter">
            <h2 class="text-xl font-extrabold">Admin Sign In</h2>
            <p class="text-xs text-[var(--text-muted)]">Enter your faculty PIN to manage materials, folders, tests, and quizzes.</p>
            ${errorMsg ? `<p class="text-xs font-semibold text-rose-400">${escapeHtml(errorMsg)}</p>` : ""}
            <form onsubmit="submitInPageAdminLogin(event)" class="space-y-3">
                <input type="password" id="inline-admin-pin" placeholder="Faculty PIN" required
                       class="w-full px-4 py-3 rounded-2xl text-sm bg-[var(--surface-solid)] border border-[var(--border-subtle)] focus:outline-none">
                <button type="submit" class="w-full py-3 rounded-2xl text-sm btn-warm">Unlock Admin Console</button>
            </form>
        </div>
    `;
}

async function submitInPageAdminLogin(e) {
    e.preventDefault();
    const pin = (document.getElementById("inline-admin-pin")?.value || "").trim();
    if (!pin) return;

    try {
        await verifyAdminPinOnServer(pin);
        window.location.hash = "#ftadmin";
        await loadPage("admin");
    } catch (err) {
        if (typeof setSessionAdminPin === "function") setSessionAdminPin("");
        renderInPageAdminLogin(err?.message || "Invalid PIN");
    }
}

// --- Router ---
async function navigateTo(route) {
    if (route === "ftadmin") {
        window.location.hash = "#ftadmin";
        await handleRoute();
        return;
    }
    window.location.hash = `#${route}`;
    await loadPage(route);
}

async function loadPage(pageName) {
    const app = document.getElementById("app");
    if (!app) return;

    const res = await fetch(`pages/${pageName}.html`);
    if (!res.ok) throw new Error(`Failed to load pages/${pageName}.html`);
    app.innerHTML = await res.text();
    app.classList.remove("anim-enter");
    void app.offsetWidth;
    app.classList.add("anim-enter");
    syncClassChips();

    if (pageName === "home" && typeof initInteractiveHome === "function") initInteractiveHome();
    if (pageName === "material" && typeof initMaterialsPage === "function") await initMaterialsPage();
    if (pageName === "quiz" && typeof initQuizzesPage === "function") await initQuizzesPage();
    if (pageName === "test" && typeof initTestsPage === "function") await initTestsPage();
    if (pageName === "admin" && typeof initAdminWorkspace === "function") await initAdminWorkspace();
}

async function handleRoute() {
    const raw = (window.location.hash || "#home").replace(/^#/, "");

    if (raw === "ftadmin") {
        const hasPin = Boolean(sessionStorage.getItem("ft_admin_pin"));
        if (!hasPin) {
            renderInPageAdminLogin("");
            return;
        }
        await loadPage("admin");
        return;
    }

    if (raw.startsWith("quiz-")) {
        const qid = Number(raw.replace("quiz-", ""));
        await loadPage("quiz");
        if (qid && typeof openSingleQuiz === "function") await openSingleQuiz(qid);
        return;
    }

    const valid = ["home", "material", "quiz", "test", "admin"];
    await loadPage(valid.includes(raw) ? raw : "home");
}

function tryBootCore() {
    if (ftDomReady && ftDbReady) {
        syncClassChips();
        handleRoute();
    }
}

window.addEventListener("DOMContentLoaded", () => {
    ftDomReady = true;
    initDayNightTheme();
    tryBootCore();
});

window.addEventListener("neonReady", () => {
    ftDbReady = true;
    tryBootCore();
});

window.addEventListener("hashchange", () => {
    if (ftDbReady) handleRoute();
});
