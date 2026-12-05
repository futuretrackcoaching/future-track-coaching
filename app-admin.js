let adminActiveSection = "folders";

async function initAdminWorkspace() {
    switchAdminSection(adminActiveSection);
}

function switchAdminSection(section) {
    adminActiveSection = section;
    ["folders", "quizzes", "tests"].forEach(sec => {
        const panel = document.getElementById(`admin-sec-${sec}`);
        const tab = document.getElementById(`admin-tab-${sec}`);
        if (panel) panel.classList.toggle("hidden", sec !== section);
        if (tab) tab.classList.toggle("btn-warm", sec === section);
    });

    if (section === "folders") renderAdminFoldersPanel();
    if (section === "quizzes") renderAdminQuizzesPanel();
    if (section === "tests") renderAdminTestsPanel();
}

async function renderAdminFoldersPanel() {
    const box = document.getElementById("admin-sec-folders");
    if (!box) return;
    const folders = await queryDatabase("SELECT * FROM material_folders ORDER BY id DESC");

    box.innerHTML = `
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
            <form onsubmit="createMaterialFolderSubmit(event)" class="panel-card p-6 rounded-3xl space-y-3">
                <h3 class="text-base font-extrabold">Create Study Folder</h3>
                <select id="adm-f-class" class="w-full p-3 rounded-2xl text-xs bg-[var(--surface-solid)] border border-[var(--border-subtle)]">
                    <option value="8th">8th</option><option value="9th">9th</option><option value="10th">10th</option>
                    <option value="11th">11th</option><option value="12th" selected>12th</option><option value="All">All</option>
                </select>
                <input type="text" id="adm-f-subj" placeholder="Subject (e.g. Eco, BST, Acc)" required class="w-full p-3 rounded-2xl text-xs bg-[var(--surface-solid)] border border-[var(--border-subtle)]">
                <input type="text" id="adm-f-name" placeholder="Folder Name (e.g. National Income Notes)" required class="w-full p-3 rounded-2xl text-xs bg-[var(--surface-solid)] border border-[var(--border-subtle)]">
                <button type="submit" class="w-full py-2.5 rounded-2xl text-xs btn-warm">Save Folder</button>
            </form>

            <form onsubmit="createMaterialFileSubmit(event)" class="panel-card p-6 rounded-3xl space-y-3">
                <h3 class="text-base font-extrabold">Add PDF into Folder</h3>
                <select id="adm-m-folder" class="w-full p-3 rounded-2xl text-xs bg-[var(--surface-solid)] border border-[var(--border-subtle)]">
                    <option value="">Ungrouped</option>
                    ${folders.map(f => `<option value="${f.id}">${escapeHtml(f.folder_name)} (${escapeHtml(f.class_level)})</option>`).join("")}
                </select>
                <select id="adm-m-class" class="w-full p-3 rounded-2xl text-xs bg-[var(--surface-solid)] border border-[var(--border-subtle)]">
                    <option value="8th">8th</option><option value="9th">9th</option><option value="10th">10th</option>
                    <option value="11th">11th</option><option value="12th" selected>12th</option><option value="All">All</option>
                </select>
                <input type="text" id="adm-m-subj" placeholder="Subject" required class="w-full p-3 rounded-2xl text-xs bg-[var(--surface-solid)] border border-[var(--border-subtle)]">
                <input type="text" id="adm-m-title" placeholder="PDF Title" required class="w-full p-3 rounded-2xl text-xs bg-[var(--surface-solid)] border border-[var(--border-subtle)]">
                <input type="url" id="adm-m-url" placeholder="https://... PDF link" required class="w-full p-3 rounded-2xl text-xs bg-[var(--surface-solid)] border border-[var(--border-subtle)]">
                <button type="submit" class="w-full py-2.5 rounded-2xl text-xs btn-warm">Upload PDF</button>
            </form>
        </div>
    `;
}

async function createMaterialFolderSubmit(e) {
    e.preventDefault();
    await queryDatabase(
        "INSERT INTO material_folders (class_level, subject, folder_name) VALUES ($1, $2, $3)",
        [
            document.getElementById("adm-f-class").value,
            document.getElementById("adm-f-subj").value.trim(),
            document.getElementById("adm-f-name").value.trim()
        ]
    );
    e.target.reset();
    await renderAdminFoldersPanel();
}

async function createMaterialFileSubmit(e) {
    e.preventDefault();
    const rawFolder = document.getElementById("adm-m-folder").value;
    const folderId = rawFolder ? Number(rawFolder) : null;
    const url = document.getElementById("adm-m-url").value.trim();
    if (!isSafeUrl(url)) return alert("Enter a valid http/https PDF URL.");

    await queryDatabase(
        "INSERT INTO study_materials (folder_id, class_level, subject, title, file_url) VALUES ($1, $2, $3, $4, $5)",
        [
            folderId,
            document.getElementById("adm-m-class").value,
            document.getElementById("adm-m-subj").value.trim(),
            document.getElementById("adm-m-title").value.trim(),
            url
        ]
    );
    e.target.reset();
    alert("PDF saved.");
}

