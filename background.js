const tabStates = {};
chrome.action.onClicked.addListener(async (tab) => {
  const tabId = tab.id;
  tabStates[tabId] = !tabStates[tabId];
  const enabled = tabStates[tabId];
  console.log("Extension toggled:", enabled);

  try {
    await chrome.tabs.sendMessage(tab.id, {
      action: enabled ? "enableAutoClick" : "disableAutoClick",
    });
  } catch (err) {
    console.warn("Content script not ready:", err);
  }
});

chrome.runtime.onMessage.addListener((msg, sender) => {
  if (!sender.tab?.id) return;
  const tabId = sender.tab.id;
  if (msg.action === "setIconInactive") {
    tabStates[tabId] = false;
    const iconPath = {
      16: "icons/inactive-16px.png",
      32: "icons/inactive-32px.png",
      64: "icons/inactive-64px.png",
      128: "icons/inactive-128px.png",
    };
    chrome.action.setIcon({ path: iconPath, tabId });
  }
  if (msg.action === "setIconActive") {
    tabStates[tabId] = true;
    const iconPath = {
      16: "icons/active-16px.png",
      32: "icons/active-32px.png",
      64: "icons/active-64px.png",
      128: "icons/active-128px.png",
    };
    chrome.action.setIcon({ path: iconPath, tabId });
  }
});
chrome.tabs.onRemoved.addListener((tabId) => {
  delete tabStates[tabId];
});
