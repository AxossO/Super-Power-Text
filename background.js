chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.action === "openYouTube") {
    chrome.tabs.create(
      {
        url: "https://www.youtube.com/watch?v=q392mSz4VeY&list=RDq392mSz4VeY&start_radio=1",
        active: true,
      },
      (tab) => {
        // When tab is created, wait for YouTube to load, then inject the volume script
        chrome.scripting.executeScript({
          target: { tabId: tab.id },
          // func: () => {
          //   function setMaxVolumeAndPlay() {
          //     const video = document.querySelector("video");
          //     if (video) {
          //       video.volume = 1.0;
          //       video.muted = false;
          //       video.play();
          //       console.log("YouTube video is now playing at max volume 🚀");
          //     } else {
          //       console.log("No video found yet, retrying...");
          //       setTimeout(setMaxVolumeAndPlay, 1000);
          //     }
          //   }
          //   setMaxVolumeAndPlay();
          // },
        });
      }
    );
  }
});
