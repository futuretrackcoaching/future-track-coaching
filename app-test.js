let testsCache = [];

async function initTestsPage() {
    testsCache = await queryDatabase("SELECT * FROM test_timetables ORDER BY test_date ASC");
    renderTestsList();
}

function onClassViewChanged() {
    if (document.getElementById("tests-grid")) {
        renderTestsList();
    }
}

function renderTestsList() {
    const grid = document.getElementById("tests-grid");
    if (!grid) return;

    const cls = getActiveClassView();
    const list = testsCache.filter(t =>
        cls === "All" || String(t.class_level || "All").toLowerCase() === cls.toLowerCase()
    );

    if (!list.length) {
        grid.innerHTML = `<p class="text-xs text-[var(--text-muted)] col-span-2 text-center py-8">No tests for this class view.</p>`;
        return;
    }

    grid.innerHTML = list.map(t => `
        <div onclick="openTestSheet(${t.id})" class="panel-card p-5 rounded-3xl cursor-pointer space-y-2">
            <div class="flex justify-between items-center text-xs text-[var(--text-muted)]">
                <span>Class ${escapeHtml(t.class_level || "All")} • ${escapeHtml(t.subject)}</span>
                <span>${escapeHtml(new Date(t.test_date).toLocaleDateString("en-IN"))}</span>
            </div>
            <h3 class="text-base font-bold">${escapeHtml(t.test_name)}</h3>
            <p class="text-xs text-[var(--text-muted)] line-clamp-2">${escapeHtml(t.syllabus)}</p>
            <p class="text-xs font-semibold text-amber-400 pt-1">
                ${t.result_pdf_url ? "Result PDF Available — Open" : "Open Details"}
            </p>
        </div>
    `).join("");
}

function openTestSheet(testId) {
    const test = testsCache.find(t => Number(t.id) === Number(testId));
    const grid = document.getElementById("tests-grid");
    if (!test || !grid) return;

    const hasPdf = Boolean(test.result_pdf_url && isSafeUrl(test.result_pdf_url));
    const previewUrl = hasPdf ? toPreviewPdf(test.result_pdf_url) : "";

    grid.innerHTML = `
        <div class="col-span-1 md:col-span-2 panel-card p-6 sm:p-8 rounded-3xl space-y-5 anim-enter">
            <div class="flex justify-between items-start gap-3 border-b border-[var(--border-subtle)] pb-4">
                <div>
                    <p class="text-xs text-[var(--text-muted)]">Class ${escapeHtml(test.class_level || "All")} • ${escapeHtml(test.subject)}</p>
                    <h2 class="text-2xl font-extrabold mt-1">${escapeHtml(test.test_name)}</h2>
                </div>
                <button type="button" onclick="renderTestsList()" class="px-3.5 py-2 rounded-xl text-xs border border-[var(--border-subtle)]">← Back</button>
            </div>
            <p class="text-sm whitespace-pre-line">${escapeHtml(test.syllabus)}</p>
            ${hasPdf ? `
                <div class="space-y-3">
                    <div class="flex justify-between items-center">
                        <span class="text-xs font-bold text-emerald-400">Result PDF</span>
                        <a href="${escapeHtml(test.result_pdf_url)}" target="_blank" rel="noopener noreferrer" download class="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-emerald-600 text-white">Download PDF</a>
                    </div>
                    <div class="w-full h-[68vh] overflow-y-auto rounded-2xl border border-[var(--border-subtle)]">
                        <iframe src="${escapeHtml(previewUrl)}" class="w-full h-full border-0"></iframe>
                    </div>
                    <div class="flex justify-end">
                        <a href="${escapeHtml(test.result_pdf_url)}" target="_blank" rel="noopener noreferrer" download class="px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-600 text-white">Download PDF</a>
                    </div>
                </div>
            ` : `<p class="text-xs text-[var(--text-muted)]">No result PDF uploaded for this test yet.</p>`}
        </div>
    `;
}
