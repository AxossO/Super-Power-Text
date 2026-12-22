const STORAGE_KEY = "autoTextShortcuts";

let shortcuts = [];

function asShortcutList(value) {
  if (Array.isArray(value)) {
    return value
      .filter(
        (item) =>
          item &&
          typeof item.shortcut === "string" &&
          typeof item.text === "string",
      )
      .map((item) => ({ shortcut: item.shortcut.trim(), text: item.text }));
  }

  if (value && typeof value === "object") {
    return Object.entries(value).map(([shortcut, text]) => ({
      shortcut: String(shortcut).trim(),
      text: String(text),
    }));
  }

  return [];
}

function normalizeShortcuts(items) {
  return items
    .filter((item) => item.shortcut && item.text)
    .map((item) => ({ shortcut: item.shortcut.trim(), text: item.text }))
    .filter((item) => item.shortcut && item.text);
}

function showStatus(message, isError = false) {
  const status = document.querySelector("#status");
  status.textContent = message;
  status.style.color = isError ? "#c43d55" : "#16794a";
  window.clearTimeout(showStatus.timer);
  showStatus.timer = window.setTimeout(() => {
    status.textContent = "";
  }, 3000);
}

function addShortcutRow(shortcut = "", text = "") {
  const template = document.querySelector("#shortcutTemplate");
  const row = template.content.firstElementChild.cloneNode(true);
  row.querySelector(".shortcut-name").value = shortcut;
  row.querySelector(".shortcut-value").value = text;

  row
    .querySelector(".remove-shortcut")
    .addEventListener("click", () => row.remove());
  document.querySelector("#shortcutsList").append(row);
}

function readRows() {
  return normalizeShortcuts(
    [...document.querySelectorAll(".shortcut-row")].map((row) => ({
      shortcut: row.querySelector(".shortcut-name").value,
      text: row.querySelector(".shortcut-value").value,
    })),
  );
}

async function saveShortcuts() {
  shortcuts = readRows();
  await chrome.storage.sync.set({ [STORAGE_KEY]: shortcuts });
  showStatus(
    `${shortcuts.length} shortcut${shortcuts.length === 1 ? "" : "s"} saved`,
  );
}

async function loadShortcuts() {
  const stored = await chrome.storage.sync.get(STORAGE_KEY);
  shortcuts = normalizeShortcuts(asShortcutList(stored[STORAGE_KEY]));

  const list = document.querySelector("#shortcutsList");
  list.replaceChildren();

  if (shortcuts.length === 0) {
    addShortcutRow("##", "brgola");
    addShortcutRow("", "");
    addShortcutRow("", "");
    addShortcutRow("", "");
  } else {
    shortcuts.forEach((item) => addShortcutRow(item.shortcut, item.text));
  }
}

function findMatch(text, cursor) {
  const beforeCursor = text.slice(0, cursor);
  const matches = normalizeShortcuts(shortcuts)
    .filter((item) => beforeCursor.endsWith(item.shortcut))
    .sort((a, b) => b.shortcut.length - a.shortcut.length);

  if (matches.length === 0) return null;

  const match = matches[0];
  const start = cursor - match.shortcut.length;
  if (start > 0 && /[\w]/.test(beforeCursor[start - 1])) return null;

  return { match, start, end: cursor };
}

function expandTextarea(textarea) {
  const cursor = textarea.selectionStart;
  const result = findMatch(textarea.value, cursor);
  if (!result) return false;

  textarea.setRangeText(result.match.text, result.start, cursor, "end");
  textarea.dispatchEvent(new Event("input", { bubbles: true }));
  return true;
}

document.addEventListener("DOMContentLoaded", async () => {
  await loadShortcuts();

  document.querySelector("#addShortcut").addEventListener("click", () => {
    addShortcutRow();
  });

  document
    .querySelector("#saveShortcuts")
    .addEventListener("click", saveShortcuts);

  document
    .querySelector("#clearShortcuts")
    .addEventListener("click", async () => {
      await chrome.storage.sync.set({ [STORAGE_KEY]: [] });
      shortcuts = [];
      document.querySelector("#shortcutsList").replaceChildren();
      addShortcutRow();
      showStatus("All shortcuts cleared <3");
    });

  document.querySelector("#getJson").addEventListener("click", async () => {
    try {
      const json = JSON.stringify(shortcuts);
      document.querySelector("#jsonInput").value = json;
    } catch (error) {
      showStatus(`JSON error: ${error.message}`, true);
    }
  });

  document.querySelector("#saveJson").addEventListener("click", async () => {
    try {
      const parsed = JSON.parse(document.querySelector("#jsonInput").value);
      shortcuts = normalizeShortcuts(asShortcutList(parsed));

      if (shortcuts.length === 0) throw new Error("No shortcuts found");

      await chrome.storage.sync.set({ [STORAGE_KEY]: shortcuts });
      document.querySelector("#shortcutsList").replaceChildren();
      shortcuts.forEach((item) => addShortcutRow(item.shortcut, item.text));
      showStatus(`Imported ${shortcuts.length} shortcuts`);
    } catch (error) {
      showStatus(`JSON error: ${error.message}`, true);
    }
  });

  const testInput = document.querySelector("#testInput");
  testInput.addEventListener("input", () => {
    expandTextarea(testInput);
  });

  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName === "sync" && changes[STORAGE_KEY]) {
      shortcuts = normalizeShortcuts(
        asShortcutList(changes[STORAGE_KEY].newValue),
      );
    }
  });
});
