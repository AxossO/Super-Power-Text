let autoClickEnabled = false;
let observer = null;
let lightUp = null;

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

function checkButton() {
  const button = document.querySelector(".actionBlock button");
  if (button) {
    console.log("Button appeared in the DOM!");
    if (autoClickEnabled) {
      console.log("Auto-clicking...");
      setTimeout(() => {
        button.click();
        setTimeout(() => {
          chrome.runtime.sendMessage({ action: "openYouTube" });
          stopObserving();
        }, 2000);
      }, 2000);
    }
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
}

function stopObserving() {
  if (observer) {
    observer.disconnect();
    observer = null;
    console.log("Observer stopped.");
  }

  autoClickEnabled = false;

  if (lightUp) {
    lightUp.classList.add("light-down");
    lightUp.classList.remove("light-up");
  }
}

chrome.runtime.onMessage.addListener((msg) => {
  if (msg.action === "enableAutoClick") {
    setupUI();
    autoClickEnabled = true;
    startObserving();
  }

  if (msg.action === "disableAutoClick") {
    stopObserving();
  }
});
