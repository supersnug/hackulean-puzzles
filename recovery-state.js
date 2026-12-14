(() => {
  // Secret metapuzzle states retain each host page's normal HTML document title.
  const KEY = "hackulean_recovered_puzzles";
  const ROOT_PHASE_KEY = "hackulean_secret_root_phase";
  const NODE_NETWORK_KEY = "hackulean_recovery_node_1ae_network_enabled";
  const NODE_CLIENT_KEY = "hackulean_recovery_node_1ae_client_found";
  let memory = {};
  function read() {
    try {
      const value = JSON.parse(localStorage.getItem(KEY) || "{}");
      if (value && typeof value === "object" && !Array.isArray(value)) memory = value;
    } catch (_) {}
    return memory;
  }
  function isPuzzleThreeRecovered() { return read()["03-restorefiles"] === true; }
  function isPuzzleSevenRecovered() { return read()["07-defeat-hackers"] === true; }
  function finishPuzzleSeven() {
    memory = { ...read(), "07-defeat-hackers": true };
    try { localStorage.setItem(KEY, JSON.stringify(memory)); } catch (_) {}
  }
  function finishPuzzleThree() {
    memory = { ...read(), "03-restorefiles": true };
    try {
      localStorage.setItem(KEY, JSON.stringify(memory));
      const prefixes = ["restore_files_", "hackulean_puzzle03_", "hackulean_mp1_puzzle_03_"];
      Object.keys(localStorage).filter(key => prefixes.some(prefix => key.startsWith(prefix))).forEach(key => localStorage.removeItem(key));
    } catch (_) {}
  }
  function isPuzzleFiveRecovered() { return read()["05-fixcorruption"] === true; }
  function isPuzzleFiveSecretEligible() { return isPuzzleSevenRecovered() && !isPuzzleFiveRecovered(); }
  function finishPuzzleFive() {
    memory = { ...read(), "05-fixcorruption": true };
    try {
      localStorage.setItem(KEY, JSON.stringify(memory));
      localStorage.removeItem("hackulean_puzzle05_system_core");
    } catch (_) {}
  }
  function isPuzzleTwoRecovered() {
    return read()["02-destroydatabase"] === true || ["independent-banner", "independent"].includes(secretRootPhase());
  }
  function finishPuzzleTwo() {
    const recovered = read();
    try {
      if (recovered["02-destroydatabase"] !== true) {
        memory = { ...recovered, "02-destroydatabase": true };
        localStorage.setItem(KEY, JSON.stringify(memory));
      }
      localStorage.removeItem("hackulean_puzzle02_secret_management");
    } catch (_) {}
  }
  function secretRootPhase() {
    try {
      const phase = localStorage.getItem(ROOT_PHASE_KEY);
      return ["hub", "fastboot", "log", "independent-banner", "independent"].includes(phase) ? phase : null;
    } catch (_) {
      return null;
    }
  }
  function isPuzzleSixRecovered() { return read()["06-manage-database"] === true; }
  function isPuzzleOneRecovered() { return read()["01-hackpretend"] === true; }
  function isPuzzleOneSecretEligible() { return isPuzzleSixRecovered() && !isPuzzleOneRecovered(); }
  function finishPuzzleOne() {
    memory = { ...read(), "01-hackpretend": true };
    try { localStorage.setItem(KEY, JSON.stringify(memory)); } catch (_) {}
  }
  function isPuzzleOneRestartPending() {
    try {
      return isPuzzleOneRecovered() && JSON.parse(localStorage.getItem("hackulean_puzzle01_circuit_run"))?.handoff === true;
    } catch (_) { return false; }
  }
  function isPuzzleOneSecretOffline() {
    try {
      return isPuzzleOneSecretEligible() && JSON.parse(localStorage.getItem("hackulean_puzzle01_escalation"))?.remotePhase === "offline";
    } catch (_) { return false; }
  }
  function isPuzzleSixSecretEligible() { return secretRootPhase() === "independent" && !isPuzzleSixRecovered(); }
  function finishPuzzleSix() {
    memory = { ...read(), "06-manage-database": true };
    try { localStorage.setItem(KEY, JSON.stringify(memory)); } catch (_) {}
  }
  function saveSecretRootPhase(phase) {
    try { localStorage.setItem(ROOT_PHASE_KEY, phase); } catch (_) {}
  }
  function isRecoveryNetworkEnabled() {
    try { return localStorage.getItem(NODE_NETWORK_KEY) === "1"; } catch (_) { return false; }
  }
  function enableRecoveryNetwork() {
    try { localStorage.setItem(NODE_NETWORK_KEY, "1"); } catch (_) {}
  }
  function markRecoveryClientFound() {
    try { localStorage.setItem(NODE_CLIENT_KEY, "1"); } catch (_) {}
  }
  function isRecoveryClientFound() {
    try { return localStorage.getItem(NODE_CLIENT_KEY) === "1"; } catch (_) { return false; }
  }
  function onStorageChange(key, update) {
    window.addEventListener("storage", event => {
      if (event.storageArea === localStorage && (event.key === key || event.key === null)) update();
    });
  }
  function onRecoveryNetworkChange(update) { onStorageChange(NODE_NETWORK_KEY, update); }
  function onRecoveryClientChange(update) { onStorageChange(NODE_CLIENT_KEY, update); }
  function onSecretRootPhaseChange(update) { onStorageChange(ROOT_PHASE_KEY, update); }
  function onPuzzleRecoveryChange(update) { onStorageChange(KEY, update); }
  function showRecoveryArrival(key, puzzle, label) {
    try {
      if (localStorage.getItem(key) === "1") return;
      localStorage.setItem(key, "1");
    } catch (_) {}
    const banner = document.createElement("aside");
    banner.className = "recovered-arrival";
    banner.setAttribute("role", "status");
    const title = document.createElement("strong");
    title.textContent = `PUZZLE ${puzzle}`;
    const subtitle = document.createElement("span");
    subtitle.textContent = label;
    banner.append(title, subtitle);
    document.body.append(banner);
    const timer = window.setTimeout(remove, 1800);
    window.addEventListener("pagehide", remove, { once: true });
    function remove() {
      window.clearTimeout(timer);
      banner.remove();
      window.removeEventListener("pagehide", remove);
    }
  }
  function hubCluePuzzle() {
    if (isPuzzleOneRecovered()) return "09-knowledge-test";
    if (isPuzzleSixRecovered()) return "01-hackpretend";
    if (isPuzzleTwoRecovered()) return "06-manage-database";
    return isPuzzleFiveRecovered() ? "02-destroydatabase" : isPuzzleSevenRecovered() ? "05-fixcorruption" : isPuzzleThreeRecovered() ? "07-defeat-hackers" : "03-restorefiles";
  }
  window.HackuleanRecoveryState = Object.freeze({
    isPuzzleThreeRecovered, finishPuzzleThree, isPuzzleSevenRecovered, finishPuzzleSeven,
    isPuzzleFiveRecovered, isPuzzleFiveSecretEligible, finishPuzzleFive, isPuzzleTwoRecovered, finishPuzzleTwo, onPuzzleRecoveryChange,
    hubCluePuzzle, secretRootPhase, isPuzzleSixSecretEligible, isPuzzleSixRecovered, finishPuzzleSix, isPuzzleOneSecretOffline,
    isPuzzleOneRecovered, isPuzzleOneSecretEligible, finishPuzzleOne, isPuzzleOneRestartPending,
    saveSecretRootPhase, onSecretRootPhaseChange, showRecoveryArrival,
    isRecoveryNetworkEnabled, enableRecoveryNetwork, onRecoveryNetworkChange,
    markRecoveryClientFound, isRecoveryClientFound, onRecoveryClientChange,
  });
})();
