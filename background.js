const ALARM_NAME = "dailyCheckAlarm";
const THREE_DAYS_IN_MINUTES = 60 * 24 * 3;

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

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === ALARM_NAME) {
    chrome.alarms.clear(ALARM_NAME);

    chrome.storage.local.remove(["alarmStartedAt", "alarmTabId"]);

    // Send only to the stored tab
    chrome.tabs.query({}, (tabs) => {
      for (const tab of tabs) {
        chrome.tabs.sendMessage(tab.id, { action: "todayCheck" }, () => {
          chrome.runtime.lastError;
        });
      }
    });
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

chrome.action.onClicked.addListener(async (tab) => {
  const tabId = tab.id;
  const { alarmStartedAt } = await chrome.storage.local.get("alarmStartedAt");
  const now = Date.now();
  const THREE_DAYS_MS = THREE_DAYS_IN_MINUTES * 60 * 1000;
  const alarmExists = await chrome.alarms.get(ALARM_NAME);

  if (!alarmStartedAt || now - alarmStartedAt >= THREE_DAYS_MS) {
    if (!alarmExists) {
      chrome.alarms.create(ALARM_NAME, {
        delayInMinutes: THREE_DAYS_IN_MINUTES,
      });
    }
    await chrome.storage.local.set({
      alarmStartedAt: now,
      alarmTabId: tabId,
    });
  }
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
  // const THREE_DAYS = 3 * 24 * 60 * 60 * 1000;
  // const now = Date.now();
  // const { lastDailyShown } = await chrome.storage.local.get("lastDailyShown");
  // if (!lastDailyShown || now - lastDailyShown >= THREE_DAYS) {
  //   chrome.tabs.sendMessage(tabId, { action: "todayCheck" });
  //   await chrome.storage.local.set({ lastDailyShown: now });
  // }

  // const today = new Date().toISOString().split("T")[0];
  // const { lastDailyShown } = await chrome.storage.local.get("lastDailyShown");
  // if (lastDailyShown !== today) {
  //   chrome.tabs.sendMessage(tabId, { action: "todayCheck" });
  //   await chrome.storage.local.set({ lastDailyShown: today });
  // }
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
