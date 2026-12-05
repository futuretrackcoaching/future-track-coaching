let quizzesListCache = [];
let quizClockHandle = null;
let quizWatcherHandle = null;
let quizElapsedSec = 0;
let quizRunMeta = null;

async function initQuizzesPage() {
    clearQuizTimers();
    quizzesListCache = await queryDatabase("SELECT id, class_level, subject, title, created_at FROM quizzes ORDER BY id DESC");
    renderQuizCards();
}

function onClassViewChanged() {
    if (document.getElementById("quiz-grid")) {
        clearQuizTimers();
        renderQuizCards();
    }
}

function clearQuizTimers() {
    if (quizClockHandle) clearInterval(quizClockHandle);
    if (quizWatcherHandle) clearInterval(quizWatcherHandle);
    quizClockHandle = null;
    quizWatcherHandle = null;
    quizRunMeta = null;
}

function renderQuizCards() {
    const grid = document.getElementById("quiz-grid");
    if (!grid) return;

    const cls = getActiveClassView();
    const list = quizzesListCache.filter(q =>
        cls === "All" || String(q.class_level || "All").toLowerCase() === cls.toLowerCase()
    );

    if (!list.length) {
        grid.innerHTML = `<p class="text-xs text-[var(--text-muted)] col-span-2 text-center py-8">No quizzes for this class view.</p>`;
        return;
    }

    grid.innerHTML = list.map(q => {
        const shareUrl = `${window.location.origin}${window.location.pathname}#quiz-${q.id}`;
        return `
            <div class="panel-card p-5 rounded-3xl flex flex-col justify-between space-y-3">
                <div>
                    <span class="text-[11px] text-[var(--text-muted)]">Class ${escapeHtml(q.class_level || "All")} • ${escapeHtml(q.subject)}</span>
                    <h3 class="text-base font-bold mt-1">${escapeHtml(q.title)}</h3>
                </div>
                <div class="flex gap-2 text-xs">
                    <button type="button" onclick="openSingleQuiz(${q.id})" class="flex-1 py-2 px-4 rounded-xl btn-warm">Start Quiz</button>
                    <button type="button" onclick="navigator.clipboard?.writeText('${escapeHtml(shareUrl)}')" class="py-2 px-3 rounded-xl border border-[var(--border-subtle)]">Copy Link</button>
                </div>
            </div>
        `;
    }).join("");
}

async function openSingleQuiz(quizId) {
    clearQuizTimers();
    const grid = document.getElementById("quiz-grid");
    if (!grid) return;

    const rows = await queryDatabase("SELECT * FROM quizzes WHERE id = $1", [quizId]);
    const quiz = rows?.[0];
    if (!quiz) return;

    const existing = await queryDatabase(
        "SELECT * FROM quiz_results WHERE quiz_id = $1 ORDER BY submitted_at ASC, id ASC",
        [quiz.id]
    );
    const savedName = getSavedStudentName();

    grid.innerHTML = `
        <div class="col-span-1 md:col-span-2 space-y-5 anim-enter">
            <div class="panel-card p-6 rounded-3xl max-w-xl mx-auto space-y-4">
                <h2 class="text-xl font-extrabold">${escapeHtml(quiz.title)}</h2>
                <div id="student-name-box" class="space-y-2">
                    <div class="flex items-center justify-between gap-2">
                        <span class="text-xs text-[var(--text-muted)]">Student Name</span>
                        ${savedName ? `<button type="button" onclick="focusStudentNameInput()" class="text-xs font-semibold text-amber-400">Edit Name</button>` : ""}
                    </div>
                    <input type="text" id="quiz-student-name-input" value="${escapeHtml(savedName)}" placeholder="Enter your full name"
                           class="w-full px-4 py-3 rounded-2xl text-sm bg-[var(--surface-solid)] border border-[var(--border-subtle)]">
                </div>
                <button type="button" id="launch-fs-btn" class="w-full py-3 rounded-2xl text-sm btn-warm">Enter Fullscreen Quiz →</button>
            </div>
            <div id="quiz-results-table-wrap"></div>
        </div>
    `;

    await renderQuizResultsTable(quiz.id, existing || []);

    document.getElementById("launch-fs-btn")?.addEventListener("click", async () => {
        const name = (document.getElementById("quiz-student-name-input")?.value || "").trim();
        if (!name) return alert("Please enter your name.");
        saveStudentName(name);
        await startFullscreenQuizRun(quiz, name, existing || []);
    });
}

function focusStudentNameInput() {
    const inp = document.getElementById("quiz-student-name-input");
    if (inp) {
        inp.focus();
        inp.select();
    }
}

