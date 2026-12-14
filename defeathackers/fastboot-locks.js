(() => {
  const KEY = "hackulean_puzzle07_fastboot_locks";
  function start({ stage, exterior, switchButton, room }) {
    if (document.querySelector(".pfl-backdrop")) return;
    const panel = stage.querySelector(".recovery-panel"), shell = stage.querySelector(".recovery-buttons > button:last-child");
    const timers = new Set(), animations = [];
    let background, codeLayer, alarm, audio, running = false;
    const later = (fn, ms) => { const id = setTimeout(() => { timers.delete(id); fn(); }, ms); timers.add(id); };
    function save(phase) { try { localStorage.setItem(KEY, JSON.stringify({ phase })); } catch (_) {} }
    function makeLocks() {
      background = document.createElement("section"); background.className = "pfl-backdrop"; background.setAttribute("aria-label", "Three sealed locks");
      // Retain the existing screen lighting; hide only obsolete interface copies.
      document.querySelectorAll(".recovery-panel").forEach(node => { if (!stage.contains(node)) node.style.visibility = "hidden"; });
      document.querySelectorAll(".p7o-layer").forEach(node => { node.style.visibility = "hidden"; });
      for (let i = 0; i < 3; i++) {
        const lock = document.createElement("div"); lock.className = "pfl-lock"; lock.setAttribute("role", "img"); lock.setAttribute("aria-label", `Lock ${i + 1}, sealed and inactive`);
        lock.innerHTML = '<svg viewBox="0 0 90 110" aria-hidden="true"><path class="pfl-shackle" d="M22 47V29a23 23 0 0 1 46 0v18"/><rect x="10" y="43" width="70" height="58" rx="8"/><circle cx="45" cy="66" r="7"/><path d="M45 71v15"/></svg>';
        background.append(lock);
      }
      document.body.append(background);
    }
    function silence() { if (audio) { audio.close().catch(() => {}); audio = null; } }
    function finish() {
      timers.forEach(clearTimeout); timers.clear(); silence(); animations.forEach(animation => animation.cancel());
      alarm?.remove(); codeLayer?.remove(); stage.style.display = "none"; exterior.style.display = "none";
      background.dataset.phase = "revealed"; room.dataset.phase = "locks-revealed"; save("revealed");
      window.HackuleanLockPortal.start(background);
    }
    function fall(node, duration, angle) {
      const animation = node.animate([{ transform: "translateY(0) rotate(0deg)" }, { transform: `translateY(${innerHeight + 300}px) rotate(${angle}deg)` }], { duration, easing: "cubic-bezier(.45,0,.9,.5)", fill: "forwards" });
      animations.push(animation);
    }
    function soundAlarm() {
      try {
        const Audio = window.AudioContext || window.webkitAudioContext; if (!Audio) return;
        audio = new Audio(); audio.resume().catch(() => {});
        const oscillator = audio.createOscillator(), gain = audio.createGain(); oscillator.type = "triangle"; gain.gain.value = .035;
        oscillator.connect(gain); gain.connect(audio.destination);
        const now = audio.currentTime;
        for (let i = 0; i < 15; i++) { oscillator.frequency.setValueAtTime(i % 2 ? 520 : 820, now + i * .45); }
        gain.gain.setValueAtTime(.035, now + 6.5); gain.gain.linearRampToValueAtTime(0, now + 7.2); oscillator.start(); oscillator.stop(now + 7.3);
      } catch (_) { silence(); }
    }
    function activate() {
      if (running) return; running = true; switchButton.disabled = true;
      switchButton.classList.add("pfl-switch-on"); switchButton.setAttribute("aria-pressed", "true"); switchButton.querySelector("small").textContent = "SWITCH · ON";
      save("falling"); makeLocks(); background.dataset.phase = "alarm"; room.dataset.phase = "fastboot-alarm";
      alarm = document.createElement("div"); alarm.className = "pfl-alarm"; alarm.setAttribute("role", "alert"); alarm.textContent = "ALARM // SHELL INTEGRITY LOST"; document.body.append(alarm); soundAlarm();
      later(() => { room.dataset.phase = "switch-falling"; fall(switchButton, 850, -24); }, 600);
      later(() => {
        room.dataset.phase = "code-spilling";
        panel.classList.add("pfl-panel"); shell.classList.add("pfl-shell-front");
        codeLayer = document.createElement("div"); codeLayer.className = "pfl-code-layer"; panel.append(codeLayer);
        const origin = shell.getBoundingClientRect(), bounds = panel.getBoundingClientRect();
        const lines = ["shell.mount /recovery", "guard.release(0x07)", "lock_bus = 0b111", "await key_contact", "route.detach(core)", "shell.integrity: LOST", "panel.anchor = null", "seal[0].hold()", "seal[1].hold()", "seal[2].hold()", "return emergency_keys", "// FRAME DETACHED"];
        lines.forEach((text, i) => {
          const fragment = document.createElement("code"); fragment.className = "pfl-code";
          fragment.textContent = `0x${(1792 + i * 16).toString(16)} {\n  ${text}\n}`;
          fragment.style.left = `${origin.left - bounds.left + 6 + i % 3 * Math.max(0, (origin.width - 165) / 2)}px`;
          fragment.style.top = `${origin.bottom - bounds.top - 48}px`; codeLayer.append(fragment);
          later(() => { fragment.dataset.falling = "true"; fall(fragment, 900 + i % 3 * 90, (i % 2 ? 1 : -1) * (12 + i * 3)); }, i * 160);
        });
      }, 1600);
      later(() => { room.dataset.phase = "shell-falling"; fall(shell, 950, 16); }, 4600);
      later(() => { room.dataset.phase = "fastboot-falling"; fall(panel, 1400, -12); }, 5900);
      later(finish, 7500);
    }
    let saved;
    try { saved = JSON.parse(localStorage.getItem(KEY)); } catch (_) {}
    if (["falling", "revealed"].includes(saved?.phase)) { makeLocks(); finish(); }
    else {
      stage.inert = false; stage.querySelector(".p7v-surface").inert = false;
      switchButton.disabled = false; switchButton.style.pointerEvents = "auto";
      switchButton.setAttribute("aria-label", "Turn on switch"); switchButton.setAttribute("aria-pressed", "false"); switchButton.querySelector("small").textContent = "SWITCH · OFF";
      switchButton.addEventListener("click", activate, { once: true });
    }
    window.addEventListener("pagehide", () => { timers.forEach(clearTimeout); animations.forEach(animation => animation.cancel()); silence(); }, { once: true });
  }
  window.HackuleanFastbootLocks = Object.freeze({ start });
})();
