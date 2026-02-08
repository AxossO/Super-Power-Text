chrome.runtime.onInstalled.addListener(async (details) => {
  if (details.reason === "update") {
    const currentVersion = chrome.runtime.getManifest().version;
    const { lastVersion } = await chrome.storage.local.get("lastVersion");

    if (lastVersion !== currentVersion) {
      await chrome.action.setPopup({ popup: "popup.html" });
      await chrome.action.openPopup();
      await chrome.storage.local.set({ lastVersion: currentVersion });
      setTimeout(() => {
        chrome.action.setPopup({ popup: "" });
      }, 1000);
    }
  }
});

const tabStates = {};
const ICON_PATHS = {
  active: {
    16: "icons/active-16px.png",
    32: "icons/active-32px.png",
    64: "icons/active-64px.png",
    128: "icons/active-128px.png",
  },
  inactive: {
    16: "icons/inactive-16px.png",
    32: "icons/inactive-32px.png",
    64: "icons/inactive-64px.png",
    128: "icons/inactive-128px.png",
  },
};

chrome.action.onClicked.addListener((tab) => {
  const tabId = tab.id;
  tabStates[tabId] = !tabStates[tabId];
  const enabled = tabStates[tabId];
  console.log("Extension toggled:", enabled);
  chrome.tabs.sendMessage(
    tabId,
    {
      action: enabled ? "enableAutoClick" : "disableAutoClick",
    },
    (response) => {
      if (chrome.runtime.lastError) {
        console.warn("Content script not ready:", chrome.runtime.lastError);
      }
    },
  );
});

chrome.runtime.onMessage.addListener((msg, sender) => {
  if (!sender.tab || !sender.tab.id) return;
  const tabId = sender.tab.id;
  if (msg.action === "setIconInactive") {
    tabStates[tabId] = false;
    chrome.action.setIcon({ path: ICON_PATHS.inactive, tabId });
  }
  if (msg.action === "setIconActive") {
    tabStates[tabId] = true;
    chrome.action.setIcon({ path: ICON_PATHS.active, tabId });
  }
});

chrome.tabs.onRemoved.addListener((tabId) => {
  delete tabStates[tabId];
});
