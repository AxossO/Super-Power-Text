let enabled = false;

chrome.action.onClicked.addListener(async (tab) => {
  enabled = !enabled;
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

  await chrome.action.setIcon({ path: iconPath });

  try {
    await chrome.tabs.sendMessage(tab.id, {
      action: enabled ? "enableAutoClick" : "disableAutoClick",
    });
  } catch (err) {
    console.warn("Content script not ready:", err);
  }
});
