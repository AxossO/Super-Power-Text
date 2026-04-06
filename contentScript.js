/**
 * ==================== STATE MANAGEMENT ====================
 */
const state = {
  autoClickEnabled: false,
  monitorActive: false,
  userInteracted: false,
  observer: null,
  audio: null,
  clickedButtons: new WeakSet(),
  ui: {
    lightUp: null,
    lightUpSec: null,
    isOn: null,
  },
};

/**
 * ==================== CONSTANTS ====================
 */
const SELECTORS = {
  SEARCH_BAR: ".forceSearchAssistant",
  ACTIVE_TABS: ".oneConsoleTabItem.slds-is-active.navexConsoleTabItem",
  BUTTONS:
    // ".runtime_service_omnichannelPushedEntityRequest .actionBlock button",
    ".btn-accept button",
};
// oneConsoleTabItem tabItem slds-context-bar_item slds-context-bar_item_tab slds-is-active active hasActions slds-is-unsaved slds-has-focus hideAnimation  navexConsoleTabItem

const MESSAGES = {
  ENABLE: "enableAutoClick",
  DISABLE: "disableAutoClick",
  SET_ICON_ACTIVE: "setIconActive",
  SET_ICON_INACTIVE: "setIconInactive",
  DAILY_CHECK: "todayCheck",
};

const CONFIG = {
  BUTTON_CLICK_DELAY: 1000,
  SOUND_PLAY_DELAY: 200,
  TAB_MONITOR_INTERVAL: 2000,
  SOUND_FILE_KEY: "soundFile",
  SOUND_URL_KEY: "soundUrl",
  NO_MUSIC_FLAG: "NO_MUSIC",
};

/**
 * ==================== EVENT LISTENERS ====================
 */

// Track user interaction for autoplay permission
document.addEventListener(
  "click",
  () => {
    state.userInteracted = true;
  },
  { once: true },
);

// Listen for messages from background script
chrome.runtime.onMessage.addListener((msg) => {
  if (msg.action === MESSAGES.ENABLE) {
    setupUI();
    state.autoClickEnabled = true;
    startObserving();
    chrome.runtime.sendMessage({ action: MESSAGES.SET_ICON_ACTIVE });
  }

  if (msg.action === MESSAGES.DISABLE) {
    state.autoClickEnabled = false;
    cleanup();
    chrome.runtime.sendMessage({ action: MESSAGES.SET_ICON_INACTIVE });
  }
  if (msg.action === MESSAGES.DAILY_CHECK) {
    const body = document.querySelector("body");
    const prompt = document.createElement("div");
    prompt.textContent =
      "❤️❤️الرجاء الدعاء لوالدي ولوالد صديقي بالرحمة والمغفرة";
    prompt.style.position = "fixed";
    prompt.style.color = "white";
    prompt.style.top = "50px";
    prompt.style.right = "10px";
    prompt.style.backgroundColor = "rgba(0, 0, 0, 0.8)";
    prompt.style.padding = "10px";
    prompt.style.borderRadius = "5px";
    prompt.style.zIndex = "9999";
    body.appendChild(prompt);
    setTimeout(() => {
      body.removeChild(prompt);
    }, 3000);
  }
});

/**
 * ==================== UI MANAGEMENT ====================
 */

/**
 * Initialize UI elements in the search bar
 */
