(() => {
  const recovery = window.HackuleanRecoveryState;
  if (!recovery?.isPuzzleFiveSecretEligible()) return;
  const refreshIfRecovered = () => {
    if (recovery.isPuzzleFiveRecovered()) location.reload();
  };
  recovery.onPuzzleRecoveryChange(refreshIfRecovered);
  window.addEventListener("pageshow", refreshIfRecovered);
  document.body.classList.remove("fixcorruption-loading", "stage-two-title-pending", "stage-two-title-open");
  document.body.classList.add("p5-secret-frozen");
  document.getElementById("loading-screen").hidden = true;
  const intro = document.getElementById("viewer-intro"); intro.classList.remove("hidden");
  document.getElementById("database-viewer").classList.add("hidden");
  if (window.HackuleanInfectedDesktop?.hasSave()) { window.HackuleanInfectedDesktop.start(); return; }
  const key = "hackulean_puzzle05_secret_arrival_seen";
  let seen = false; try { seen = localStorage.getItem(key) === "1"; localStorage.setItem(key, "1"); } catch (_) {}
  if (seen) return;
  const banner = document.createElement("aside"); banner.className = "p5-secret-arrival"; banner.setAttribute("role", "status");
  banner.innerHTML = '<strong>PUZZLE 05</strong><span>FIX CORRUPTION // UNSTABLE</span>'; document.body.append(banner);
  const timer = setTimeout(() => banner.remove(), 1800);
  window.addEventListener("pagehide", () => clearTimeout(timer), { once: true });
})();
