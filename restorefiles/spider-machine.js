(() => {
  const KEY = "hackulean_puzzle03_machine";
  function start({ shell, underlay, spiderMarkup, delay }) {
    if (shell.querySelector(".sm-scene")) return;
    let saved;
    try { saved = JSON.parse(localStorage.getItem(KEY)); } catch (_) {}
    const captured = saved?.phase === "captured";
    const scene = document.createElement("div");
    scene.className = "sm-scene";
    shell.append(scene);
    const badge = underlay.querySelector(".recovery-badge");
    const controls = new AbortController();
    let phase = "waiting", spiders = [], hazards = [], timers = new Set(), frame = 0;
    let pointer = null, lastTime = 0, elapsed = 0, rainTime = 0, switchButton;
    const on = (node, type, fn) => node.addEventListener(type, fn, { signal: controls.signal });
    function later(fn, ms) {
      const id = setTimeout(() => { timers.delete(id); fn(); }, ms);
      timers.add(id);
    }
    function stopMotion() {
      timers.forEach(clearTimeout); timers.clear(); cancelAnimationFrame(frame);
      underlay.querySelectorAll(".sm-tugged").forEach(node => node.classList.remove("sm-tugged"));
    }
    const machine = document.createElement("div");
    machine.className = "sm-machine";
    machine.hidden = true;
    machine.innerHTML = '<div class="sm-machine-lights">● ● ●</div><output>STANDBY</output><div class="sm-hatch"></div>';
    scene.append(machine);
    const output = machine.querySelector("output");
    function makeDownload() {
      const button = document.createElement("button");
      button.type = "button"; button.className = "sm-download";
      button.textContent = "DOWNLOAD NOW";
      return button;
    }
    function revealSwitch(animate) {
      if (switchButton) return;
      const r = badge.getBoundingClientRect();
      if (animate) {
        const fragment = document.createElement("div");
        fragment.className = "sb-falling-part"; fragment.textContent = badge.textContent;
        Object.assign(fragment.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px`, color: "#ffcc66" });
        scene.append(fragment); later(() => fragment.remove(), 1500);
      }
      badge.style.visibility = "hidden";
      switchButton = document.createElement("button");
      switchButton.type = "button"; switchButton.className = "sm-switch";
      switchButton.setAttribute("role", "switch");
      switchButton.setAttribute("aria-label", "Emergency containment");
      switchButton.setAttribute("aria-checked", "false");
      switchButton.textContent = "OFF";
      scene.append(switchButton); positionSwitch();
      on(switchButton, "click", capture);
    }
    function positionSwitch() {
      if (!switchButton) return;
      const r = badge.getBoundingClientRect();
      switchButton.style.left = `${r.left}px`; switchButton.style.top = `${r.top}px`;
    }
    function spawn(index, point) {
      const node = document.createElement("div");
      node.className = "sa-spider sm-spider"; node.innerHTML = spiderMarkup;
      const r = machine.getBoundingClientRect();
      const spider = { node, x: point?.x ?? (r.left + r.width / 2) / innerWidth, y: point?.y ?? (r.top + 35) / innerHeight, target: null, index };
      spiders.push(spider); scene.append(node); place(spider);
      return spider;
    }
    function place(spider) {
      spider.node.style.left = `${spider.x * 100}%`; spider.node.style.top = `${spider.y * 100}%`;
    }
    function assignTargets() {
      const parts = [...underlay.querySelectorAll("h1, .recovery-message, .recovery-status dt, .recovery-status dd, .recovery-status button, .recovery-prompt")];
      spiders.forEach((spider, i) => { spider.target = parts[i % parts.length]; });
    }
    function beginMachine() {
      stopMotion(); phase = "loading"; scene.dataset.phase = phase;
      scene.querySelectorAll(".sm-spider,.sm-hazard,.sm-switch,.sm-cage,.sb-falling-part").forEach(node => node.remove());
      spiders = []; hazards = []; switchButton = null; badge.style.visibility = "";
      elapsed = 0; rainTime = 0; lastTime = 0;
      machine.classList.remove("sm-machine-falling");
      machine.hidden = false; output.textContent = "Loading viruses...";
      later(() => { output.textContent = "Building spider payload..."; }, 900);
      later(() => {
        output.textContent = "Releasing spiders...";
        for (let i = 0; i < 10; i++) later(() => {
          const spider = spawn(i);
          spider.node.classList.add("sm-jumping");
          const origin = { x: spider.x, y: spider.y };
          spider.x = .1 + (i % 5) * .2; spider.y = .4 + Math.floor(i / 5) * .25;
          spider.node.style.setProperty("--jump-x", `${(origin.x - spider.x) * innerWidth}px`);
          spider.node.style.setProperty("--jump-y", `${(origin.y - spider.y) * innerHeight}px`);
          place(spider);
          later(() => spider.node.classList.remove("sm-jumping"), 500);
          if (i === 9) later(() => {
            phase = "scramble"; scene.dataset.phase = phase;
            output.textContent = "10 / 10 ACTIVE"; assignTargets();
            machine.classList.add("sm-machine-falling");
            later(() => { machine.hidden = true; }, 1400);
            frame = requestAnimationFrame(tick);
          }, 500);
        }, i * 180);
      }, 1800);
    }
    function dropHazard() {
      const node = makeDownload(); node.disabled = true; node.classList.add("sm-hazard");
      scene.append(node);
      const width = node.offsetWidth;
      const hazard = { node, x: Math.random() * Math.max(0, innerWidth - width), y: -100, speed: 180 + Math.random() * 130, tilt: Math.random() * 30 - 15 };
      hazards.push(hazard);
    }
    function tick(now) {
      const dt = lastTime ? Math.min(40, now - lastTime) : 0; lastTime = now;
      if (document.hidden) { frame = requestAnimationFrame(tick); return; }
      elapsed += dt; rainTime += dt;
      if (rainTime >= 650) { rainTime = 0; dropHazard(); }
      if (phase === "scramble" && elapsed >= 10000) {
        phase = "punch"; scene.dataset.phase = phase;
        spiders[0].target = badge;
      }
      for (const spider of spiders) {
        const r = spider.target.getBoundingClientRect();
        const tx = Math.max(30, Math.min(innerWidth - 30, r.left + r.width / 2));
        const ty = Math.max(30, Math.min(innerHeight - 30, r.top + r.height / 2));
        const dx = tx - spider.x * innerWidth, dy = ty - spider.y * innerHeight;
        const distance = Math.hypot(dx, dy), step = Math.min(distance, dt * .4);
        if (distance > 4) { spider.x += dx / distance * step / innerWidth; spider.y += dy / distance * step / innerHeight; }
        else if (phase === "punch" && spider.index === 0) {
          spider.node.classList.add("sa-punching");
          revealSwitch(true); phase = "switch"; scene.dataset.phase = phase;
        } else if (spider.target !== badge) spider.target.classList.add("sm-tugged");
        place(spider);
      }
      for (const hazard of hazards) {
        hazard.y += hazard.speed * dt / 1000;
        hazard.node.style.transform = `translate(${hazard.x}px, ${hazard.y}px) rotate(${hazard.tilt + hazard.y / 25}deg)`;
        const r = hazard.node.getBoundingClientRect();
        if (pointer && pointer.x >= r.left && pointer.x <= r.right && pointer.y >= r.top && pointer.y <= r.bottom) {
          beginMachine();
          scene.classList.add("sm-hit"); later(() => scene.classList.remove("sm-hit"), 400);
          return;
        }
        if (hazard.y > innerHeight + 180) hazard.node.remove();
      }
      hazards = hazards.filter(h => h.node.isConnected);
      frame = requestAnimationFrame(tick);
    }
    function cage(spider, animate) {
      const node = document.createElement("div");
      node.className = "sm-cage" + (animate ? " sm-cage-dropping" : "");
      node.style.left = `${spider.x * 100}%`; node.style.top = `${spider.y * 100}%`;
      scene.append(node);
      spider.cage = node;
      spider.node.classList.add("sm-captured");
      spider.node.classList.remove("sa-punching");
    }
    function capture() {
      if (phase !== "switch") return;
      phase = "captured"; scene.dataset.phase = phase; stopMotion();
      machine.hidden = true;
      scene.querySelectorAll(".sb-falling-part").forEach(node => node.remove());
      hazards.forEach(h => h.node.remove()); hazards = [];
      switchButton.textContent = "ON"; switchButton.setAttribute("aria-checked", "true"); switchButton.disabled = true;
      output.textContent = "CONTAINMENT ACTIVE";
      spiders.forEach(spider => cage(spider, true));
      try { localStorage.setItem(KEY, JSON.stringify({ phase, spiders: spiders.map(({ x, y }) => ({ x, y })) })); } catch (_) {}
      window.HackuleanContainment.start({ shell, scene, spiders, cage, place, delay: captured ? 5000 : 5700 });
    }
    on(document, "pointermove", event => { pointer = { x: event.clientX, y: event.clientY }; });
    on(document, "pointerout", event => { if (!event.relatedTarget) pointer = null; });
    on(window, "blur", () => { pointer = null; });
    on(window, "resize", positionSwitch);
    on(window, "pagehide", () => { stopMotion(); controls.abort(); });
    if (captured) {
      underlay.classList.remove("sm-flickering"); machine.hidden = false;
      for (let i = 0; i < 10; i++) {
        const point = saved.spiders?.[i];
        spawn(i, point && Number.isFinite(point.x) && Number.isFinite(point.y) ? { x: Math.max(.04, Math.min(.96, point.x)), y: Math.max(.04, Math.min(.96, point.y)) } : { x: .1 + i % 5 * .2, y: .4 + Math.floor(i / 5) * .25 });
      }
      revealSwitch(false); phase = "switch"; capture();
      scene.querySelectorAll(".sm-cage").forEach(node => node.classList.remove("sm-cage-dropping"));
    } else {
      scene.dataset.phase = "waiting";
      const dropDelay = Math.max(2000, delay);
      later(() => underlay.classList.add("sm-flickering"), dropDelay - 2000);
      later(() => {
        const button = makeDownload(); button.classList.add("sm-cover", "sm-cover-dropping");
        button.disabled = true; scene.append(button);
        later(() => { underlay.classList.remove("sm-flickering"); button.classList.remove("sm-cover-dropping"); button.disabled = false; }, 1400);
        on(button, "click", () => {
          button.disabled = true; button.classList.remove("sm-cover-dropping");
          machine.hidden = false; button.classList.add("sm-cover-falling");
          later(() => { button.remove(); beginMachine(); }, 1400);
        });
      }, dropDelay);
    }
  }
  window.HackuleanSpiderMachine = Object.freeze({ start });
})();
