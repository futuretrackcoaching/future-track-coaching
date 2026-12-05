const HOME_SPOTLIGHTS = [
    {
        badge: "Interactive Concept Lab",
        title: "Learn Faster. Revise Smarter.",
        desc: "Switch between classes, open study folders, practice timed quizzes, and track test results in one calm workspace.",
        cta: "Explore Study Vault",
        target: "material"
    },
    {
        badge: "Timed Self-Check",
        title: "Sharp Accuracy Under Real Timing",
        desc: "Take quizzes in fullscreen with live seconds and attempt tracking, then review every attempt right below.",
        cta: "Open Quizzes",
        target: "quiz"
    },
    {
        badge: "Test Series & PDFs",
        title: "Schedules & Result PDFs in One Place",
        desc: "Open any test to check syllabus details and read or download result PDFs directly on the page.",
        cta: "View Test Series",
        target: "test"
    }
];

let homeSpotlightIndex = 0;

function initInteractiveHome() {
    renderHomeSpotlight(0);
}

function renderHomeSpotlight(index) {
    homeSpotlightIndex = (index + HOME_SPOTLIGHTS.length) % HOME_SPOTLIGHTS.length;
    const item = HOME_SPOTLIGHTS[homeSpotlightIndex];
    const box = document.getElementById("home-spotlight-card");
    if (!box || !item) return;

    box.innerHTML = `
        <div class="flex flex-col md:flex-row md:items-center justify-between gap-6 anim-enter">
            <div class="space-y-2.5 max-w-2xl">
                <span class="inline-block text-xs font-bold px-3 py-1 rounded-full bg-amber-500/15 text-amber-300 border border-amber-400/30">
                    ${escapeHtml(item.badge)}
                </span>
                <h1 class="text-2xl sm:text-4xl font-extrabold tracking-tight">${escapeHtml(item.title)}</h1>
                <p class="text-sm text-[var(--text-muted)]">${escapeHtml(item.desc)}</p>
                <div class="pt-2 flex flex-wrap gap-2.5">
                    <button type="button" onclick="navigateTo('${item.target}')" class="px-5 py-2.5 rounded-2xl text-xs sm:text-sm btn-warm">
                        ${escapeHtml(item.cta)} →
                    </button>
                    <button type="button" onclick="renderHomeSpotlight(homeSpotlightIndex + 1)" class="px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-semibold border border-[var(--border-subtle)] bg-[var(--surface-solid)] hover:opacity-90 transition">
                        Next Highlight ↻
                    </button>
                </div>
            </div>
            <div class="w-24 h-24 sm:w-28 sm:h-28 rounded-3xl bg-gradient-to-br from-amber-400/25 to-sky-400/20 border border-[var(--border-subtle)] flex items-center justify-center text-4xl anim-float self-start md:self-center">
                🎓
            </div>
        </div>
    `;
}
