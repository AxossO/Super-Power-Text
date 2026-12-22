const STORAGE_KEY = "autoTextShortcuts";
let shortcuts = [];

function normalize(value) {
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

async function loadShortcuts() {
  const stored = await chrome.storage.sync.get(STORAGE_KEY);
  shortcuts = normalize(stored[STORAGE_KEY]).filter(
    (item) => item.shortcut && item.text,
  );
}

function findMatch(beforeCursor) {
  const matches = [...shortcuts]
    .filter((item) => beforeCursor.endsWith(item.shortcut))
    .sort((a, b) => b.shortcut.length - a.shortcut.length);

  if (matches.length === 0) return null;

  const match = matches[0];
  const start = beforeCursor.length - match.shortcut.length;
  if (start > 0 && /[\w]/.test(beforeCursor[start - 1])) return null;

  return match;
}

function isEditable(element) {
  if (element instanceof HTMLTextAreaElement) return true;
  if (element instanceof HTMLInputElement) {
    return ![
      "button",
      "checkbox",
      "color",
      "file",
      "hidden",
      "image",
      "radio",
      "range",
      "reset",
      "submit",
    ].includes(element.type);
  }
  return element.isContentEditable;
}

function expandInput(element) {
  if (element.selectionStart === null) return false;

  const cursor = element.selectionStart;
  const beforeCursor = element.value.slice(0, cursor);
  const match = findMatch(beforeCursor);
  if (!match) return false;

  const start = cursor - match.shortcut.length;
  element.setRangeText(match.text, start, cursor, "end");
  element.dispatchEvent(new Event("input", { bubbles: true }));
  return true;
}

function expandContentEditable(element) {
  const selection = window.getSelection();
  if (!selection || selection.rangeCount === 0) return false;

  const selectedRange = selection.getRangeAt(0);
  if (!element.contains(selectedRange.startContainer)) return false;

  const beforeRange = document.createRange();
  beforeRange.selectNodeContents(element);
  beforeRange.setEnd(selectedRange.startContainer, selectedRange.startOffset);
  const beforeCursor = beforeRange.toString();
  const match = findMatch(beforeCursor);
  if (!match) return false;

  const matchStartText = beforeCursor.slice(
    0,
    beforeCursor.length - match.shortcut.length,
  );

  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  let node;
  let textLength = 0;
  let matchStartNode = null;
  let matchStartOffset = 0;

  while ((node = walker.nextNode())) {
    const nextLength = textLength + node.textContent.length;
    if (!matchStartNode && nextLength >= matchStartText.length) {
      matchStartNode = node;
      matchStartOffset = matchStartText.length - textLength;
    }
    textLength = nextLength;
  }

  if (!matchStartNode) return false;

  const replaceRange = document.createRange();
  replaceRange.setStart(matchStartNode, matchStartOffset);
  replaceRange.setEnd(selectedRange.startContainer, selectedRange.startOffset);
  replaceRange.deleteContents();

  const textNode = document.createTextNode(match.text);
  replaceRange.insertNode(textNode);

  const caretRange = document.createRange();
  caretRange.setStartAfter(textNode);
  caretRange.collapse(true);
  selection.removeAllRanges();
  selection.addRange(caretRange);

  element.dispatchEvent(
    new InputEvent("input", {
      bubbles: true,
      inputType: "insertText",
      data: match.text,
    }),
  );
  return true;
}

loadShortcuts();

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName === "sync" && changes[STORAGE_KEY]) {
    shortcuts = normalize(changes[STORAGE_KEY].newValue).filter(
      (item) => item.shortcut && item.text,
    );
  }
});

document.addEventListener(
  "input",
  (event) => {
    const target = event.target;
    if (!target || !isEditable(target)) return;

    if (target.isContentEditable) {
      expandContentEditable(target);
    } else {
      expandInput(target);
    }
  },
  true,
);
