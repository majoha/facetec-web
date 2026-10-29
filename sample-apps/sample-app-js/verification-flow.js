// Browser-side verification flow. Render validates FaceTec's server response before issuing a code.
// The browser session-complete callback alone is not enough to create a verification code.
var VerificationFlow = (function () {
  var API_BASE_URL = "https://verificationapi-pqwd.onrender.com";
  var countdownInterval = null;
  var currentCode = null;
  var expiresAt = null;
  var currentAttemptId = null;
  var attemptStartInProgress = false;

  function element(id) { return document.getElementById(id); }

  function setStatus(title, message, kind) {
    element("verification-status").textContent = title;
    element("verification-message").textContent = message || "";
    var card = document.querySelector(".result-card");
    card.classList.remove("is-success", "is-failure");
    if (kind === "success") card.classList.add("is-success");
    if (kind === "failure") card.classList.add("is-failure");
    element("status-icon").textContent = kind === "success" ? "✦" : (kind === "failure" ? "✕" : "●");
  }

  function clearCode() {
    if (countdownInterval !== null) window.clearInterval(countdownInterval);
    countdownInterval = null;
    currentCode = null;
    expiresAt = null;
    element("code-panel").classList.add("hidden");
    element("verification-code").textContent = "------";
    element("countdown").textContent = "05:00";
  }

  function updateCountdown() {
    if (!expiresAt) return;
    var seconds = Math.max(0, Math.ceil((expiresAt.getTime() - Date.now()) / 1000));
    var minutesText = String(Math.floor(seconds / 60)).padStart(2, "0");
    var secondsText = String(seconds % 60).padStart(2, "0");
    element("countdown").textContent = minutesText + ":" + secondsText;
    if (seconds <= 0) {
      clearCode();
      setStatus("Verification Expired", "The code expired. Person A must complete a new liveness check.", "failure");
    }
  }

  async function beginLivenessAttempt() {
    if (attemptStartInProgress) throw new Error("A verification attempt is already starting. Please wait.");
    attemptStartInProgress = true;
    currentAttemptId = null;
    clearCode();
    setStatus("Preparing Verification", "Connecting to the verification server…", "neutral");
    try {
      var response = await fetch(API_BASE_URL + "/startVerificationAttempt", { method: "POST" });
      var data = await response.json().catch(function () { return {}; });
      if (!response.ok) throw new Error(data.message || "The verification server returned HTTP " + response.status + ".");
      if (!data.attemptId) throw new Error("The server did not create a verification attempt. Please try again.");
      currentAttemptId = String(data.attemptId);
      return currentAttemptId;
    } finally {
      attemptStartInProgress = false;
    }
  }

  async function createCodeAfterSuccessfulLiveness() {
    setStatus("Checking Liveness Result", "Asking the server to confirm liveness before creating a code…", "neutral");
    try {
      if (!currentAttemptId) throw new Error("The verification attempt is missing. Please try again.");
      var response = await fetch(API_BASE_URL + "/createVerification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ attemptId: currentAttemptId })
      });
      var data = await response.json().catch(function () { return {}; });
      if (!response.ok) throw new Error(data.message || "The verification server returned HTTP " + response.status + ".");
      var code = data.code || data.Code;
      var expiryValue = data.expiresAt || data.ExpiresAt;
      if (!code || !expiryValue) throw new Error("The server response did not include a code and expiry time.");
      currentCode = String(code);
      expiresAt = new Date(expiryValue);
      currentAttemptId = null;
      element("verification-code").textContent = currentCode;
      element("code-panel").classList.remove("hidden");
      setStatus("Verified", "Liveness check passed. Send this code to Person B.", "success");
      updateCountdown();
      countdownInterval = window.setInterval(updateCountdown, 1000);
    } catch (error) {
      currentAttemptId = null;
      clearCode();
      setStatus("Verification Failed", error.message || "The server could not confirm liveness, so no code was created.", "failure");
    }
  }

  function onFaceTecExit(wasCompleted) {
    if (wasCompleted) {
      createCodeAfterSuccessfulLiveness();
    } else {
      currentAttemptId = null;
      clearCode();
      setStatus("Verification Failed", "The liveness check failed or was cancelled. No code was created. Please try again.", "failure");
    }
  }

  function openCodeDialog() {
    element("code-dialog-message").textContent = "";
    element("code-dialog-message").className = "dialog-message";
    element("code-input").value = "";
    element("code-dialog-backdrop").classList.remove("hidden");
    window.setTimeout(function () { element("code-input").focus(); }, 50);
  }

  function closeCodeDialog() { element("code-dialog-backdrop").classList.add("hidden"); }

  async function submitCode() {
    var input = element("code-input");
    var code = input.value.trim();
    var message = element("code-dialog-message");
    if (!/^\d{6}$/.test(code)) {
      message.textContent = "Enter a six-digit code.";
      message.className = "dialog-message error";
      return;
    }
    var button = element("submit-code-button");
    button.disabled = true;
    message.textContent = "Checking code…";
    message.className = "dialog-message";
    try {
      var response = await fetch(API_BASE_URL + "/checkCode", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: code })
      });
      if (!response.ok) throw new Error("The verification server returned HTTP " + response.status + ".");
      var data = await response.json();
      if (data.valid === true) {
        message.textContent = "Verified. The code was accepted.";
        message.className = "dialog-message success";
        clearCode();
        setStatus("Verified", "Person B entered a valid code. The code can only be used once.", "success");
        window.setTimeout(closeCodeDialog, 1100);
      } else {
        message.textContent = data.message || "This code is invalid, expired, or already used.";
        message.className = "dialog-message error";
      }
    } catch (error) {
      message.textContent = error.message || "Could not contact the verification server.";
      message.className = "dialog-message error";
    } finally {
      button.disabled = false;
    }
  }

  async function copyCode() {
    if (!currentCode) return;
    try {
      await navigator.clipboard.writeText(currentCode);
      element("copy-code-button").textContent = "✓ Copied";
      window.setTimeout(function () { element("copy-code-button").innerHTML = '<span aria-hidden="true">▢</span> Copy Code'; }, 1400);
    } catch (_) {
      window.prompt("Copy this verification code:", currentCode);
    }
  }

  return {
    setStatus: setStatus,
    beginLivenessAttempt: beginLivenessAttempt,
    getAttemptId: function () { return currentAttemptId; },
    getApiBaseUrl: function () { return API_BASE_URL; },
    onFaceTecExit: onFaceTecExit,
    openCodeDialog: openCodeDialog,
    closeCodeDialog: closeCodeDialog,
    submitCode: submitCode,
    copyCode: copyCode
  };
})();
