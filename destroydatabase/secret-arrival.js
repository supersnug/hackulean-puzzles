(() => {
  const recovery = window.HackuleanRecoveryState;
  if (!recovery?.isPuzzleFiveRecovered() || recovery.isPuzzleTwoRecovered()) return;
  document.body.classList.add("p2-secret-frozen");

  const refreshIfRecovered = () => {
    if (recovery.isPuzzleTwoRecovered()) location.reload();
  };
  recovery.onPuzzleRecoveryChange(refreshIfRecovered);
  window.addEventListener("pageshow", refreshIfRecovered);

  const managementKey = "hackulean_puzzle02_secret_management";
  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
  const errors = [
    "Access token checksum mismatch",
    "Privilege table failed integrity check",
    "Transaction journal unreadable",
    "Replica signature rejected",
    "Recovery snapshot could not be mounted",
    "Connection state no longer trusted",
    "Write queue stalled",
    "Monitoring heartbeat lost",
  ];

  function read() {
    try {
      const phase = localStorage.getItem(managementKey);
      return ["open", "corrupted", "portal", "decoy", "taken-over", "swarm", "swarm-altered", "root-link"].includes(phase) ? phase : null;
    } catch (_) {
      return null;
    }
  }

  function save(phase) {
    if (recovery.isPuzzleTwoRecovered()) return;
    try { localStorage.setItem(managementKey, phase); } catch (_) {}
  }

  function continueFromCorruption(appendError, effects) {
    window.HackuleanCorruptionOverflow.start(appendError, overflow => {
      window.HackuleanPuzzleTwoFinale.breakout(overflow, effects, save);
    });
  }

  function prepareEffects(accessState) {
    const anchor = document.createElement("span");
    anchor.className = "p2-corruption-anchor";
    const label = document.createElement("span");
    label.textContent = "Elevated";
    anchor.append(label);
    accessState.replaceChildren(anchor, " Access");

    const effects = document.createElement("div");
    effects.className = "p2-corruption-effects";
    effects.setAttribute("aria-hidden", "true");
    document.body.append(effects);

    const position = () => {
      const rect = anchor.getBoundingClientRect();
      const frame = effects.getBoundingClientRect();
      const x = rect.left + rect.width / 2 - frame.left;
      const y = rect.top + rect.height / 2 - frame.top;
      effects.style.setProperty("--p2-impact-x", `${x}px`);
      effects.style.setProperty("--p2-impact-y", `${y}px`);
      const farthestCorner = Math.hypot(Math.max(x, frame.width - x), Math.max(y, frame.height - y));
      effects.style.setProperty("--p2-spread-end", `${farthestCorner + 20}px`);
      return rect;
    };
    position();
    window.addEventListener("scroll", position, { passive: true });
    window.addEventListener("resize", position);

    function showDamage() {
      accessState.setAttribute("aria-live", "polite");
      label.textContent = "CORRUPTED";
      label.className = "p2-corruption-label";
      position();

      const crack = document.createElement("div");
      crack.className = "p2-corruption-crack";
      crack.innerHTML = `<svg viewBox="0 0 216 104">
        <path class="p2-fracture-shards" d="M63 44 48 33 54 20 69 32Z M140 61 155 67 169 84 149 74Z"/>
        <path class="p2-fracture-main" d="M63 44 48 33 54 20 43 9 45 3 M48 33 29 36 20 28 7 26
          M91 38 79 25 84 12 73 5 M123 39 134 26 131 14 151 3 M134 26 153 29 167 19 190 16
          M62 56 49 62 34 58 20 66 5 64 M49 62 53 76 38 89 35 100
          M99 63 89 74 93 83 81 98 M140 61 155 67 169 84 166 98 M155 67 173 59 186 64 209 60"/>
        <path class="p2-fracture-branches" d="M54 20 69 32 63 44 M79 25 63 25 58 13
          M153 29 160 38 178 35 M167 19 175 8 M34 58 26 46 M53 76 70 78 77 89
          M89 74 106 79 109 94 M155 67 149 74 169 84 M186 64 197 78"/>
      </svg>`;
      effects.append(crack);
    }

    return { effects, position, showDamage };
  }

  async function renderErrors(appendLog, position, animate) {
    const log = document.getElementById("management-log-entries");
    // Keep the growing log from pushing the status line away from the impact.
    log.style.height = `${log.offsetHeight}px`;
    log.classList.add("p2-corruption-logs");
    log.parentElement.setAttribute("aria-live", "off");
    position();
    let sector = 0;
    function appendError(scroll = true) {
      const message = `${errors[sector % errors.length]} · sector ${String(sector + 1).padStart(2, "0")}`;
      appendLog("ERROR", message);
      sector = (sector + 1) % 24;
      if (scroll) log.scrollTop = log.scrollHeight;
      return `[ERROR] ${message}`;
    }
    for (let index = 0; index < 24; index++) {
      appendError(animate);
      if (animate) await wait(95);
    }
    appendLog("ERROR", "Administration channel locked");
    log.scrollTop = log.scrollHeight;
    position();
    return appendError;
  }

  async function corrupt(accessState, appendLog) {
    await wait(5000);
    const { effects, position, showDamage } = prepareEffects(accessState);
    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

    function offscreenDiameter(index, rect) {
      const x = rect.left + rect.width / 2;
      const y = rect.top + rect.height / 2;
      const corner = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
      return `${2 * (corner + 28 + index * 34)}px`;
    }

    function emitWave(index) {
      const ring = document.createElement("span");
      ring.className = "p2-corruption-wave";
      effects.append(ring);
      const outbound = ring.animate([
        { width: "36px", opacity: 1 },
        { width: offscreenDiameter(index, position()), opacity: .62 },
      ], { duration: reducedMotion ? 120 : 760, easing: "ease-out", fill: "both" });
      return { ring, outbound };
    }

    const damageDelay = 170;
    const pulseInterval = 2000;
    const waves = [emitWave(0)];
    await wait(damageDelay);
    showDamage();

    // After impact, the five follow-up rings launch on seconds 2, 4, 6, 8, and 10.
    await wait(pulseInterval - damageDelay);
    for (let index = 1; index <= 5; index++) {
      waves.push(emitWave(index));
      if (index < 5) await wait(pulseInterval);
    }
    await waves.at(-1).outbound.finished;
    await wait(reducedMotion ? 0 : 500);
    const returnOrigin = position();
    const returning = waves.map(({ ring, outbound }, index) => {
      outbound.cancel();
      return ring.animate([
        { width: offscreenDiameter(index, returnOrigin), opacity: .62 },
        { width: "12px", opacity: 1 },
      ], { duration: reducedMotion ? 120 : 2400, easing: "linear", fill: "both" });
    });
    await Promise.all(returning.map(wave => wave.finished));
    waves.forEach(({ ring }) => ring.remove());

    effects.classList.add("p2-corruption-implosion");
    const collapse = effects.getAnimations({ subtree: true }).find(animation => animation.animationName === "p2-corruption-collapse");
    await collapse?.finished.catch(() => {});
    effects.classList.replace("p2-corruption-implosion", "p2-corruption-spreading");
    const spread = effects.getAnimations({ subtree: true }).find(animation => animation.animationName === "p2-corruption-spread");
    const [, appendError] = await Promise.all([spread?.finished.catch(() => {}), renderErrors(appendLog, position, true)]);
    effects.classList.replace("p2-corruption-spreading", "p2-corruption-settled");
    save("corrupted");
    continueFromCorruption(appendError, effects);
  }

  async function restoreCorrupted(accessState, appendLog, phase) {
    const finale = window.HackuleanPuzzleTwoFinale;
    if (phase === "portal") return finale.openPortal(save);
    if (phase === "decoy") return finale.showDecoy(save);
    if (["taken-over", "swarm", "swarm-altered", "root-link"].includes(phase)) return finale.restoreTakeover(save, phase);
    const { effects, position, showDamage } = prepareEffects(accessState);
    showDamage();
    effects.classList.add("p2-corruption-settled");
    const appendError = await renderErrors(appendLog, position, false);
    continueFromCorruption(appendError, effects);
  }

  window.HackuleanPuzzleTwoArrival = Object.freeze({ read, save, corrupt, restoreCorrupted });

  const key = "hackulean_puzzle02_secret_arrival_seen";
  let seen = false; try { seen = localStorage.getItem(key) === "1"; localStorage.setItem(key, "1"); } catch (_) {}
  if (seen) return;
  const banner = document.createElement("aside"); banner.className = "p2-secret-arrival"; banner.setAttribute("role", "status");
  banner.innerHTML = "<strong>PUZZLE 02</strong><span>DESTROY DATABASE // UNSTABLE</span>"; document.body.append(banner);
  const timer = setTimeout(() => banner.remove(), 1800);
  window.addEventListener("pagehide", () => clearTimeout(timer), { once: true });
})();
