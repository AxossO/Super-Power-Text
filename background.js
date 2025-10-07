let enabled = false;

chrome.action.onClicked.addListener((tab) => {
  enabled = !enabled;
  console.log("Extension toggled:", enabled);
  const iconPath = enabled
    ? {
        16: "icons/active-16px.png",
        24: "icons/active-24px.png",
        32: "icons/active-32px.png",
        64: "icons/active-64px.png",
        128: "icons/active-128px.png",
        256: "icons/active-256px.png",
      }
    : {
        16: "icons/inactive-16px.png",
        24: "icons/inactive-24px.png",
        32: "icons/inactive-32px.png",
        64: "icons/inactive-64px.png",
        128: "icons/inactive-128px.png",
        256: "icons/inactive-256px.png",
      };

  chrome.action.setIcon({ path: iconPath }).then(() => {
    chrome.tabs
      .sendMessage(tab.id, {
        action: enabled ? "enableAutoClick" : "disableAutoClick",
      })
      .catch((err) => console.warn("Content script not ready:", err));
  });
});

chrome.runtime.onMessage.addListener((msg) => {
  if (msg.action === "openYouTube") {
    chrome.tabs.create({
      url: "https://www.youtube.com/watch?v=q392mSz4VeY&list=RDq392mSz4VeY&start_radio=1",
      active: true,
    });
  }
});
