let autoClickEnabled = false;
let observer = null;

// const shahidLogo = document.querySelector(
//   ".slds-global-header__item_search div"
// );
const shahidLogo = document.querySelector(".forceSearchAssistant");
const lightUp = document.createElement("div");
shahidLogo.appendChild(lightUp);
lightUp.classList.add("light-down");
shahidLogo.classList.add("flexy");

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
        // setTimeout(() => {
        //   chrome.runtime.sendMessage({ action: "openYouTube" });
        // }, 10000);
      }, 2000);
    }
  }
}

function startObserving() {
  if (observer) return;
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

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.action === "enableAutoClick") {
    autoClickEnabled = true;
    startObserving();
  }

  if (msg.action === "disableAutoClick") {
    autoClickEnabled = false;

    stopObserving();
  }
});