function setupUI() {
  const searchBar = document.querySelector(SELECTORS.SEARCH_BAR);
  if (!searchBar) {
    console.warn("Search bar element not found.");
    return;
  }
  const jerry = document.createElement("img");
  const duck = document.createElement("img");
  try {
    jerry.src = chrome.runtime.getURL("images/left-duck.png");
    duck.src = chrome.runtime.getURL("images/right-duck.gif");
  } catch (e) {
    console.warn("Could not resolve jerry image URL:", e && e.message);
  }
  jerry.alt = "jerry";
  jerry.className = "jerry-avatar";
  jerry.style.width = "34px";
  jerry.style.height = "36px";
  jerry.style.borderRadius = "10%";
  jerry.style.objectFit = "cover";
  jerry.style.marginRight = "8px";
  //
  duck.alt = "duck";
  duck.className = "duck-avatar";
  duck.style.width = "34px";
  duck.style.height = "36px";
  duck.style.borderRadius = "10%";
  duck.style.objectFit = "cover";
  duck.style.marginLeft = "8px";

  // append only if not already present (prevents duplicates on repeated setupUI calls)
  if (!searchBar.querySelector(".jerry-avatar")) {
    searchBar.prepend(jerry);
    searchBar.append(duck);
  }
  if (!state.ui.lightUp) {
    state.ui.lightUp = document.createElement("div");
    state.ui.lightUpSec = document.createElement("div");
    state.ui.isOn = document.createElement("div");
    state.ui.isOn.textContent = "OFF";

    searchBar.appendChild(state.ui.lightUp);
    searchBar.appendChild(state.ui.isOn);
    searchBar.appendChild(state.ui.lightUpSec);

    state.ui.lightUp.classList.add("light-down");
    state.ui.isOn.classList.add("is-off");
    state.ui.lightUpSec.classList.add("light-down");
    searchBar.classList.add("flexy");
  }
}

/**
 * Update UI state to indicate active/inactive status
 * @param {boolean} isActive - True if auto-click is active
 */
function updateUIState(isActive) {
  if (!state.ui.lightUp) return;

  if (isActive) {
    state.ui.lightUp.classList.remove("light-down");
    state.ui.lightUp.classList.add("light-up");
    state.ui.lightUpSec.classList.remove("light-down");
    state.ui.lightUpSec.classList.add("light-up");
    state.ui.isOn.classList.remove("is-off");
    state.ui.isOn.classList.add("is-on");
    state.ui.isOn.textContent = "ON";
  } else {
    state.ui.lightUp.classList.remove("light-up");
    state.ui.lightUp.classList.add("light-down");
    state.ui.lightUpSec.classList.remove("light-up");
    state.ui.lightUpSec.classList.add("light-down");
    state.ui.isOn.classList.remove("is-on");
    state.ui.isOn.classList.add("is-off");
    state.ui.isOn.textContent = "OFF";
  }
}

/**
 * ==================== OBSERVER LOGIC ====================
 */

/**
 * Check active tab count and manage observer state
 */
function checkTabs() {
  if (!state.autoClickEnabled) {
    state.monitorActive = false;
    stopObserving();
    console.log("Monitoring stopped (auto-click disabled).");
    return;
  }

  const activeTabs = document.querySelectorAll(SELECTORS.ACTIVE_TABS);
  const count = activeTabs.length;

  if (count >= 2 && state.observer) {
    stopObserving();
    chrome.runtime.sendMessage({ action: MESSAGES.SET_ICON_INACTIVE });
  } else if (count < 2 && !state.observer) {
    startObserving();
    chrome.runtime.sendMessage({ action: MESSAGES.SET_ICON_ACTIVE });
  }
}

/**
 * Detect and auto-click target buttons
 */
function checkButton() {
  const buttons = document.querySelectorAll(SELECTORS.BUTTONS);
  if (!buttons.length) return;

  if (state.autoClickEnabled) {
    console.log("Button detected in DOM.");
    buttons.forEach((btn) => {
      if (state.clickedButtons.has(btn)) return;

      state.clickedButtons.add(btn);
      console.log("Auto-clicking button...");

      setTimeout(() => {
        btn.click();
        setTimeout(() => playSound(), CONFIG.SOUND_PLAY_DELAY);

        document.addEventListener(
          "click",
          () => {
            stopSound();
          },
          { once: true },
        );
      }, CONFIG.BUTTON_CLICK_DELAY);
    });
  }

  checkTabs();
}

/**
 * ==================== SOUND MANAGEMENT ====================
 */

/**
 * Play audio from user's selected source
 */