async function renderAdminQuizzesPanel() {
    const box = document.getElementById("admin-sec-quizzes");
    if (!box) return;
    const quizzes = await queryDatabase("SELECT id, class_level, subject, title FROM quizzes ORDER BY id DESC");

    box.innerHTML = `
        <div class="space-y-5">
            <form onsubmit="uploadHtmlQuizSubmit(event)" class="panel-card p-6 rounded-3xl space-y-3">
                <h3 class="text-base font-extrabold">Upload HTML Quiz File</h3>
                <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <select id="adm-q-class" class="p-3 rounded-2xl text-xs bg-[var(--surface-solid)] border border-[var(--border-subtle)]">
                        <option value="8th">8th</option><option value="9th">9th</option><option value="10th">10th</option>
                        <option value="11th">11th</option><option value="12th" selected>12th</option><option value="All">All</option>
                    </select>
                    <input type="text" id="adm-q-subj" placeholder="Subject" required class="p-3 rounded-2xl text-xs bg-[var(--surface-solid)] border border-[var(--border-subtle)]">
                    <input type="text" id="adm-q-title" placeholder="Quiz Title" required class="p-3 rounded-2xl text-xs bg-[var(--surface-solid)] border border-[var(--border-subtle)]">
                </div>
                <input type="file" id="adm-q-file" accept=".html,.htm" required class="w-full p-2.5 rounded-2xl text-xs bg-[var(--surface-solid)] border border-[var(--border-subtle)]">
                <button type="submit" class="w-full py-2.5 rounded-2xl text-xs btn-warm">Publish HTML Quiz</button>
            </form>

            <div class="space-y-2">
                ${quizzes.map(q => `
                    <div class="panel-card p-4 rounded-2xl flex flex-wrap justify-between items-center gap-2 text-xs">
                        <div><strong>${escapeHtml(q.title)}</strong> <span class="text-[var(--text-muted)]">(${escapeHtml(q.class_level)} • ${escapeHtml(q.subject)})</span></div>
                        <div class="flex gap-2">
                            <button type="button" onclick="deleteSingleQuiz(${q.id})" class="px-3 py-1 rounded-lg bg-rose-500/20 text-rose-300">Delete</button>
                            <button type="button" onclick="openAttemptsManager(${q.id})" class="px-3 py-1 rounded-lg bg-sky-500/20 text-sky-300">Attempts</button>
                        </div>
                    </div>
                    <div id="adm-attempts-${q.id}" class="hidden pl-3 space-y-1.5 text-xs"></div>
                `).join("")}
            </div>
        </div>
    `;
}

async function uploadHtmlQuizSubmit(e) {
    e.preventDefault();
    const file = document.getElementById("adm-q-file").files?.[0];
    if (!file) return;
    const htmlContent = await file.text();
    await queryDatabase(
        "INSERT INTO quizzes (class_level, subject, title, html_content) VALUES ($1, $2, $3, $4)",
        [
            document.getElementById("adm-q-class").value,
            document.getElementById("adm-q-subj").value.trim(),
            document.getElementById("adm-q-title").value.trim(),
            htmlContent
        ]
    );
    e.target.reset();
    await renderAdminQuizzesPanel();
}

async function deleteSingleQuiz(id) {
    if (!confirm("Delete quiz and its attempts?")) return;
    await queryDatabase("DELETE FROM quiz_results WHERE quiz_id = $1", [id]);
    await queryDatabase("DELETE FROM quizzes WHERE id = $1", [id]);
    await renderAdminQuizzesPanel();
}

async function openAttemptsManager(quizId) {
    const box = document.getElementById(`adm-attempts-${quizId}`);
    if (!box) return;
    if (!box.classList.contains("hidden")) return box.classList.add("hidden");
    box.classList.remove("hidden");

    const attempts = await queryDatabase("SELECT * FROM quiz_results WHERE quiz_id = $1 ORDER BY id DESC", [quizId]);
    box.innerHTML = attempts.length === 0
        ? `<p class="text-[var(--text-muted)]">No attempts.</p>`
        : attempts.map(a => `
            <div class="panel-card p-2.5 rounded-xl flex justify-between items-center">
                <span>${escapeHtml(a.student_name)} — ${a.marks}/${a.total_marks} (${a.time_taken_seconds}s)</span>
                <button type="button" onclick="removeAttemptRow(${a.id}, ${quizId})" class="px-2.5 py-1 rounded-lg bg-rose-500/20 text-rose-300">Remove</button>
            </div>
        `).join("");
}

