(() => {
  const KEY = "hackulean_puzzle07_warden_collapse";
  function complete() { try { return JSON.parse(localStorage.getItem(KEY))?.phase === "revealed"; } catch (_) { return false; } }
  function start({ stage, exterior, red, room, restored = false }) {
    if (document.querySelector(".pwc-effects,.pwc-socket")) return;
    const timers = new Set(), animations = [];
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const later = (fn, ms) => { const id = setTimeout(() => { timers.delete(id); fn(); }, ms); timers.add(id); };
    const animate = (node, frames, options) => { const animation = node.animate(frames, { fill: "forwards", ...options }); animations.push(animation); return animation; };
    const effects = document.createElement("div"); effects.className = "pwc-effects"; effects.setAttribute("aria-hidden", "true"); document.body.append(effects);
    const keys = Array.from({ length: 3 }, (_, i) => {
      const key = document.createElement("div"); key.className = "pwc-key"; key.dataset.key = i;
      key.innerHTML = window.HackuleanKeyArt.svg;
      effects.append(key); return key;
    });
    const angles = [-18, 12, -7], positions = [28, 50, 72];
    let socket, switchButton;
    function exteriorReady() {
      [stage, exterior].forEach(node => { node.style.display = ""; node.classList.remove("pek-suction"); node.style.transform = ""; });
      exterior.querySelectorAll(".p7r-menu").forEach(menu => { menu.hidden = true; menu.style.display = "none"; });
      const bounds = red.getBoundingClientRect();
      socket = document.createElement("div"); socket.className = "pwc-socket"; socket.style.minHeight = `${Math.max(90, bounds.height)}px`;
      red.replaceWith(socket);
      switchButton = document.createElement("button"); switchButton.type = "button"; switchButton.disabled = true; switchButton.className = "pwc-switch";
      switchButton.setAttribute("aria-label", "Revealed switch, unavailable"); switchButton.innerHTML = '<span class="pwc-switch-lever"></span><small>SWITCH · OFFLINE</small>';
      socket.append(switchButton, red); red.classList.add("pwc-square-cover"); red.disabled = true;
      return socket.getBoundingClientRect();
    }
    function finish() {
      room.hidden = true; red.remove();
      animations.forEach(animation => animation.cancel());
      [stage, exterior].forEach(node => { node.style.transform = ""; node.style.pointerEvents = ""; });
      window.HackuleanLooseKeys.start({ keys, positions, angles, storageKey: KEY });
      effects.remove(); room.dataset.phase = "switch-revealed";
      window.HackuleanFastbootLocks.start({ stage, exterior, switchButton, room });
    }
    function burst(x, y, size = 1) {
      const flare = document.createElement("div"); flare.className = "pwc-explosion"; flare.style.left = `${x}px`; flare.style.top = `${y}px`; flare.style.setProperty("--blast-size", size); effects.append(flare);
      for (let i = 0; i < 12; i++) {
        const shard = document.createElement("i"); shard.className = "pwc-debris"; shard.style.left = `${x}px`; shard.style.top = `${y}px`; effects.append(shard);
        const angle = i * Math.PI / 6, distance = (60 + (i % 4) * 25) * size;
        animate(shard, [{ transform: "translate(0,0) rotate(0deg)", opacity: 1 }, { transform: `translate(${Math.cos(angle) * distance}px,${Math.sin(angle) * distance + 50}px) rotate(${i * 83}deg)`, opacity: 0 }], { duration: reduced ? 350 : 850, easing: "ease-out" });
        later(() => shard.remove(), 900);
      }
      later(() => flare.remove(), 900);
    }
    if (restored) { room.hidden = true; exteriorReady(); finish(); return; }
    room.dataset.phase = "warden-collapse";
    const keyStatus = room.querySelector(".pwb-header small"), feedback = room.querySelector(".pwb-feedback");
    if (keyStatus) keyStatus.textContent = "KEYS: DROPPED";
    if (feedback) feedback.textContent = "The Warden releases the keys. The chamber begins to destabilize.";
    const guard = room.querySelector(".pwb-guard").getBoundingClientRect();
    const x = guard.left + guard.width / 2, floor = innerHeight - 40;
    keys.forEach((key, i) => {
      const originX = x + (i - 1) * 14, originY = guard.bottom - 15;
      const endX = Math.max(35, Math.min(innerWidth - 35, x + i * 68));
      Object.assign(key.style, { left: `${originX}px`, top: `${originY}px` });
      animate(key, [{ transform: "translate(-50%,0) rotate(-12deg)" }, { transform: `translate(calc(-50% + ${endX - originX}px),${floor - originY}px) rotate(${angles[i]}deg)` }], { duration: 780 + i * 60, easing: "cubic-bezier(.5,0,1,1)" });
    });
    // Last key lands at 900ms; explosions start two seconds after that landing.
    later(() => {
      room.dataset.phase = "chamber-exploding";
      burst(innerWidth * .25, innerHeight * .35, 1.5);
      [[.72,.55],[.4,.75],[.8,.25],[.18,.68]].forEach(([px, py], i) => later(() => burst(innerWidth * px, innerHeight * py, 1.4), (i + 1) * 170));
      if (!reduced) animate(room, [{ transform: "translate(0,0)" }, { transform: "translate(-8px,5px)" }, { transform: "translate(7px,-5px)" }, { transform: "translate(0,0)" }], { duration: 180, iterations: 5 });
    }, 2900);
    later(() => {
      const target = exteriorReady(), cx = target.left + target.width / 2, cy = target.top + target.height / 2;
      const scale = Math.max(innerWidth / target.width, innerHeight / target.height) * 1.3;
      room.dataset.phase = "exiting-square"; keys.forEach(key => { key.style.visibility = "hidden"; });
      [stage, exterior].forEach(node => {
        node.style.transformOrigin = `${cx}px ${cy}px`; node.style.pointerEvents = "none";
        animate(node, [{ transform: `translate(${innerWidth / 2 - cx}px,${innerHeight / 2 - cy}px) scale(${scale})` }, { transform: "translate(0,0) scale(1)" }], { duration: reduced ? 700 : 1800, easing: "cubic-bezier(.2,.65,.3,1)" });
      });
      animate(room, [{ opacity: 1 }, { opacity: 0 }], { duration: 450 });
      later(() => { room.hidden = true; }, 450);
    }, 3950);
    later(() => {
      const bounds = socket.getBoundingClientRect(), cx = bounds.left + bounds.width / 2, cy = bounds.top + bounds.height / 2;
      room.dataset.phase = "square-exploding"; burst(cx, cy, 1.7);
      animations.filter(animation => keys.includes(animation.effect?.target)).forEach(animation => animation.cancel());
      keys.forEach((key, i) => {
        key.style.visibility = "visible"; key.style.left = `${cx}px`; key.style.top = `${cy}px`;
        const dx = innerWidth * positions[i] / 100 - cx, dy = innerHeight - 40 - cy;
        animate(key, [
          { transform: "translate(-50%,0) rotate(0deg)", easing: "ease-out" },
          { transform: `translate(calc(-50% + ${dx * .45}px),${-110 - i * 30}px) rotate(${100 + i * 35}deg)`, offset: .32, easing: "ease-in" },
          { transform: `translate(calc(-50% + ${dx}px),${dy}px) rotate(${360 + angles[i]}deg)` }
        ], { duration: 1100 + i * 100 });
      });
      animate(red, [{ transform: "translateY(0) rotate(0deg)", opacity: 1 }, { transform: `translateY(${innerHeight + 200}px) rotate(28deg)`, opacity: 1 }], { duration: 1100, delay: 200, easing: "ease-in" });
      later(finish, 1400);
    }, 5900);
    window.addEventListener("pagehide", () => { timers.forEach(clearTimeout); animations.forEach(animation => animation.cancel()); effects.remove(); }, { once: true });
  }
  window.HackuleanWardenCollapse = Object.freeze({ start, complete });
})();
