let autoClickEnabled = false;
let observer = null;
let lightUp = null;
let audio = null;
let userInteracted = false;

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
    stopObserving();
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

function checkButton() {
  const button = document.querySelector(".actionBlock button");
  if (button) {
    console.log("Button appeared in the DOM!");
    if (autoClickEnabled) {
      console.log("Auto-clicking...");
      setTimeout(() => {
        button.click();
        playSound();
        stopObserving();
        document.addEventListener(
          "click",
          () => {
            stopSound();
          },
          { once: true }
        );
      }, 2000);
    }
  }
}
// ------------------ Sound Control ------------------
function playSound() {
  if (!userInteracted) {
    console.log("Waiting for user interaction before playing sound...");
    return;
  }

  if (!audio) {
    audio = new Audio(chrome.runtime.getURL("sounds/feelGood.mp3"));
    audio.loop = true;
  }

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
