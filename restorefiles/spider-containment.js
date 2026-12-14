(() => {
  const KEY = "hackulean_puzzle03_containment";
  function start({ shell, scene, spiders, cage, place, delay }) {
    if (scene.dataset.containment) return;
    let saved;
    try { saved = JSON.parse(localStorage.getItem(KEY)); } catch (_) {}
    let phase = "trapped", blocks = Math.max(0, Math.min(3, Number(saved?.blocks) || 0));
    const moved = new Set(Array.isArray(saved?.moved) ? saved.moved.filter(i => Number.isInteger(i) && i > 0 && i < 10) : []);
    const timers = new Set(), controls = new AbortController();
    const free = spiders[0];
    let frame = 0, dragging = null, target = null, round = 0;
    let lastDestroyedAt = null;
    let terminal, log, alarm, marker, aimLine;
    scene.dataset.containment = phase;
    const on = (node, type, fn) => node.addEventListener(type, fn, { signal: controls.signal });
    function later(fn, ms) {
      const id = setTimeout(() => { timers.delete(id); fn(); }, ms);
      timers.add(id); return id;
    }
    function setPhase(next) { phase = next; scene.dataset.containment = next; }
    function save(stage = "active") {
      try { localStorage.setItem(KEY, JSON.stringify({ phase: stage, blocks, moved: [...moved], spiders: spiders.map(({ x, y }) => ({ x, y })) })); } catch (_) {}
    }
    function positionCage(spider) {
      place(spider);
      if (spider.cage?.isConnected) {
        spider.cage.style.left = `${spider.x * 100}%`; spider.cage.style.top = `${spider.y * 100}%`;
        spider.cage.dataset.spider = spider.index;
        spider.cage.setAttribute("aria-label", `Drag caged spider ${spider.index}`);
      }
    }
    if (Array.isArray(saved?.spiders)) spiders.forEach((spider, i) => {
      const point = saved.spiders[i];
      if (point && Number.isFinite(point.x) && Number.isFinite(point.y)) {
        spider.x = Math.max(.04, Math.min(.96, point.x)); spider.y = Math.max(.04, Math.min(.96, point.y));
      }
      positionCage(spider);
    });
    spiders.forEach(positionCage);
    const status = document.createElement("div"); status.className = "sc-status";
    status.hidden = true; scene.append(status);
    function updateStatus(text) { status.textContent = text || `CONTAINMENT BREACH — BLOCKS ${blocks}/3 · Drag a cage into its path`; }
    function line(a, b, className) {
      const node = document.createElement("div"); node.className = className;
      const x = a.x * innerWidth, y = a.y * innerHeight;
      Object.assign(node.style, { left: `${x}px`, top: `${y}px`, width: `${Math.hypot((b.x - a.x) * innerWidth, (b.y - a.y) * innerHeight)}px`, transform: `rotate(${Math.atan2((b.y - a.y) * innerHeight, (b.x - a.x) * innerWidth)}rad)` });
      scene.append(node); return node;
    }
    function laser(a, b, system = false) {
      const from = { x: a.x * innerWidth, y: a.y * innerHeight };
      const to = { x: b.x * innerWidth, y: b.y * innerHeight };
      window.HackuleanLaserPulse.fire(scene, from, to, { color: system ? "cyan" : "red", duration: 175, className: "sc-laser" });
    }
    function endDrag() {
      if (!dragging) return;
      dragging.spider.cage?.classList.remove("sc-dragging");
      const id = dragging.id, node = dragging.spider.cage;
      dragging = null;
      if (node?.hasPointerCapture(id)) node.releasePointerCapture(id);
      if (["aim", "dash", "attack", "recoil"].includes(phase)) save();
    }
    on(scene, "pointerdown", event => {
      const node = event.target.closest(".sm-cage[data-spider]");
      if (!node || !["aim", "dash", "attack", "recoil"].includes(phase) || event.button !== 0 || dragging) return;
      const spider = spiders[Number(node.dataset.spider)];
      if (!spider || spider === free) return;
      event.preventDefault();
      dragging = { spider, id: event.pointerId, dx: spider.x * innerWidth - event.clientX, dy: spider.y * innerHeight - event.clientY };
      node.setPointerCapture(event.pointerId); node.classList.add("sc-dragging");
    });
    on(scene, "pointermove", event => {
      if (!dragging || dragging.id !== event.pointerId) return;
      event.preventDefault();
      const spider = dragging.spider;
      spider.x = Math.max(36, Math.min(innerWidth - 36, event.clientX + dragging.dx)) / innerWidth;
      spider.y = Math.max(36, Math.min(innerHeight - 36, event.clientY + dragging.dy)) / innerHeight;
      moved.add(spider.index); positionCage(spider);
    });
    on(scene, "pointerup", endDrag); on(scene, "pointercancel", endDrag);
    on(scene, "lostpointercapture", endDrag); on(window, "blur", endDrag);
    function activateAlarm() {
      alarm = document.createElement("div"); alarm.className = "sc-alarm"; scene.append(alarm);
      status.hidden = false; updateStatus();
    }
    function escape(animate) {
      setPhase("recoil"); activateAlarm();
      free.node.classList.remove("sm-captured"); free.node.classList.add("sc-escapee");
      if (animate && free.cage) {
        free.cage.classList.add("sc-cage-breaking");
        later(() => free.cage.remove(), 650);
      } else free.cage?.remove();
      save(); later(aim, animate ? 850 : 100);
    }
    function aim() {
      if (blocks >= 3) { finale(); return; }
      endDrag(); setPhase("aim"); updateStatus();
      free.node.style.transition = "left .45s linear, top .45s linear";
      free.x = .4 + Math.random() * .2; free.y = .35 + Math.random() * .3; place(free);
      const side = (round++ + Math.floor(Math.random() * 4)) % 4;
      const across = .18 + Math.random() * .64;
      target = side === 0 ? { x: .015, y: across } : side === 1 ? { x: .985, y: across } : side === 2 ? { x: across, y: .015 } : { x: across, y: .985 };
      marker = document.createElement("div"); marker.className = "sc-edge-target";
      marker.style.left = `${target.x * 100}%`; marker.style.top = `${target.y * 100}%`;
      marker.dataset.x = target.x; marker.dataset.y = target.y; scene.append(marker);
      aimLine = line(free, target, "sc-aim-line");
      later(dash, 1800);
    }
    function dash() {
      setPhase("dash"); aimLine?.remove();
      free.node.style.transition = "none";
      const origin = { x: free.x, y: free.y };
      let last = null, elapsed = 0;
      function step(now) {
        const dt = last === null ? 0 : Math.min(40, now - last); last = now;
        if (!document.hidden) elapsed += dt;
        const progress = Math.min(1, elapsed / 1700);
        free.x = origin.x + (target.x - origin.x) * progress;
        free.y = origin.y + (target.y - origin.y) * progress; place(free);
        const blocker = progress > .1 && spiders.slice(1).find(spider => moved.has(spider.index) && Math.abs((spider.x - free.x) * innerWidth) < 47 && Math.abs((spider.y - free.y) * innerHeight) < 47);
        if (blocker) {
          endDrag(); marker.remove(); blocks++; setPhase("recoil"); updateStatus(); save();
          blocker.cage.classList.add("sc-block-impact");
          later(() => blocker.cage.classList.remove("sc-block-impact"), 500);
          free.node.classList.add("sa-punching");
          later(() => { free.node.classList.remove("sa-punching"); if (blocks === 3) finale(); else aim(); }, 750);
        } else if (progress === 1) { marker.remove(); edgeAttack(); }
        else frame = requestAnimationFrame(step);
      }
      frame = requestAnimationFrame(step);
    }
    function edgeAttack() {
      setPhase("attack"); shell.classList.add("sc-page-hit");
      updateStatus(`EDGE BREACH — BLOCKS ${blocks}/3 · Hostile download detected`);
      later(() => shell.classList.remove("sc-page-hit"), 550);
      const cover = document.createElement("div"); cover.className = "sm-download sc-attack-cover"; cover.textContent = "DOWNLOAD NOW";
      const x = Math.max(.15, Math.min(.85, target.x)), y = .82;
      cover.style.left = `${x * 100}%`; cover.style.top = `${y * 100}%`; scene.append(cover);
      const machine = document.createElement("div"); machine.className = "sc-attack-machine";
      machine.innerHTML = '<div class="sc-barrel"></div><span>BREACH ARRAY</span>';
      machine.style.left = `${x * 100}%`; machine.style.top = `${y * 100}%`;
      later(() => {
        scene.append(machine); cover.classList.add("sc-cover-open");
        later(() => cover.remove(), 800);
        [1, 4, 7].forEach((index, shot) => later(() => {
          const spider = spiders[index];
          laser({ x, y }, spider);
          const shield = document.createElement("div"); shield.className = "sc-shield";
          shield.style.left = `${spider.x * 100}%`; shield.style.top = `${spider.y * 100}%`; scene.append(shield);
          updateStatus("SYSTEM: ATTACK BLOCKED · REPLACING CONTAINMENT");
          later(() => {
            if (dragging?.spider === spider) endDrag();
            spider.cage.remove(); cage(spider, true); positionCage(spider);
            later(() => spider.cage.classList.remove("sm-cage-dropping"), 700);
            shield.remove();
          }, 450);
        }, 500 + shot * 650));
        later(() => {
          laser({ x: .02, y: .02 }, { x, y }, true);
          machine.classList.add("sc-destroyed");
          later(() => { machine.remove(); save(); aim(); }, 650);
        }, 2800);
      }, 1400);
    }
    function makeTerminal() {
      if (terminal) return;
      terminal = document.createElement("section"); terminal.className = "sc-terminal";
      terminal.setAttribute("aria-label", "Automatic recovery terminal");
      terminal.innerHTML = '<header>SYSTEM RECOVERY // AUTOMATED</header><div class="sc-command-log"></div>';
      log = terminal.querySelector(".sc-command-log"); scene.append(terminal);
    }
    function print(text, hacked = false) {
      const row = document.createElement("div"); row.textContent = text;
      if (hacked) row.className = "sc-hacked-command";
      log.append(row); while (log.children.length > 28) log.firstElementChild.remove();
      log.scrollTop = log.scrollHeight;
    }
    function finale() {
      endDrag(); setPhase("finale"); save("finale");
      marker?.remove(); aimLine?.remove(); status.hidden = true; makeTerminal();
      print("root@recovery:~# verify --containment");
      later(() => print("3 interceptions confirmed. Starting recovery..."), 700);
      later(() => print("root@recovery:~# restore --system --safe"), 1400);
      later(() => {
        const r = terminal.getBoundingClientRect();
        free.node.style.transition = "left .6s linear, top .6s linear";
        free.x = (r.left + r.width / 2) / innerWidth; free.y = r.top / innerHeight; place(free);
      }, 1800);
      later(() => {
        terminal.classList.add("sc-terminal-hacked"); free.node.classList.add("sa-punching");
        print("INJECTED: recovery --override --release-all", true);
        print("containment.lock = false; payload.resume()", true);
        spiders.slice(1).forEach((spider, i) => {
          spider.cage.classList.add("sc-cage-breaking");
          spider.node.classList.remove("sm-captured");
          later(() => {
            spider.cage.remove(); spider.node.style.transition = "left 1s linear, top 1s linear";
            spider.x = .1 + (i % 5) * .18; spider.y = .25 + Math.floor(i / 5) * .25; place(spider);
          }, 500);
        });
      }, 2700);
      later(() => {
        print("SYSTEM DEFENSE: TARGETING ALL HOSTILE PROCESSES");
        spiders.forEach((spider, i) => later(() => {
          laser({ x: i % 2 ? .98 : .02, y: .02 }, spider, true);
          spider.node.classList.add("sc-destroyed");
          later(() => { spider.node.remove(); if (i === spiders.length - 1) lastDestroyedAt = performance.now(); }, 550);
        }, i * 180));
        later(hackedEnding, 2400);
      }, 4400);
    }
    function hackedEnding() {
      setPhase("hacked"); save("hacked");
      alarm?.remove(); shell.classList.remove("sc-page-hit"); status.remove();
      scene.querySelectorAll(".sm-spider,.sm-cage,.sm-machine,.sc-attack-machine,.sc-attack-cover,.sc-shield,.sc-laser,.sc-edge-target,.sc-aim-line").forEach(node => node.remove());
      makeTerminal(); terminal.classList.add("sc-terminal-hacked");
      terminal.querySelector("header").textContent = "RECOVERY // COMMAND STREAM COMPROMISED";
      print("Hostile entities removed. Injected command queue still active.");
      const commands = ["root@recovery:~# recovery --override --unsafe", "[injected] remount /system --force", "[injected] restore --source=unknown --keep-running", "[injected] containment.disable_checks()", "ERROR: trusted recovery unavailable; retrying injected queue..."];
      let index = 0;
      function stream() { if (!terminal.isConnected) return; print(commands[index++ % commands.length], true); later(stream, 850); }
      stream();
      window.HackuleanSpiderRefresh.start({ shell, scene, terminal, spiderMarkup: free.node.innerHTML, delay: lastDestroyedAt === null ? 10000 : Math.max(0, 10000 - (performance.now() - lastDestroyedAt)) });
    }
    on(window, "pagehide", () => {
      endDrag(); timers.forEach(clearTimeout); cancelAnimationFrame(frame); controls.abort();
    });
    on(window, "resize", () => { spiders.forEach(positionCage); });
    if (saved?.phase === "hacked") hackedEnding();
    else if (saved?.phase === "finale" || blocks === 3) { free.cage?.remove(); activateAlarm(); finale(); }
    else if (saved?.phase === "active") escape(false);
    else later(() => escape(true), delay);
  }
  window.HackuleanContainment = Object.freeze({ start });
})();
