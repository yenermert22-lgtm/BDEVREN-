const STORE_KEY = "bdUniverseEdits";

function readEdits() {
  try {
    return JSON.parse(localStorage.getItem(STORE_KEY) || "{}");
  } catch {
    return {};
  }
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function slug(value) {
  return String(value || "")
    .toLocaleLowerCase("tr-TR")
    .replace(/[^a-z0-9Ä±ÄŸÃ¼ÅŸÃ¶Ã§Ä°ÄÃœÅÃ–Ã‡]+/gi, "-")
    .replace(/^-+|-+$/g, "");
}

function markdownToHtml(markdown) {
  const lines = String(markdown || "").replace(/\r\n/g, "\n").split("\n");
  const html = [];
  let inList = false;

  function closeList() {
    if (inList) {
      html.push("</ul>");
      inList = false;
    }
  }

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      closeList();
      continue;
    }

    if (trimmed === "---") {
      closeList();
      html.push("<hr>");
      continue;
    }

    const heading = /^##\s+(.+)$/.exec(line);
    if (heading) {
      closeList();
      html.push(`<section class="content-block" id="${slug(heading[1])}"><h2>${escapeHtml(heading[1])}</h2>`);
      continue;
    }

    if (/^\|.*\|$/.test(trimmed)) {
      closeList();
      const rows = [];
      while (i < lines.length && /^\|.*\|$/.test(lines[i].trim())) {
        rows.push(lines[i].trim());
        i++;
      }
      i--;
      html.push('<div class="table-wrap"><table>');
      rows.forEach((row, rowIndex) => {
        if (/^\|\s*[-: ]+\|/.test(row)) return;
        const cells = row.slice(1, -1).split("|").map((cell) => escapeHtml(cell.trim()));
        const tag = rowIndex === 0 ? "th" : "td";
        html.push(`<tr>${cells.map((cell) => `<${tag}>${cell}</${tag}>`).join("")}</tr>`);
      });
      html.push("</table></div>");
      continue;
    }

    const item = /^\s*-\s+(.+)$/.exec(line);
    if (item) {
      if (!inList) {
        html.push("<ul>");
        inList = true;
      }
      html.push(`<li>${escapeHtml(item[1])}</li>`);
      continue;
    }

    closeList();
    html.push(`<p>${escapeHtml(trimmed)}</p>`);
  }

  closeList();
  return html.join("\n").replace(/(<section class="content-block"[^>]*><h2>[\s\S]*?)(?=<section class="content-block"|$)/g, "$1</section>");
}

const search = document.querySelector("[data-search]");
if (search) {
  const links = [...document.querySelectorAll(".nav a")];
  search.addEventListener("input", () => {
    const query = search.value.trim().toLocaleLowerCase("tr-TR");
    links.forEach((link) => {
      const text = link.textContent.toLocaleLowerCase("tr-TR");
      link.style.display = text.includes(query) ? "" : "none";
    });
  });
}

const current = location.pathname.split("/").pop() || "index.html";
document.querySelectorAll(".nav a").forEach((link) => {
  if (link.getAttribute("href") === current) link.classList.add("active");
});

const page = document.querySelector("[data-section-id]");
if (page) {
  const id = page.dataset.sectionId;
  const edit = readEdits()[id];
  if (edit) {
    const title = document.querySelector("[data-page-title]");
    const content = document.querySelector("[data-editable-content]");
    if (title) title.textContent = edit.title;
    document.title = `${edit.title} | BD Universe`;
    if (content) content.innerHTML = markdownToHtml(edit.body);
  }
}

window.BDTools = { STORE_KEY, readEdits, escapeHtml, markdownToHtml };
