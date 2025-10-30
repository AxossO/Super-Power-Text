let autoClickEnabled = false;
let observer = null;
let lightUp = null;
let audio = null;
let userInteracted = false;
let monitorActive = false;
const clickedButtons = new WeakSet();

document.addEventListener(
  "click",
  () => {
    userInteracted = true;
  },
  { once: true }
);
chrome.runtime.onMessage.addListener((msg) => {
  if (msg.action === "enableAutoClick") {
    setupUI();
    autoClickEnabled = true;
    startObserving();
  }

  if (msg.action === "disableAutoClick") {
    cleanup();
  }
});

function setupUI() {
  const searchBar = document.querySelector(".forceSearchAssistant");
  if (!searchBar) {
    console.warn("forceSearchAssistant not found. AS");
    return;
  }

  if (!lightUp) {
    lightUp = document.createElement("div");
    searchBar.appendChild(lightUp);
    lightUp.classList.add("light-down");
    searchBar.classList.add("flexy");
  }
}

function checkTabs() {
  if (!autoClickEnabled) {
    monitorActive = false;
    console.log("Monitoring stopped (auto-click disabled).");
    return;
  }

  const activeTabs = document.querySelectorAll(
    ".runtime_service_omnichannelCurrentWork"
  );
  const count = activeTabs.length;

  if (count >= 2 && observer) {
    stopObserving();
  } else if (count < 2 && !observer) {
    startObserving();
  }
}

function checkButton() {
  const buttons = document.querySelectorAll(
    ".runtime_service_omnichannelPushedEntityRequest .actionBlock button"
  );
  if (!buttons.length) return;
  if (autoClickEnabled) {
    console.log("Button appeared in the DOM!");
    buttons.forEach((btn) => {
      if (clickedButtons.has(btn)) return;
      clickedButtons.add(btn);
      console.log("Auto-clicking...");
      setTimeout(() => {
        btn.click();
        setTimeout(() => playSound(), 200);
        document.addEventListener(
          "click",
          () => {
            stopSound();
          },
          { once: true }
        );
      }, 1000);
    });
  }
  checkTabs();
  // setTimeout(() => {
  // row runtime_service_omnichannelAbstractPushedRequest runtime_service_omnichannelPushedEntityRequest
  //   const activeTab = document.querySelectorAll(
  //     ".runtime_service_omnichannelCurrentWork"
  //   );
  //   const count = activeTab.length;
  //   if (count >= 2) {
  //     console.log("Two tabs detected, stopping observer.", count);
  //     stopObserving();
  //   } else {
  //     startObserving();
  //     console.log("Less than two tabs, continuing observation.", count);
  //   }
  // }, 1000);
}

// ------------------ Sound Control ------------------

async function playSound() {
  if (!userInteracted) {
    console.log("Waiting for user interaction before playing sound...");
    return;
  }
  const { soundUrl, soundFile } = await chrome.storage.local.get([
    "soundUrl",
    "soundFile",
  ]);
  if (audio) {
    audio.pause();
    audio = null;
  }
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
    audio = new Audio(blobUrl);
  } else if (soundUrl) {
    if (soundUrl.includes("youtube.com") || soundUrl.includes("youtu.be")) {
      window.open(soundUrl, "_blank");
      console.log("Opening YouTube link instead of direct play.");
      return;
    } else if (soundUrl.includes("spotify.com")) {
      window.open(soundUrl, "_blank");
      console.log("Opening Spotify link instead of direct play.");
      return;
    } else {
      audio = new Audio(soundUrl);
    }
  } else {
    audio = new Audio(chrome.runtime.getURL("sounds/feelGood.mp3"));
  }

  audio.loop = true;

  audio
    .play()
    .then(() => console.log("Sound playing..."))
    .catch((err) =>
      console.warn("Could not play sound (autoplay blocked?):", err)
    );
}

function stopSound() {
  if (audio) {
    audio.pause();
    audio.currentTime = 0;
    console.log("Sound stopped.");
  }
}

function startObserving() {
  if (observer) return;
  console.log("Starting The observer...");

  observer = new MutationObserver(() => {
    checkButton();
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true,
  });

  if (lightUp) {
    lightUp.classList.add("light-up");
    lightUp.classList.remove("light-down");
  }

  checkButton();
  if (!monitorActive) {
    monitorTabs();
  }
}

function stopObserving() {
  if (observer) {
    observer.disconnect();
    observer = null;
    console.log("Observer stopped.");
  }
  // autoClickEnabled = false;
  chrome.runtime.sendMessage({ action: "setIconInactive" });
  document.addEventListener(
    "click",
    () => {
      stopSound();
    },
    { once: true }
  );
  if (lightUp) {
    lightUp.classList.add("light-down");
    lightUp.classList.remove("light-up");
  }
}

function monitorTabs() {
  if (monitorActive) return;
  monitorActive = true;
  let lastCount = 0;

  const loop = () => {
    if (!autoClickEnabled) {
      monitorActive = false;
      console.log("Monitoring stopped (auto-click disabled).");
      return;
    }

    const activeTabs = document.querySelectorAll(
      ".runtime_service_omnichannelCurrentWork"
    );
    const count = activeTabs.length;

    if (count !== lastCount) {
      console.log(`Tab count changed: ${lastCount} → ${count}`);
      lastCount = count;
    }

    checkTabs();
    setTimeout(loop, 2000);
  };

  loop();
}
function cleanup() {
  stopObserving();
  monitorActive = false;
  stopSound();
}
