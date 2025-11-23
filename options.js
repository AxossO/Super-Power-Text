document.addEventListener("DOMContentLoaded", async () => {
    // Show update notice if needed
    chrome.storage.local.get("showUpdateNotice", (data) => {
      if (data.showUpdateNotice) {
        const notice = document.getElementById("updateNotice");
        if (notice) notice.style.display = "block";
        chrome.storage.local.remove("showUpdateNotice");
      }
    });
  let { soundUrl, soundFile, soundFileName } = await chrome.storage.local.get({
    soundUrl: "",
    soundFile: "",
    soundFileName: "",
  });

  let initial = { soundUrl, soundFile, soundFileName };

  const disableMusicCheckbox = document.getElementById("disableMusic");
  document.getElementById("soundUrl").value =
    soundUrl === "NO_MUSIC" ? "" : soundUrl || "";
  disableMusicCheckbox.checked = soundUrl === "NO_MUSIC";
  const dropBox = document.getElementById("dropbox");
  const fileInput = document.getElementById("soundFile");
  const status = document.getElementById("status");
  const dropBoxP = document.querySelector(".title");
  const dropBoxPP = document.querySelector(".desc");
  if (soundUrl === "NO_MUSIC") {
    dropBoxP.textContent = "No music will play";
    dropBoxPP.textContent = "Music is disabled.";
  } else if (soundFileName) {
    dropBoxP.textContent = soundFileName;
    dropBoxPP.textContent =
      "Change or remove the file by clicking or dragging.";
  }

  disableMusicCheckbox.addEventListener("change", () => {
    if (disableMusicCheckbox.checked) {
      dropBoxP.textContent = "No music will play";
      dropBoxPP.textContent = "Music is disabled.";
      document.getElementById("soundUrl").value = "";
      fileInput.value = "";
    } else {
      dropBoxP.textContent =
        initial.soundFileName || "Upload Your Favourite Music";
      dropBoxPP.textContent = initial.soundFileName
        ? "Change or remove the file by clicking or dragging."
        : "Drag & drop your audio file here, or click the button to select";
    }
  });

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
    let newSoundUrl = document.getElementById("soundUrl").value.trim();
    if (disableMusicCheckbox.checked) {
      newSoundUrl = "NO_MUSIC";
    }
    let newSoundFile = "";
    let newSoundFileName = "";
    let changed = false;

    if (fileInput.files && fileInput.files[0]) {
      const file = fileInput.files[0];
      const reader = new FileReader();
      reader.onload = async (e) => {
        newSoundFile = e.target.result;
        newSoundFileName = file.name;
        changed =
          newSoundUrl !== (initial.soundUrl || "") ||
          newSoundFile !== (initial.soundFile || "") ||
          newSoundFileName !== (initial.soundFileName || "");
        if (changed) {
          await chrome.storage.local.set({
            soundUrl: newSoundUrl,
            soundFile: newSoundFile,
            soundFileName: newSoundFileName,
          });
          initial = {
            soundUrl: newSoundUrl,
            soundFile: newSoundFile,
            soundFileName: newSoundFileName,
          };
          showStatus("Sound settings saved successfully!");
        } else {
          showStatus("No changes to save.");
        }
      };
      reader.readAsDataURL(file);
    } else {
      changed = newSoundUrl !== (initial.soundUrl || "");
      if (changed) {
        await chrome.storage.local.set({
          soundUrl: newSoundUrl,
          soundFile: "",
          soundFileName: "",
        });
        initial = { soundUrl: newSoundUrl, soundFile: "", soundFileName: "" };
        showStatus("Sound settings saved successfully!");
      } else {
        showStatus("No changes to save.");
      }
    }
  });

  // Reset button
  document.getElementById("reset").addEventListener("click", async () => {
    let changed =
      initial.soundUrl || initial.soundFile || initial.soundFileName;
    await chrome.storage.local.set({
      soundUrl: "",
      soundFile: "",
      soundFileName: "",
    });
    document.getElementById("soundUrl").value = "";
    fileInput.value = "";
    dropBoxP.textContent = "Upload Your Favourite Music";
    dropBoxPP.textContent =
      "Drag & drop your audio file here, or click the button to select";
    disableMusicCheckbox.checked = false;
    initial = { soundUrl: "", soundFile: "", soundFileName: "" };
    showStatus(
      changed ? "Sound settings have been reset." : "No changes to reset."
    );
  });

  document.getElementById("noMusic").addEventListener("click", async () => {
    if (
      initial.soundUrl !== "NO_MUSIC" ||
      initial.soundFile ||
      initial.soundFileName
    ) {
      await chrome.storage.local.set({
        soundUrl: "NO_MUSIC",
        soundFile: "",
        soundFileName: "",
      });
      document.getElementById("soundUrl").value = "";
      fileInput.value = "";
      dropBoxP.textContent = "No music will play";
      dropBoxPP.textContent = "Music is disabled.";
      initial = { soundUrl: "NO_MUSIC", soundFile: "", soundFileName: "" };
      showStatus("No music will play.");
    } else {
      showStatus("No changes to save.");
    }
  });

  function showStatus(msg) {
    status.textContent = msg;
    setTimeout(() => (status.textContent = ""), 2000);
  }
});
