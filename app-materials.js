let matFoldersCache = [];
let matFilesCache = [];
let activeMatFolderId = null;

async function initMaterialsPage() {
    await refreshMaterialsData();
}

async function refreshMaterialsData() {
    matFoldersCache = await queryDatabase("SELECT * FROM material_folders ORDER BY folder_name ASC");
    matFilesCache = await queryDatabase("SELECT * FROM study_materials ORDER BY id DESC");
    renderMaterialsWorkspace();
}

function onClassViewChanged() {
    if (document.getElementById("materials-workspace")) {
        activeMatFolderId = null;
        renderMaterialsWorkspace();
    }
}

function toPreviewPdf(url) {
    const clean = String(url || "").trim();
    const m1 = clean.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
    if (m1?.[1]) return `https://drive.google.com/file/d/${m1[1]}/preview`;
    const m2 = clean.match(/[?&]id=([a-zA-Z0-9_-]+)/);
    if (clean.includes("drive.google.com") && m2?.[1]) return `https://drive.google.com/file/d/${m2[1]}/preview`;
    return clean;
}

function renderMaterialsWorkspace() {
    const host = document.getElementById("materials-workspace");
    if (!host) return;

    const cls = getActiveClassView();
    const visibleFolders = matFoldersCache.filter(f =>
        cls === "All" || String(f.class_level || "All").toLowerCase() === cls.toLowerCase()
    );
    const ungroupedFiles = matFilesCache.filter(m =>
        !m.folder_id && (cls === "All" || String(m.class_level || "All").toLowerCase() === cls.toLowerCase())
    );

    if (activeMatFolderId) {
        const folder = matFoldersCache.find(f => Number(f.id) === Number(activeMatFolderId));
        const innerFiles = matFilesCache.filter(m => Number(m.folder_id) === Number(activeMatFolderId));

        host.innerHTML = `
            <div class="panel-card p-6 rounded-3xl space-y-5 anim-enter">
                <div class="flex flex-wrap justify-between items-center gap-3 border-b border-[var(--border-subtle)] pb-4">
                    <div>
                        <p class="text-xs text-[var(--text-muted)]">Class ${escapeHtml(folder?.class_level || "All")} • ${escapeHtml(folder?.subject || "General")}</p>
                        <h2 class="text-xl font-extrabold">📂 ${escapeHtml(folder?.folder_name || "Folder")}</h2>
                    </div>
                    <div class="flex gap-2">
                        <button type="button" onclick="editMaterialFolder(${folder.id})" class="px-3 py-1.5 rounded-xl text-xs font-semibold bg-amber-500/20 text-amber-300">Rename</button>
                        <button type="button" onclick="deleteMaterialFolder(${folder.id})" class="px-3 py-1.5 rounded-xl text-xs font-semibold bg-rose-500/20 text-rose-300">Delete Folder</button>
                        <button type="button" onclick="activeMatFolderId=null; renderMaterialsWorkspace();" class="px-3.5 py-1.5 rounded-xl text-xs border border-[var(--border-subtle)]">← Folders</button>
                    </div>
                </div>

                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                    ${innerFiles.length === 0
                        ? `<p class="text-xs text-[var(--text-muted)] col-span-2 py-4">No files inside this folder yet.</p>`
                        : innerFiles.map(file => renderSingleMaterialCard(file)).join("")
                    }
                </div>
            </div>
        `;
        return;
    }

    host.innerHTML = `
        <div class="space-y-6 anim-enter">
            <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                ${visibleFolders.map(f => {
                    const count = matFilesCache.filter(m => Number(m.folder_id) === Number(f.id)).length;
                    return `
                        <div class="panel-card p-5 rounded-3xl flex flex-col justify-between space-y-3">
                            <div onclick="activeMatFolderId=${f.id}; renderMaterialsWorkspace();" class="cursor-pointer">
                                <span class="text-2xl">📁</span>
                                <h3 class="text-base font-bold mt-1.5">${escapeHtml(f.folder_name)}</h3>
                                <p class="text-xs text-[var(--text-muted)]">Class ${escapeHtml(f.class_level)} • ${escapeHtml(f.subject)} • ${count} file(s)</p>
                            </div>
                            <div class="flex gap-2 pt-2 border-t border-[var(--border-subtle)] text-xs">
                                <button type="button" onclick="activeMatFolderId=${f.id}; renderMaterialsWorkspace();" class="flex-1 py-1.5 rounded-xl btn-warm">Open</button>
                                <button type="button" onclick="editMaterialFolder(${f.id})" class="px-2.5 py-1.5 rounded-xl bg-amber-500/20 text-amber-300">Edit</button>
                                <button type="button" onclick="deleteMaterialFolder(${f.id})" class="px-2.5 py-1.5 rounded-xl bg-rose-500/20 text-rose-300">Delete</button>
                            </div>
                        </div>
                    `;
                }).join("")}
            </div>

            ${ungroupedFiles.length > 0 ? `
                <div class="space-y-3">
                    <h3 class="text-sm font-bold text-[var(--text-muted)]">Other Study Files</h3>
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                        ${ungroupedFiles.map(file => renderSingleMaterialCard(file)).join("")}
                    </div>
                </div>
            ` : ""}
        </div>
    `;
}

