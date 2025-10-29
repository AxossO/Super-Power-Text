let autoClickEnabled = false;
let observer = null;
let lightUp = null;
let audio = null;
let userInteracted = false;
let monitorActive = false;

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

// function checkButton() {
//   const button = document.querySelector(".actionBlock button");
//   const tabs = document.querySelectorAll(".tabBarItems.slds-grid");
//   if (button) {
//     console.log("Button appeared in the DOM!");
//     if (autoClickEnabled) {
//       console.log("Auto-clicking...");
//       setTimeout(() => {
//         button.click();
//         playSound();
//         if (tabs && tabs.length === 2) {
//           stopObserving();
//         } else {
//           checkButton();
//         }
//         document.addEventListener(
//           "click",
//           () => {
//             stopSound();
//           },
//           { once: true }
//         );
//       }, 1000);
//     }
//   }
// }
function checkButton() {
  const button = document.querySelector(".actionBlock button");
  const tabs = document.querySelectorAll(".tabBarItems.slds-grid");
  if (!button) return;
  if (autoClickEnabled) {
    console.log("Button appeared in the DOM!");
    console.log("Auto-clicking...");
    setTimeout(() => {
      button.click();
      setTimeout(() => playSound(), 200);
      // if (!tabs && tabs.length < 2) {
      //   button.click();
      //   setTimeout(() => playSound(), 200);
      //   console.log(tabs.length, "TAB LENGHTHTHTHTH");
      // } else {
      //   stopObserving();
      //   console.log(tabs.length, "To Two Tabs Has been reached");
      // }
      document.addEventListener(
        "click",
        () => {
          stopSound();
        },
        { once: true }
      );
    }, 1000);
  }
  checkTabs();
  // setTimeout(() => {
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
// function playSound() {
//   if (!userInteracted) {
//     console.log("Waiting for user interaction before playing sound...");
//     return;
//   }

//   if (!audio) {
//     audio = new Audio(chrome.runtime.getURL("sounds/feelGood.mp3"));
//     audio.loop = true;
//   }

//   audio
//     .play()
//     .then(() => console.log("Sound playing..."))
//     .catch((err) =>
//       console.warn("Could not play sound (autoplay blocked?):", err)
//     );
// }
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
  stopSound();
  autoClickEnabled = false;
  chrome.runtime.sendMessage({ action: "setIconInactive" });

  if (lightUp) {
    lightUp.classList.add("light-down");
    lightUp.classList.remove("light-up");
  }
}

function monitorTabs() {
  if (monitorActive) return;
  monitorActive = true;
  let lastCount = 0;

  const checkTabs = () => {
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

    if (count >= 2 && observer) {
      stopObserving();
    } else if (count < 2 && !observer) {
      startObserving();
    }

    setTimeout(checkTabs, 2000);
  };

  checkTabs();
}
function cleanup() {
  stopObserving();
  monitorActive = false;
  stopSound();
}