async function playSound() {
  if (!state.userInteracted) {
    console.log(
      "Waiting for user interaction before playing sound (autoplay policy)...",
    );
    return;
  }

  try {
    // Commented it for now

    const { soundUrl, soundFile } = await chrome.storage.local.get([
      CONFIG.SOUND_URL_KEY,
      CONFIG.SOUND_FILE_KEY,
    ]);

    // Commented it for now

    if (soundUrl === CONFIG.NO_MUSIC_FLAG) {
      console.log("No music will play (NO_MUSIC setting).");
      return;
    }

    // Stop any currently playing audio first
    if (state.audio) {
      state.audio.pause();
      state.audio.currentTime = 0;
      state.audio = null;
    }

    // Load audio from uploaded file
    // Commented it for now
    if (soundFile) {
      const base64Data = soundFile.split(",")[1];
      const byteCharacters = atob(base64Data);
      const byteNumbers = new Array(byteCharacters.length);

      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }

      const byteArray = new Uint8Array(byteNumbers);
      const blob = new Blob([byteArray], { type: "audio/mpeg" });
      const blobUrl = URL.createObjectURL(blob);
      state.audio = new Audio(blobUrl);
    } else if (soundUrl) {
      // Handle streaming links
      if (soundUrl.includes("youtube.com") || soundUrl.includes("youtu.be")) {
        window.open(soundUrl, "_blank");
        console.log("Opening YouTube link.");
        return;
      } else if (soundUrl.includes("spotify.com")) {
        window.open(soundUrl, "_blank");
        console.log("Opening Spotify link.");
        return;
      } else {
        state.audio = new Audio(soundUrl);
      }
    } else {
      // Fallback to default sound
      state.audio = new Audio(chrome.runtime.getURL("sounds/feelGood.mp3"));
    }

    // Remove it for now and use default sound only
    state.audio.loop = true;
    state.audio
      .play()
      .then(() => console.log("Sound playing..."))
      .catch((err) => {
        console.warn("Could not play sound:", err.message);
      });
  } catch (error) {
    console.error("Error in playSound:", error);
  }
}

/**
 * Stop currently playing audio
 */
function stopSound() {
  if (state.audio) {
    state.audio.pause();
    state.audio.currentTime = 0;
    console.log("Sound stopped.");
  }
}

/**
 * Start observing DOM mutations for target buttons
 */
function startObserving() {
  if (state.observer) return;

  console.log("Starting MutationObserver...");

  state.observer = new MutationObserver(() => {
    checkButton();
  });

  state.observer.observe(document.body, {
    childList: true,
    subtree: true,
  });

  updateUIState(true);
  chrome.runtime.sendMessage({ action: MESSAGES.SET_ICON_ACTIVE });
  checkButton();

  if (!state.monitorActive) {
    monitorTabs();
  }
}

/**
 * Stop observing DOM mutations
 */
function stopObserving() {
  if (state.observer) {
    state.observer.disconnect();
    state.observer = null;
    console.log("Observer stopped.");
  }

  document.addEventListener(
    "click",
    () => {
      stopSound();
    },
    { once: true },
  );

  updateUIState(false);
  chrome.runtime.sendMessage({ action: MESSAGES.SET_ICON_INACTIVE });
}

/**
 * Monitor tab changes with periodic checks
 */
function monitorTabs() {
  if (state.monitorActive) return;

  state.monitorActive = true;
  let lastCount = 0;

  const loop = () => {
    if (!state.autoClickEnabled) {
      state.monitorActive = false;
      console.log("Tab monitoring stopped.");
      return;
    }

    const activeTabs = document.querySelectorAll(SELECTORS.ACTIVE_TABS);
    const count = activeTabs.length;

    if (count !== lastCount) {
      console.log(`Tab count changed: ${lastCount} → ${count}`);
      lastCount = count;
      checkTabs();
    }

    setTimeout(loop, CONFIG.TAB_MONITOR_INTERVAL);
  };

  loop();
}

/**
 * ==================== UTILITIES ====================
 */

/**
 * Cleanup: Stop all ongoing operations
 */
function cleanup() {
  stopObserving();
  state.monitorActive = false;
  stopSound();
  console.log("Auto-clicker cleaned up.");
}
