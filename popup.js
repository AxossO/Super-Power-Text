

// document.addEventListener("DOMContentLoaded", () => {
//   const toggle = document.getElementById("clickToggle");

//   toggle.addEventListener("change", async () => {
//     const [tab] = await chrome.tabs.query({
//       active: true,
//       currentWindow: true,
//     });

//     if (toggle.checked) {
//       chrome.tabs.sendMessage(tab.id, { action: "enableAutoClick" });
//     } else {
//       chrome.tabs.sendMessage(tab.id, { action: "disableAutoClick" });
//     }
//   });
// });
