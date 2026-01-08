// ==========================================
// DOM Elements Selection
// ==========================================
// Initialize the HTML5 QR Code scanner instance with the element ID "reader"
const html5QrCode = new Html5Qrcode("reader");

// Select the button to toggle scanning (Start/Stop)
const btnScanToggle = document.getElementById("btn-scan-toggle");

// Select the copy-to-clipboard button
const btnCopy = document.getElementById("btn-copy");

// Select the button to open the scanned link
const btnOpen = document.getElementById("btn-open");

// Select the file input element for uploading QR code images
const fileInput = document.getElementById("qr-input-file");

// Select the element where the scan result text will be displayed
const resultText = document.getElementById("result-text");

// Select the success badge element (hidden by default)
const resultBadge = document.querySelector(".badge");

// Select the list container for scan history
const historyList = document.getElementById("history-list");

// Select the button to clear the scan history
const btnClearHistory = document.getElementById("btn-clear-history");

// ==========================================
// Application State
// ==========================================
// Boolean flag to track if the scanner is currently active
let isScanning = false;

// ==========================================
// Initialization
// ==========================================
// Wait for the DOM to be fully loaded before running initialization logic
document.addEventListener('DOMContentLoaded', () => {
  // Load and display scan history from local storage
  loadHistory();
});

// ==========================================
// Scanning Logic
// ==========================================

// Configuration object for the QR scanner
const qrConfig = {
  fps: 10,             // Frames per second for scanning
  qrbox: { width: 250, height: 250 } // Dimensions of the scanning region
};

/**
 * Starts the QR code scanning process.
 * Requests camera access and initializes the scanner.
 */
function startScanning() {
  // Get list of available video input devices (cameras)
  Html5Qrcode.getCameras().then(devices => {
    // Check if any devices are found
    if (devices && devices.length) {
      // Use the first available camera (usually the back camera on mobile or default webcam)
      const cameraId = devices[0].id;

      // Start the scanner with the selected camera and config
      html5QrCode.start(
        cameraId,
        qrConfig,
        onScanSuccess, // Callback for successful scan
        onScanFailure  // Callback for scan errors (optional)
      ).then(() => {
        // Update state to indicate scanning is active
        isScanning = true;

        // Update the UI button to show "Stop Scan"
        updateScanButtonUI();

        // Reset result text to prompt user
        resultText.innerText = "Scanning active...";
        resultText.classList.remove("result-text-active");
        resultBadge.classList.remove("badge-visible");
      }).catch(err => {
        // Handle errors during scanner start (e.g., permission denied)
        console.error("Error starting scanner", err);
        alert("Could not start scanner. Please check camera permissions.");
      });
    } else {
      // Handle case where no camera is detected
      alert("No camera found.");
    }
  }).catch(err => {
    // Handle unexpected errors getting camera list
    console.error("Error getting cameras", err);
    alert("Error accessing camera.");
  });
}

/**
 * Stops the QR code scanner.
 */
function stopScanning() {
  // Stop the html5QrCode instance
  html5QrCode.stop().then(() => {
    // Update state to indicate scanning is stopped
    isScanning = false;

    // Update the UI button to show "Start Scan"
    updateScanButtonUI();

    // Update result text
    resultText.innerText = "Scanner stopped.";
  }).catch(err => {
    // Handle errors during stop
    console.error("Failed to stop", err);
  });
}

/**
 * Callback function execution on a successful scan.
 * @param {string} decodedText - The decoded text from the QR code.
 * @param {object} decodedResult - Detailed scan result object.
 */
function onScanSuccess(decodedText, decodedResult) {
  // Check if the result is new to avoid repeated updates for the same frame
  if (resultText.innerText !== decodedText) {
    // Process the new scan result
    handleScanResult(decodedText);
  }
}

/**
 * Callback function execution on a failed scan frame.
 * @param {string} error - The error message.
 */
function onScanFailure(error) {
  // Frequently called when no QR code is in view.
  // Console logging is commented out to avoid polluting the console.
  // console.log(`Code scan error = ${error}`);
}

/**
 * Handles the display and actions for a scanned result.
 * @param {string} text - The scanned QR code text.
 */
function handleScanResult(text) {
  // Update the result text display
  resultText.innerText = text;

  // Add visual styling to indicate active result
  resultText.classList.add("result-text-active");

  // Show the success badge
  resultBadge.classList.add("badge-visible");

  // Enable the "Open Link" button only if the text is a valid URL
  btnOpen.disabled = !isValidUrl(text);

  // Save the scan result to history
  addToHistory(text);

  // Optional: Play audio feedback (beep)
  // const audio = new Audio('beep.mp3'); audio.play();
}

// ==========================================
// UI Actions & Event Listeners
// ==========================================