function renderSingleMaterialCard(file) {
    const safeUrl = isSafeUrl(file.file_url) ? file.file_url : "#";
    return `
        <div class="panel-card p-5 rounded-3xl flex flex-col justify-between space-y-3">
            <div>
                <span class="text-[11px] text-[var(--text-muted)]">Class ${escapeHtml(file.class_level || "All")} • ${escapeHtml(file.subject)}</span>
                <h4 class="text-base font-bold mt-1">${escapeHtml(file.title)}</h4>
            </div>
            <div class="flex flex-wrap gap-2 text-xs">
                <button type="button" onclick="openPdfOnSite(${file.id})" class="flex-1 py-2 px-3 rounded-xl btn-warm">Read PDF</button>
                <a href="${escapeHtml(safeUrl)}" target="_blank" rel="noopener noreferrer" download class="py-2 px-3 rounded-xl bg-emerald-600 text-white font-semibold">Download PDF</a>
                <button type="button" onclick="moveMaterialFile(${file.id})" class="py-2 px-2.5 rounded-xl bg-sky-500/20 text-sky-300">Move</button>
                <button type="button" onclick="editMaterialFile(${file.id})" class="py-2 px-2.5 rounded-xl bg-amber-500/20 text-amber-300">Edit</button>
                <button type="button" onclick="deleteMaterialFile(${file.id})" class="py-2 px-2.5 rounded-xl bg-rose-500/20 text-rose-300">Delete</button>
            </div>
        </div>
    `;
}

function openPdfOnSite(fileId) {
    const file = matFilesCache.find(m => Number(m.id) === Number(fileId));
    if (!file || !isSafeUrl(file.file_url)) return;
    const previewUrl = toPreviewPdf(file.file_url);
    const shareUrl = `${window.location.origin}${window.location.pathname}#material`;

    const existing = document.getElementById("pdf-reader-overlay");
    if (existing) existing.remove();

    const overlay = document.createElement("div");
    overlay.id = "pdf-reader-overlay";
    overlay.className = "fixed inset-0 z-[100] bg-black/80 backdrop-blur-md p-3 sm:p-6 flex flex-col";
    overlay.innerHTML = `
        <div class="max-w-5xl w-full mx-auto flex-grow flex flex-col panel-card rounded-3xl overflow-hidden">
            <div class="px-5 py-3.5 border-b border-[var(--border-subtle)] flex flex-wrap justify-between items-center gap-2">
                <div>
                    <h3 class="text-sm sm:text-base font-bold">${escapeHtml(file.title)}</h3>
                    <button type="button" onclick="navigator.clipboard?.writeText('${escapeHtml(shareUrl)}')" class="text-[11px] text-sky-400 hover:underline">Copy Page Link</button>
                </div>
                <div class="flex gap-2">
                    <a href="${escapeHtml(file.file_url)}" target="_blank" rel="noopener noreferrer" download class="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-emerald-600 text-white">Download PDF</a>
                    <button type="button" onclick="document.getElementById('pdf-reader-overlay')?.remove()" class="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-rose-500/20 text-rose-300">Close</button>
                </div>
            </div>
            <div class="flex-grow overflow-y-auto bg-slate-950">
                <iframe src="${escapeHtml(previewUrl)}" class="w-full h-full min-h-[72vh] border-0"></iframe>
            </div>
            <div class="px-5 py-3 border-t border-[var(--border-subtle)] flex justify-end">
                <a href="${escapeHtml(file.file_url)}" target="_blank" rel="noopener noreferrer" download class="px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-600 text-white">Download PDF</a>
            </div>
        </div>
    `;
    document.body.appendChild(overlay);
}

async function editMaterialFolder(folderId) {
    const folder = matFoldersCache.find(f => Number(f.id) === Number(folderId));
    if (!folder) return;
    const nextName = (prompt("New folder name:", folder.folder_name) || "").trim();
    if (!nextName) return;
    await queryDatabase("UPDATE material_folders SET folder_name = $1 WHERE id = $2", [nextName, folderId]);
    await refreshMaterialsData();
}

async function deleteMaterialFolder(folderId) {
    if (!confirm("Delete this folder? Files inside will move to Other Study Files.")) return;
    await queryDatabase("UPDATE study_materials SET folder_id = NULL WHERE folder_id = $1", [folderId]);
    await queryDatabase("DELETE FROM material_folders WHERE id = $1", [folderId]);
    if (Number(activeMatFolderId) === Number(folderId)) activeMatFolderId = null;
    await refreshMaterialsData();
}

async function moveMaterialFile(fileId) {
    if (!matFoldersCache.length) {
        alert("Create a folder first in Admin.");
        return;
    }
    const choices = matFoldersCache.map(f => `${f.id}: ${f.folder_name} (${f.class_level})`).join("\n");
    const picked = prompt(`Enter target Folder ID (or 0 to un-group):\n${choices}`);
    if (picked === null) return;
    const targetFolderId = Number(picked.trim());
    if (targetFolderId === 0) {
        await queryDatabase("UPDATE study_materials SET folder_id = NULL WHERE id = $1", [fileId]);
    } else if (matFoldersCache.some(f => Number(f.id) === targetFolderId)) {
        await queryDatabase("UPDATE study_materials SET folder_id = $1 WHERE id = $2", [targetFolderId, fileId]);
    }
    await refreshMaterialsData();
}

async function editMaterialFile(fileId) {
    const file = matFilesCache.find(m => Number(m.id) === Number(fileId));
    if (!file) return;
    const nextTitle = (prompt("New title:", file.title) || "").trim();
    if (!nextTitle) return;
    await queryDatabase("UPDATE study_materials SET title = $1 WHERE id = $2", [nextTitle, fileId]);
    await refreshMaterialsData();
}

async function deleteMaterialFile(fileId) {
    if (!confirm("Delete this study file?")) return;
    await queryDatabase("DELETE FROM study_materials WHERE id = $1", [fileId]);
    await refreshMaterialsData();
}
