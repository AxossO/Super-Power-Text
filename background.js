const tabStates = {};
chrome.action.onClicked.addListener(async (tab) => {
  const tabId = tab.id;
  tabStates[tabId] = !tabStates[tabId];
  const enabled = tabStates[tabId];
  console.log("Extension toggled:", enabled);

  const iconPath = enabled
    ? {
        16: "icons/active-16px.png",
        32: "icons/active-32px.png",
        64: "icons/active-64px.png",
        128: "icons/active-128px.png",
      }
    : {
        16: "icons/inactive-16px.png",
        32: "icons/inactive-32px.png",
        64: "icons/inactive-64px.png",
        128: "icons/inactive-128px.png",
      };

  await chrome.action.setIcon({ path: iconPath, tabId });

  try {
    await chrome.tabs.sendMessage(tab.id, {
      action: enabled ? "enableAutoClick" : "disableAutoClick",
    });
  } catch (err) {
    console.warn("Content script not ready:", err);
  }
});

chrome.runtime.onMessage.addListener((msg, sender) => {
  if (msg.action === "setIconInactive" && sender.tab?.id) {
    const tabId = sender.tab.id;
    tabStates[tabId] = false;
    const iconPath = {
      16: "icons/inactive-16px.png",
      32: "icons/inactive-32px.png",
      64: "icons/inactive-64px.png",
      128: "icons/inactive-128px.png",
    };
    chrome.action.setIcon({ path: iconPath, tabId });
  }
});
chrome.tabs.onRemoved.addListener((tabId) => {
  delete tabStates[tabId];
});