// Toggle scan button click listener
btnScanToggle.addEventListener("click", () => {
  if (isScanning) {
    // If currently scanning, stop it
    stopScanning();
  } else {
    // If not scanning, start it
    startScanning();
  }
});

/**
 * Updates the appearance of the scan toggle button based on state.
 */
function updateScanButtonUI() {
  if (isScanning) {
    // Show "Stop Scan" with red styling
    btnScanToggle.innerHTML = '<i class="fa-solid fa-stop"></i> Stop Scan';
    btnScanToggle.style.background = "#ef4444"; // Red color
  } else {
    // Show "Start Scan" with default styling
    btnScanToggle.innerHTML = '<i class="fa-solid fa-camera"></i> Start Scan';
    btnScanToggle.style.background = ""; // Default color
  }
}

// File input change listener (for image upload)
fileInput.addEventListener("change", e => {
  // Check if a file was selected
  if (e.target.files.length == 0) return;

  // Get the selected file
  const imageFile = e.target.files[0];

  // Use html5QrCode to scan the uploaded image file
  html5QrCode.scanFile(imageFile, true)
    .then(decodedText => {
      // Handle success
      handleScanResult(decodedText);
    })
    .catch(err => {
      // Handle failure
      alert("Error scanning file. Make sure it's a clear QR code.");
      console.error(err);
    });
});

// Copy button click listener
btnCopy.addEventListener("click", () => {
  const text = resultText.innerText;

  // Prevent copying placeholder text
  if (!text || text === "Scanning..." || text === "Scanner stopped.") return;

  // Use the Clipboard API to write text
  navigator.clipboard.writeText(text).then(() => {
    // Visual feedback: change icon to checkmark
    const originalIcon = btnCopy.innerHTML;
    btnCopy.innerHTML = '<i class="fa-solid fa-check"></i>';

    // Revert icon after 2 seconds
    setTimeout(() => {
      btnCopy.innerHTML = originalIcon;
    }, 2000);
  });
});

// Open link button click listener
btnOpen.addEventListener("click", () => {
  const text = resultText.innerText;
  // Open the URL in a new tab if valid
  if (isValidUrl(text)) {
    window.open(text, '_blank');
  }
});

// ==========================================
// History Management
// ==========================================

/**
 * Loads scan history from localStorage and renders it.
 */
function loadHistory() {
  // Get history string from storage or default to empty array
  const history = JSON.parse(localStorage.getItem("qr_history") || "[]");
  renderHistory(history);
}

/**
 * Adds a new scan result to the history.
 * @param {string} text - The scanned text to add.
 */
function addToHistory(text) {
  // Retrieve current history
  let history = JSON.parse(localStorage.getItem("qr_history") || "[]");

  // Prevent duplicate entries if the most recent one is identical
  if (history.length > 0 && history[0].text === text) return;

  // Create new history item object
  const newItem = {
    text: text,
    date: new Date().toISOString() // Store current date ISO string
  };

  // Add new item to the beginning of the array
  history.unshift(newItem);

  // Limit history size to 50 items
  if (history.length > 50) history.pop();

  // Save updated history back to localStorage
  localStorage.setItem("qr_history", JSON.stringify(history));

  // Re-render the history list
  renderHistory(history);
}

/**
 * Renders the history array to the DOM.
 * @param {Array} history - Array of history objects.
 */
function renderHistory(history) {
  // Clear current list content
  historyList.innerHTML = "";

  // Check if history is empty
  if (history.length === 0) {
    historyList.innerHTML = '<li class="empty-state">No scan history yet</li>';
    return;
  }

  // Iterate through history items and create elements
  history.forEach(item => {
    const li = document.createElement("li");
    li.className = "history-item"; // Apply CSS class

    // Format date for display
    const date = new Date(item.date).toLocaleDateString();

    // Set inner HTML of the list item
    li.innerHTML = `
            <div class="history-text" title="${item.text}">${item.text}</div>
            <div class="history-meta">${date}</div>
        `;

    // Add click listener to reload scan result from history item
    li.addEventListener("click", () => {
      handleScanResult(item.text);
      // Scroll to top to see result
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    // Append list item to the list
    historyList.appendChild(li);
  });
}

// Clear history button click listener
btnClearHistory.addEventListener("click", () => {
  // Confirm before clearing
  if (confirm("Clear history?")) {
    // Remove from localStorage
    localStorage.removeItem("qr_history");
    // Reload (clears UI)
    loadHistory();
  }
});

// ==========================================
// Utility Functions
// ==========================================

/**
 * Checks if a string is a valid URL.
 * @param {string} string - The string to check.
 * @returns {boolean} - True if valid URL, false otherwise.
 */
function isValidUrl(string) {
  try {
    new URL(string);
    return true;
  } catch (_) {
    return false;
  }
}
