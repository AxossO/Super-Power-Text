document.addEventListener("DOMContentLoaded", async () => {
  let { soundUrl, soundFile, soundFileName } = await chrome.storage.local.get({
    soundUrl: "",
    soundFile: "",
    soundFileName: "",
  });

  document.getElementById("soundUrl").value = soundUrl || "";
  const dropBox = document.getElementById("dropbox");
  const fileInput = document.getElementById("soundFile");
  const status = document.getElementById("status");
  const dropBoxP = document.querySelector(".title");
  const dropBoxPP = document.querySelector(".desc");
  if (soundFileName) {
    dropBoxP.textContent = soundFileName;
    dropBoxPP.textContent =
      "Change or remove the file by clicking or dragging.";
  }

  fileInput.addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (file) {
      dropBoxP.textContent = `${file.name}`;
      dropBoxPP.textContent =
        "Change or remove the file by clicking or dragging.";
    }
  });

  // Prevent default drag behavior
  ["dragenter", "dragover", "dragleave", "drop"].forEach((eventName) => {
    dropBox.addEventListener(eventName, (e) => e.preventDefault());
  });

  // Drag visuals
  dropBox.addEventListener("dragover", () => dropBox.classList.add("dragover"));
  dropBox.addEventListener("dragleave", () =>
    dropBox.classList.remove("dragover")
  );
  dropBox.addEventListener("drop", (e) => {
    dropBox.classList.remove("dragover");
    const file = e.dataTransfer.files[0];
  });

  // Save button
  document.getElementById("save").addEventListener("click", async () => {
    const soundUrl = document.getElementById("soundUrl").value.trim();
    let soundFile = "";

    if (fileInput.files && fileInput.files[0]) {
      const file = fileInput.files[0];
      const reader = new FileReader();
      reader.onload = async (e) => {
        soundFile = e.target.result;
        soundFileName = file.name;
        await chrome.storage.local.set({ soundUrl, soundFile, soundFileName });
        showStatus("Sound settings saved successfully!");
      };
      reader.readAsDataURL(file);
    } else {
      await chrome.storage.local.set({ soundUrl, soundFile, soundFileName });
      showStatus("Sound settings saved successfully!");
    }
  });

  // Reset button
  document.getElementById("reset").addEventListener("click", async () => {
    await chrome.storage.local.remove([
      "soundUrl",
      "soundFile",
      "soundFileName",
    ]);
    document.getElementById("soundUrl").value = "";
    fileInput.value = "";
    dropBoxP.textContent = "Upload Your Favourite Music";

    showStatus("Sound settings have been reset.");
  });

  function showStatus(msg) {
    status.textContent = msg;
    setTimeout(() => (status.textContent = ""), 2000);
  }
});
