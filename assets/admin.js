const ADMIN_PASSWORD = "Mertsare01.";
const AUTH_KEY = "bdUniverseAdminUnlocked";
const lockPanel = document.querySelector("[data-lock-panel]");
const passwordInput = document.querySelector("[data-password-input]");
const unlockButton = document.querySelector("[data-unlock]");
const lockStatus = document.querySelector("[data-lock-status]");
const devShell = document.querySelector("[data-dev-shell]");
const editorList = document.querySelector("[data-editor-list]");
const statusLine = document.querySelector("[data-status]");
const importInput = document.querySelector("[data-import]");

function setStatus(message) {
  statusLine.textContent = message;
  window.clearTimeout(setStatus.timer);
  setStatus.timer = window.setTimeout(() => {
    statusLine.textContent = "";
  }, 3200);
}

function writeEdits(edits) {
  localStorage.setItem(BDTools.STORE_KEY, JSON.stringify(edits, null, 2));
}

function unlockPanel() {
  sessionStorage.setItem(AUTH_KEY, "yes");
  lockPanel.hidden = true;
  devShell.hidden = false;
  if (!editorList.children.length) buildAllEditors();
}

unlockButton.addEventListener("click", () => {
  if (passwordInput.value === ADMIN_PASSWORD) {
    unlockPanel();
  } else {
    lockStatus.textContent = "Wrong password.";
  }
});

passwordInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter") unlockButton.click();
});

function renderPreview(panel) {
  const title = panel.querySelector("[data-title-input]").value;
  const body = panel.querySelector("[data-body-input]").value;
  panel.querySelector("[data-preview]").innerHTML =
    `<section class="content-block"><h2>${BDTools.escapeHtml(title)}</h2></section>${BDTools.markdownToHtml(body)}`;
}

function createEditor(section, edit) {
  const panel = document.createElement("details");
  panel.className = "page-editor";
  panel.dataset.sectionId = section.id;
  panel.open = section.id === "01";
  panel.innerHTML = `
    <summary>${section.id}. ${BDTools.escapeHtml(edit?.title || section.title)}</summary>
    <div class="page-editor-body">
      <div class="editor-fields">
        <label>Page title</label>
        <input data-title-input value="${BDTools.escapeHtml(edit?.title || section.title)}">
        <label>Page text</label>
        <textarea data-body-input spellcheck="false">${BDTools.escapeHtml(edit?.body || section.body)}</textarea>
        <div class="editor-actions">
          <button type="button" data-save-one>Save this page</button>
          <button type="button" class="secondary" data-reset-one>Reset this page</button>
          <a class="file-button" href="${section.file}" target="_blank">Open page</a>
        </div>
      </div>
      <div class="mini-preview" data-preview></div>
    </div>
  `;

  panel.querySelector("[data-title-input]").addEventListener("input", () => renderPreview(panel));
  panel.querySelector("[data-body-input]").addEventListener("input", () => renderPreview(panel));
  panel.querySelector("[data-save-one]").addEventListener("click", () => {
    savePanel(panel);
    setStatus(`Saved page ${section.id}.`);
  });
  panel.querySelector("[data-reset-one]").addEventListener("click", () => {
    const edits = BDTools.readEdits();
    delete edits[section.id];
    writeEdits(edits);
    panel.querySelector("[data-title-input]").value = section.title;
    panel.querySelector("[data-body-input]").value = section.body;
    panel.querySelector("summary").textContent = `${section.id}. ${section.title}`;
    renderPreview(panel);
    setStatus(`Page ${section.id} was restored.`);
  });
  renderPreview(panel);
  return panel;
}

function savePanel(panel) {
  const original = window.BD_CONTENT.sections.find((section) => section.id === panel.dataset.sectionId);
  const edits = BDTools.readEdits();
  const title = panel.querySelector("[data-title-input]").value.trim() || original.title;
  const body = panel.querySelector("[data-body-input]").value;
  edits[original.id] = { title, body };
  writeEdits(edits);
  panel.querySelector("summary").textContent = `${original.id}. ${title}`;
}

function buildAllEditors() {
  editorList.innerHTML = "";
  const edits = BDTools.readEdits();
  window.BD_CONTENT.sections.forEach((section) => {
    editorList.append(createEditor(section, edits[section.id]));
  });
}

document.querySelector("[data-save-all]").addEventListener("click", () => {
  document.querySelectorAll(".page-editor").forEach(savePanel);
  setStatus("All pages were saved in this browser.");
});

document.querySelector("[data-reset-all]").addEventListener("click", () => {
  writeEdits({});
  buildAllEditors();
  setStatus("All pages were restored to the original text.");
});

document.querySelector("[data-export]").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(BDTools.readEdits(), null, 2)], { type: "application/json" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "bd-universe-edits.json";
  link.click();
  URL.revokeObjectURL(link.href);
  setStatus("Backup downloaded.");
});

importInput.addEventListener("change", async () => {
  const file = importInput.files?.[0];
  if (!file) return;
  const text = await file.text();
  try {
    const edits = JSON.parse(text);
    writeEdits(edits);
    buildAllEditors();
    setStatus("Backup imported.");
  } catch {
    setStatus("That file could not be imported.");
  } finally {
    importInput.value = "";
  }
});

if (sessionStorage.getItem(AUTH_KEY) === "yes") {
  unlockPanel();
}