async function removeAttemptRow(attemptId, quizId) {
    await queryDatabase("DELETE FROM quiz_results WHERE id = $1", [attemptId]);
    const box = document.getElementById(`adm-attempts-${quizId}`);
    if (box) {
        box.classList.add("hidden");
        await openAttemptsManager(quizId);
    }
}

async function renderAdminTestsPanel() {
    const box = document.getElementById("admin-sec-tests");
    if (!box) return;
    const tests = await queryDatabase("SELECT * FROM test_timetables ORDER BY id DESC");

    box.innerHTML = `
        <div class="space-y-5">
            <form onsubmit="createTestSubmit(event)" class="panel-card p-6 rounded-3xl space-y-3">
                <h3 class="text-base font-extrabold">Add Test & Optional Result PDF</h3>
                <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <select id="adm-t-class" class="p-3 rounded-2xl text-xs bg-[var(--surface-solid)] border border-[var(--border-subtle)]">
                        <option value="8th">8th</option><option value="9th">9th</option><option value="10th">10th</option>
                        <option value="11th">11th</option><option value="12th" selected>12th</option><option value="All">All</option>
                    </select>
                    <input type="text" id="adm-t-subj" placeholder="Subject" required class="p-3 rounded-2xl text-xs bg-[var(--surface-solid)] border border-[var(--border-subtle)]">
                    <input type="date" id="adm-t-date" required class="p-3 rounded-2xl text-xs bg-[var(--surface-solid)] border border-[var(--border-subtle)]">
                </div>
                <input type="text" id="adm-t-name" placeholder="Test Name" required class="w-full p-3 rounded-2xl text-xs bg-[var(--surface-solid)] border border-[var(--border-subtle)]">
                <input type="url" id="adm-t-pdf" placeholder="Result PDF URL (Optional)" class="w-full p-3 rounded-2xl text-xs bg-[var(--surface-solid)] border border-[var(--border-subtle)]">
                <textarea id="adm-t-syl" placeholder="Syllabus" required class="w-full p-3 rounded-2xl text-xs bg-[var(--surface-solid)] border border-[var(--border-subtle)] h-20"></textarea>
                <button type="submit" class="w-full py-2.5 rounded-2xl text-xs btn-warm">Save Test</button>
            </form>

            <div class="space-y-2">
                ${tests.map(t => `
                    <div class="panel-card p-4 rounded-2xl flex flex-wrap justify-between items-center gap-2 text-xs">
                        <div><strong>${escapeHtml(t.test_name)}</strong> <span class="text-[var(--text-muted)]">(${escapeHtml(t.class_level)} • ${escapeHtml(t.subject)})</span></div>
                        <div class="flex gap-2">
                            <button type="button" onclick="editTestResultPdf(${t.id})" class="px-3 py-1 rounded-lg bg-amber-500/20 text-amber-300">Edit / Result PDF</button>
                            <button type="button" onclick="deleteSingleTest(${t.id})" class="px-3 py-1 rounded-lg bg-rose-500/20 text-rose-300">Delete</button>
                        </div>
                    </div>
                `).join("")}
            </div>
        </div>
    `;
}

async function createTestSubmit(e) {
    e.preventDefault();
    const pdfVal = document.getElementById("adm-t-pdf").value.trim();
    if (pdfVal && !isSafeUrl(pdfVal)) return alert("Result PDF URL must be http/https.");

    await queryDatabase(
        "INSERT INTO test_timetables (class_level, subject, test_date, test_name, result_pdf_url, syllabus) VALUES ($1, $2, $3, $4, $5, $6)",
        [
            document.getElementById("adm-t-class").value,
            document.getElementById("adm-t-subj").value.trim(),
            document.getElementById("adm-t-date").value,
            document.getElementById("adm-t-name").value.trim(),
            pdfVal || null,
            document.getElementById("adm-t-syl").value.trim()
        ]
    );
    e.target.reset();
    await renderAdminTestsPanel();
}

async function editTestResultPdf(id) {
    const rows = await queryDatabase("SELECT * FROM test_timetables WHERE id = $1", [id]);
    const t = rows?.[0];
    if (!t) return;
    const nextPdf = prompt("Result PDF URL (blank to clear):", t.result_pdf_url || "");
    if (nextPdf === null) return;
    const trimmed = nextPdf.trim();
    if (trimmed && !isSafeUrl(trimmed)) return alert("Enter a valid http/https URL.");
    await queryDatabase("UPDATE test_timetables SET result_pdf_url = $1 WHERE id = $2", [trimmed || null, id]);
    await renderAdminTestsPanel();
}

async function deleteSingleTest(id) {
    if (!confirm("Delete this test?")) return;
    await queryDatabase("DELETE FROM test_timetables WHERE id = $1", [id]);
    await renderAdminTestsPanel();
}
