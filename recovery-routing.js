(() => {
  const path = location.pathname.replace(/\/index\.html$/, "/").replace(/\/?$/, "/");
  if (path === "/") return;

  function redirectIfRecovering() {
    let mode;
    try {
      const secretPhase = localStorage.getItem("hackulean_secret_root_phase");
      if (secretPhase === "fastboot") mode = "fastboot";
      else if (secretPhase === "log") mode = "recovery";
      else if (secretPhase !== "hub") {
        const knowledge = JSON.parse(localStorage.getItem("hackulean_knowledge_test"));
        if (knowledge?.phase === "recovery") {
          mode = knowledge.recoveryScreen === "recovery" && !knowledge.terminalBlackout ? "recovery" : "fastboot";
        }
      }
    } catch (_) { return; }

    if (mode && !(mode === "recovery" && path === "/recovery/node/1ae/")) location.replace("/");
  }

  redirectIfRecovering();
  window.addEventListener("pageshow", event => {
    if (event.persisted) redirectIfRecovering();
  });
})();