async function startFullscreenQuizRun(quiz, studentName, existingRows) {
    const grid = document.getElementById("quiz-grid");
    if (!grid) return;

    const priorCount = existingRows.filter(
        r => String(r.student_name || "").trim().toLowerCase() === studentName.toLowerCase()
    ).length;

    quizRunMeta = {
        quizId: Number(quiz.id),
        studentName,
        attemptNo: priorCount + 1,
        totalAttempts: existingRows.length,
        savedThisRound: false
    };

    grid.innerHTML = `
        <div class="col-span-1 md:col-span-2 space-y-5">
            <div id="quiz-fullscreen-stage" class="panel-card rounded-3xl overflow-hidden flex flex-col min-h-[82vh]">
                <div class="px-4 py-3 border-b border-[var(--border-subtle)] bg-[var(--surface-solid)] flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div>
                        <strong class="text-sm">${escapeHtml(studentName)}</strong>
                        <span class="ml-2 px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-bold">Attempt #<span id="fs-attempt-num">${quizRunMeta.attemptNo}</span></span>
                    </div>
                    <div class="flex items-center gap-2">
                        <span class="px-3 py-1 rounded-xl bg-white/5">Time: <strong id="fs-time-clock">00:00</strong></span>
                        <span class="px-3 py-1 rounded-xl bg-white/5">Sec: <strong id="fs-sec-clock">0s</strong></span>
                        <span class="px-3 py-1 rounded-xl bg-white/5">Runs: <strong id="fs-total-runs">${quizRunMeta.totalAttempts}</strong></span>
                        <button type="button" onclick="exitQuizRun()" class="px-3 py-1 rounded-xl bg-rose-500/20 text-rose-300 font-semibold">Exit</button>
                    </div>
                </div>
                <iframe id="quiz-runner-frame" class="w-full flex-grow min-h-[75vh] border-0 bg-white"></iframe>
            </div>
            <div id="quiz-results-table-wrap"></div>
        </div>
    `;

    const stage = document.getElementById("quiz-fullscreen-stage");
    if (stage?.requestFullscreen) {
        await stage.requestFullscreen();
    }

    startQuizClock();
    const frame = document.getElementById("quiz-runner-frame");
    frame.srcdoc = quiz.html_content || "";

    await renderQuizResultsTable(quiz.id, existingRows);

    quizWatcherHandle = setInterval(async () => {
        if (!quizRunMeta) return;
        const doc = frame.contentDocument;
        if (!doc?.body) return;
        const txt = (doc.body.innerText || "").trim();
        const isDone = /Quiz Complete!|Outstanding!|Excellent work!|Good effort|Revise the chapter/i.test(txt);

        if (quizRunMeta.savedThisRound && !isDone) {
            quizRunMeta.savedThisRound = false;
            quizRunMeta.attemptNo += 1;
            document.getElementById("fs-attempt-num").textContent = String(quizRunMeta.attemptNo);
            startQuizClock();
            return;
        }

        if (!isDone || quizRunMeta.savedThisRound) return;

        const scoreMatch = txt.match(/(\d+)\s*\/\s*(\d+)/);
        const marks = scoreMatch ? Number(scoreMatch[1]) : 0;
        const totalMarks = scoreMatch ? Number(scoreMatch[2]) : 0;
        const pct = totalMarks > 0 ? Number(((marks / totalMarks) * 100).toFixed(2)) : 0;

        quizRunMeta.savedThisRound = true;
        if (quizClockHandle) clearInterval(quizClockHandle);

        await queryDatabase(
            "INSERT INTO quiz_results (quiz_id, student_name, marks, total_marks, percentage, time_taken_seconds) VALUES ($1, $2, $3, $4, $5, $6)",
            [quizRunMeta.quizId, quizRunMeta.studentName, marks, totalMarks, pct, quizElapsedSec]
        );

        quizRunMeta.totalAttempts += 1;
        document.getElementById("fs-total-runs").textContent = String(quizRunMeta.totalAttempts);
        const updated = await queryDatabase(
            "SELECT * FROM quiz_results WHERE quiz_id = $1 ORDER BY marks DESC, time_taken_seconds ASC",
            [quizRunMeta.quizId]
        );
        await renderQuizResultsTable(quizRunMeta.quizId, updated || []);
    }, 600);
}

function startQuizClock() {
    if (quizClockHandle) clearInterval(quizClockHandle);
    quizElapsedSec = 0;
    quizClockHandle = setInterval(() => {
        quizElapsedSec++;
        const m = String(Math.floor(quizElapsedSec / 60)).padStart(2, "0");
        const s = String(quizElapsedSec % 60).padStart(2, "0");
        const tEl = document.getElementById("fs-time-clock");
        const sEl = document.getElementById("fs-sec-clock");
        if (tEl) tEl.textContent = `${m}:${s}`;
        if (sEl) sEl.textContent = `${quizElapsedSec}s`;
    }, 1000);
}

async function exitQuizRun() {
    if (document.fullscreenElement && document.exitFullscreen) {
        await document.exitFullscreen();
    }
    clearQuizTimers();
    await loadPage("quiz");
}

async function renderQuizResultsTable(quizId, rows) {
    const wrap = document.getElementById("quiz-results-table-wrap");
    if (!wrap) return;

    const sorted = [...rows].sort((a, b) => b.marks - a.marks || a.time_taken_seconds - b.time_taken_seconds);
    wrap.innerHTML = `
        <div class="panel-card p-6 rounded-3xl space-y-3">
            <h3 class="text-sm font-extrabold">Results & Attempts (${sorted.length})</h3>
            ${sorted.length === 0
                ? `<p class="text-xs text-[var(--text-muted)]">No attempts recorded yet.</p>`
                : `<div class="overflow-x-auto"><table class="w-full text-left text-xs">
                    <thead><tr class="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                        <th class="pb-2">#</th><th class="pb-2">Student</th><th class="pb-2">Score</th><th class="pb-2">Time</th>
                    </tr></thead>
                    <tbody class="divide-y divide-[var(--border-subtle)]">
                        ${sorted.map((r, i) => `
                            <tr>
                                <td class="py-2.5">${i + 1}</td>
                                <td class="py-2.5 font-semibold">${escapeHtml(r.student_name)}</td>
                                <td class="py-2.5">${r.marks}/${r.total_marks} (${Number(r.percentage).toFixed(0)}%)</td>
                                <td class="py-2.5">${Math.floor(r.time_taken_seconds / 60)}m ${r.time_taken_seconds % 60}s</td>
                            </tr>
                        `).join("")}
                    </tbody>
                </table></div>`
            }
        </div>
    `;
}
