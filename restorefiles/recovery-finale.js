(() => {
  const KEY = "hackulean_puzzle03_recovery_finale";
  const phases = ["buttons", "retrieval", "scan", "circuits", "dodge", "infection", "recharge", "glitch", "red-buttons", "title", "portal", "suction"];
  function start({ shell, scene, underlay, spiderMarkup }) {
    if (scene.querySelector(".rf-layer")) return;
    let saved;
    try { saved = JSON.parse(localStorage.getItem(KEY)); } catch (_) {}
    let phase = phases.includes(saved?.phase) ? saved.phase : "buttons";
    let fallen = Array.isArray(saved?.fallen) ? [...new Set(saved.fallen.filter(i => Number.isInteger(i) && i >= 0 && i < 3))] : [];
    const buttons = [...underlay.querySelectorAll(".recovery-status button")];
    const title = underlay.querySelector("h1");
    const layer = document.createElement("div"); layer.className = "rf-layer"; scene.append(layer);
    const status = document.createElement("div"); status.className = "rf-status"; status.hidden = true; layer.append(status);
    const controls = new AbortController(), timers = new Set();
    let terminal, output, streamTimer = 0, frame = 0, lastTime = 0;
    let pointer = null, actor = null, scanner = null, targets = [], found = 0;
    let cage = null, cagePosition = null, dragging = null, trapped = false, lane = null, laneClock = 0, shotClock = 0;
    let escapeDone = false, escaped = null, cursor = null, portal = null;
    let escapeStarted = false, exitCover = null, exitPath = null;
    let escapeFrame = 0, transitioning = false, glitchFinishing = false;
    let stopGame = null, pendingFragments = null;
    let pullRig = null;
    const on = (node, type, fn) => node.addEventListener(type, fn, { signal: controls.signal });
    function later(fn, ms) { const id = setTimeout(() => { timers.delete(id); fn(); }, ms); timers.add(id); return id; }
    function save(checkpoint = phase) { try { localStorage.setItem(KEY, JSON.stringify({ phase: checkpoint, fallen })); } catch (_) {} }
    function tell(text) { status.hidden = !text; status.textContent = text; }
    function position(node) { const r = node.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }
    function put(node, point) { node.style.left = `${point.x}px`; node.style.top = `${point.y}px`; }
    function setPhase(next) { phase = next; layer.dataset.phase = next; save(); }
    function transition(ms) {
      transitioning = true; layer.dataset.transitioning = "true";
      later(() => { transitioning = false; delete layer.dataset.transitioning; }, ms);
    }
    function updateButtons() {
      const infected = ["recharge", "glitch", "red-buttons", "title", "portal", "suction"].includes(phase);
      buttons.forEach((button, i) => {
        button.disabled = false;
        button.style.visibility = fallen.includes(i) ? "hidden" : "";
        button.classList.toggle("rf-infected", infected);
      });
    }
    function fall(node) {
      const r = node.getBoundingClientRect(), style = getComputedStyle(node);
      const debris = document.createElement("div"); debris.className = "rf-debris";
      debris.textContent = node.textContent;
      Object.assign(debris.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px`, font: style.font, color: style.color, background: style.background, border: style.border, borderRadius: style.borderRadius, padding: style.padding, letterSpacing: style.letterSpacing, textTransform: style.textTransform, textAlign: style.textAlign, textShadow: style.textShadow });
      layer.append(debris); node.style.visibility = "hidden";
      later(() => debris.remove(), 1400);
    }
    function spawn(point, className = "") {
      const node = document.createElement("div"); node.className = `sa-spider rf-spider ${className}`; node.innerHTML = spiderMarkup;
      put(node, point); layer.append(node); return node;
    }
    function laser(to, from = { x: 12, y: 12 }, hostile = false) {
      window.HackuleanLaserPulse.fire(layer, from, to, { color: hostile ? "red" : "cyan", duration: 190, className: "rf-laser" });
    }
    function makeTerminal() {
      if (terminal?.isConnected) return;
      terminal = document.createElement("section"); terminal.className = "sc-terminal sc-terminal-hacked rf-terminal";
      terminal.setAttribute("aria-label", "Hacked recovery terminal");
      terminal.innerHTML = '<header>RECOVERY // INJECTED COMMANDS ACTIVE</header><div class="sc-command-log"></div>';
      output = terminal.querySelector(".sc-command-log"); layer.append(terminal);
      let index = 0;
      const commands = ["[injected] recovery --override --unsafe", "[injected] payload.resume()", "[injected] restore --source=unknown", "[injected] containment.disable_checks()"];
      function stream() {
        if (!terminal?.isConnected) return;
        const row = document.createElement("div"); row.className = "sc-hacked-command"; row.textContent = commands[index++ % commands.length];
        output.append(row); while (output.children.length > 20) output.firstElementChild.remove(); output.scrollTop = output.scrollHeight;
      }
      stream(); streamTimer = setInterval(stream, 750);
    }
    function removeTerminal() { clearInterval(streamTimer); terminal?.remove(); }
    function releaseDrag() {
      if (!dragging) return;
      const id = dragging.id; dragging = null;
      if (cage?.hasPointerCapture(id)) cage.releasePointerCapture(id);
      cage?.classList.remove("rf-dragging");
    }
    function cleanSegment() {
      if (pullRig) { if (terminal?.isConnected) layer.append(terminal); pullRig.remove(); pullRig = null; }
      stopGame?.(); stopGame = null;
      pendingFragments?.forEach(shard => shard.node.remove()); pendingFragments = null;
      releaseDrag(); timers.forEach(clearTimeout); timers.clear(); cancelAnimationFrame(frame);
      cancelAnimationFrame(escapeFrame); transitioning = false; delete layer.dataset.transitioning;
      layer.querySelectorAll(".rf-spider,.rf-laser,.rf-scanner,.rf-scanline,.rf-cage,.rf-lane,.rf-glitch-cursor,.rf-terminal-piece,.rf-debris,.rf-cut-guide,.rf-cut-beam,.rf-exit-cover,.rf-escape-path,.rf-glitch-pulse").forEach(node => node.remove());
      actor = null; targets = []; scanner = null; cage = null; lane = null; cursor = null; escaped = null;
      lastTime = 0; found = 0; trapped = false;
      exitCover = null; exitPath = null;
      buttons.forEach(button => button.classList.remove("rf-rebuilding"));
    }
    function enter(next) { cleanSegment(); setPhase(next); updateButtons(); }
    function retrieve() {
      enter("retrieval"); tell("SYSTEM: UNAUTHORIZED PROCESS DETECTED");
      actor = spawn(position(buttons[2]), "rf-returning-spider");
      actor.style.transition = "width .8s ease-out, height .8s ease-out, left 1.2s linear, top 1.2s linear";
      later(() => actor.classList.add("rf-grown"), 1400);
      later(() => put(actor, { x: innerWidth / 2, y: innerHeight + 70 }), 2600);
      later(() => {
        makeTerminal();
        const r = terminal.getBoundingClientRect();
        const gripPoint = { x: r.left + r.width / 2, y: r.top - 38 };
        pullRig = document.createElement("div"); pullRig.className = "rf-pull-rig";
        pullRig.style.setProperty("--pull-distance", `${innerHeight - r.top + 80}px`);
        const grips = document.createElement("div"); grips.className = "rf-terminal-grips";
        grips.innerHTML = '<svg viewBox="0 0 120 68" aria-hidden="true"><path d="M40 34 Q32 47 30 62 L30 67 L40 67 M80 34 Q88 47 90 62 L90 67 L80 67"/></svg>';
        grips.style.left = `${gripPoint.x - 60}px`; grips.style.top = `${r.top - 67}px`;
        actor.style.transition = "none"; actor.classList.add("hk-spider-hauling"); put(actor, gripPoint);
        pullRig.append(terminal, grips, actor); layer.append(pullRig);
        later(() => {
          pullRig.style.animation = "none";
          layer.append(terminal, actor); put(actor, gripPoint); actor.classList.remove("hk-spider-hauling");
          pullRig.remove(); pullRig = null;
        }, 3200);
      }, 4400);
      later(() => {
        laser(position(actor)); actor.style.transition = "left .9s linear, top .9s linear";
        put(actor, { x: innerWidth - 30, y: innerHeight + 65 }); tell("TARGET HIDING · STARTING HEALTH CHECK");
      }, 8600);
      later(scan, 11200);
    }
    function scan() {
      enter("scan"); makeTerminal(); tell("HEALTH CHECK · 0/8 · Illuminate the spiders");
      transition(650);
      scanner = document.createElement("div"); scanner.className = "rf-scanner rf-scan-entering";
      layer.append(scanner);
      const band = document.createElement("div"); band.className = "rf-scanline"; layer.append(band);
      later(() => {
        scanner.classList.remove("rf-scan-entering");
        for (let i = 0; i < 8; i++) {
          const point = { x: (.14 + (i % 4) * .24) * innerWidth, y: (.28 + Math.floor(i / 4) * .4) * innerHeight };
          const node = spawn(point, "rf-hidden-spider"); node.dataset.scanSpider = i;
          targets.push({ node, ...point, hold: 0, dead: false });
        }
        frame = requestAnimationFrame(tick);
      }, 650);
    }
    function scanComplete() {
      cancelAnimationFrame(frame); transition(1000);
      scanner.classList.remove("rf-scan-entering"); scanner.classList.add("rf-scan-leaving");
      layer.querySelector(".rf-scanline")?.remove();
      later(() => scanner?.remove(), 650);
      tell("HEALTH CHECK PASSED · RECOVERY CIRCUITS NEED REPAIR");
      save("circuits"); later(circuits, 1000);
    }
    function circuits() {
      enter("circuits"); makeTerminal(); tell("REPAIR THE THREE RECOVERY CIRCUITS");
      transition(650);
      stopGame = window.HackuleanRecoveryGames.circuits({
        layer, isInteractive: () => !transitioning,
        onConnected(index) {
          fallen = fallen.filter(i => i !== index); updateButtons(); buttons[index].classList.add("rf-rebuilding");
        },
        onComplete() {
          fallen = []; save("dodge"); transition(1100); tell("CIRCUITS RESTORED · RECOVERY CONTROLS REBUILT");
          later(() => layer.querySelector(".rg-circuit-panel")?.classList.add("rg-panel-exiting"), 450);
          later(dodge, 1100);
        },
      });
    }
    function dodge() {
      fallen = []; enter("dodge"); makeTerminal(); tell("CAPTURE THE SPIDER · Drag its cage into the cyan laser lane");
      transition(1700);
      cagePosition = { x: innerWidth * .25, y: innerHeight * .52 };
      cage = document.createElement("div"); cage.className = "sm-cage rf-cage rf-game-entering";
      cage.setAttribute("aria-label", "Drag empty cage to capture spider"); layer.append(cage); put(cage, cagePosition);
      actor = spawn({ x: innerWidth - 30, y: innerHeight + 65 }, "rf-returning-spider rf-grown rf-dodging-spider rf-emerging");
      const emergence = { x: innerWidth * .7, y: innerHeight * .35 };
      later(() => { actor.style.transition = "left 1.6s linear, top 1.6s linear"; put(actor, emergence); }, 50);
      lane = document.createElement("div"); lane.className = "rf-lane rf-game-entering"; lane.style.left = "15%";
      lane.innerHTML = "<span>SYSTEM LASER</span>"; layer.append(lane);
      later(() => { cage.classList.remove("rf-game-entering"); lane.classList.remove("rf-game-entering"); }, 650);
      laneClock = 0; shotClock = 0;
      on(cage, "pointerdown", event => {
        if (transitioning || phase !== "dodge" || cage.classList.contains("sc-destroyed") || event.button !== 0) return;
        event.preventDefault(); dragging = { id: event.pointerId, dx: cagePosition.x - event.clientX, dy: cagePosition.y - event.clientY };
        cage.setPointerCapture(event.pointerId); cage.classList.add("rf-dragging");
      });
      on(cage, "lostpointercapture", releaseDrag);
      later(() => {
        actor.style.transition = "none"; put(actor, emergence); actor.classList.remove("rf-emerging");
        frame = requestAnimationFrame(tick);
      }, 1700);
    }
    function checkCapture() {
      if (!actor || actor.classList.contains("rf-emerging") || !cage || trapped) return;
      const point = position(actor);
      if (Math.hypot(point.x - cagePosition.x, point.y - cagePosition.y) < 42) {
        trapped = true; actor.style.transition = "none"; put(actor, cagePosition);
        cage.setAttribute("aria-label", "Drag captured spider into system laser");
        tell("SPIDER CAPTURED · Move the cage into the cyan beam");
      }
    }
    function capturedHit() {
      cancelAnimationFrame(frame); releaseDrag();
      laser(cagePosition, { x: innerWidth * .15, y: 0 });
      actor.classList.add("sc-destroyed"); cage.classList.add("sc-destroyed");
      save("infection");
      tell("HOSTILE ENTITY DESTROYED · COMMAND STREAM STILL ACTIVE");
      later(infection, 650);
    }
    function infection() {
      enter("infection"); makeTerminal(); tell("WARNING: RECOVERY CONTROLS UNDER ATTACK");
      buttons.forEach((button, i) => later(() => {
        laser(position(button), position(terminal), true); button.classList.add("rf-infected");
      }, 1000 + i * 1300));
      later(() => {
        tell("SYSTEM: ISOLATING HOSTILE TERMINAL");
        const r = terminal.getBoundingClientRect();
        const guide = document.createElement("div"); guide.className = "rf-cut-guide";
        Object.assign(guide.style, { left: `${r.left}px`, top: `${r.top + r.height / 2}px`, width: `${r.width}px` }); layer.append(guide);
        const y = r.top + r.height / 2;
        window.HackuleanLaserPulse.fire(layer, { x: r.left, y }, { x: r.right, y },
          { color: "cyan", duration: 1200, className: "rf-cut-beam" });
      }, 5200);
      later(() => {
        const r = terminal.getBoundingClientRect();
        layer.querySelectorAll(".rf-cut-guide,.rf-cut-beam").forEach(node => node.remove());
        for (let i = 0; i < 2; i++) {
          const piece = document.createElement("div"); piece.className = `rf-terminal-piece rf-terminal-piece-${i}`;
          Object.assign(piece.style, { left: `${r.left}px`, top: `${r.top + i * r.height / 2}px`, width: `${r.width}px`, height: `${r.height / 2}px` });
          const copy = terminal.cloneNode(true); copy.className = "sc-terminal sc-terminal-hacked rf-split-copy";
          Object.assign(copy.style, { position: "absolute", left: "0", right: "auto", bottom: "auto", top: `${-i * r.height / 2}px`, width: `${r.width}px`, height: `${r.height}px` });
          piece.append(copy); layer.append(piece);
        }
        pendingFragments = window.HackuleanRecoveryGames.fragments(layer, { x: r.left + r.width / 2, y: r.top + r.height / 2 });
        removeTerminal(); save("recharge"); tell("TERMINAL SEVERED · GLITCH FRAGMENTS RELEASED");
      }, 6500);
      later(recharge, 9500);
    }
    function recharge() {
      const shards = pendingFragments; pendingFragments = null;
      enter("recharge"); removeTerminal();
      transition(650);
      stopGame = window.HackuleanRecoveryGames.recharge({ layer, buttons, spiderMarkup, shards, isInteractive: () => !transitioning,
        onProgress(count, hit) { tell(`${hit ? "HIT — RECHARGE RESET" : "COLLECT THE FRAGMENTS · DODGE THE SPIDERS"} · ${count}/6`); },
        onComplete(spiders) { glitch(spiders); },
      });
    }
    function glitch(existingSpiders = null) {
      enter("glitch"); removeTerminal(); escapeDone = false; escapeStarted = false; glitchFinishing = false;
      transition(existingSpiders ? 1000 : 650);
      if (existingSpiders) {
        const pulse = document.createElement("div"); pulse.className = "rf-glitch-pulse";
        put(pulse, pointer || { x: innerWidth / 2, y: innerHeight / 2 }); layer.append(pulse);
        later(() => pulse.remove(), 1000);
      }
      tell("GLITCH RESTORED · Hover over spiders · 0/11");
      cursor = document.createElement("div"); cursor.className = "hk-cursor-glitch rf-glitch-cursor"; cursor.hidden = true; layer.append(cursor);
      for (let i = 0; i < 12; i++) {
        if (existingSpiders) {
          const spider = existingSpiders[i]; spider.node.className = "sa-spider rf-spider rf-glitch-spider"; spider.node.dataset.glitchSpider = i;
          targets.push(spider); continue;
        }
        const point = position(buttons[i % 3]);
        const node = spawn(point, "rf-glitch-spider"); node.dataset.glitchSpider = i;
        const angle = (i + .5) * Math.PI * 2 / 12;
        targets.push({ node, ...point, vx: Math.cos(angle) * 80, vy: Math.sin(angle) * 80, dead: false });
      }
      frame = requestAnimationFrame(tick);
    }
    function hideSurvivor() {
      if (escapeStarted) return;
      const survivor = targets.find(target => !target.dead);
      if (!survivor) return;
      escapeStarted = true;
      survivor.escaping = true; escaped = survivor.node; escaped.classList.add("rf-escaping-spider");
      tell("THE LAST SPIDER IS RETREATING");
      const origin = { x: survivor.x, y: survivor.y };
      let last = null, elapsed = 0;
      function retreat(now) {
        const dt = last === null ? 0 : Math.min(40, now - last); last = now;
        if (!document.hidden) elapsed += dt;
        const button = buttons[2], r = button.getBoundingClientRect();
        const approach = { x: r.left + r.width / 2, y: r.top - 42 };
        if (elapsed < 1400) {
          const progress = elapsed / 1400;
          put(escaped, { x: origin.x + (approach.x - origin.x) * progress, y: origin.y + (approach.y - origin.y) * progress });
        } else {
          if (!exitPath) {
            const style = getComputedStyle(button);
            exitCover = document.createElement("div"); exitCover.className = "rf-exit-cover";
            exitCover.textContent = button.textContent;
            Object.assign(exitCover.style, { font: style.font, color: style.color, background: style.background, border: style.border, borderRadius: style.borderRadius, padding: style.padding, letterSpacing: style.letterSpacing, textAlign: style.textAlign, boxShadow: style.boxShadow });
            layer.append(exitCover);
            exitPath = document.createElement("div"); exitPath.className = "rf-escape-path";
            exitPath.append(escaped); layer.append(exitPath);
          }
          Object.assign(exitCover.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
          exitPath.style.clipPath = `inset(0 0 ${Math.max(0, innerHeight - r.top)}px 0)`;
          const progress = Math.min(1, (elapsed - 1400) / 1400);
          put(escaped, { x: approach.x, y: approach.y + 78 * progress });
          if (progress === 1) { escapeDone = true; finishGlitch(); return; }
        }
        escapeFrame = requestAnimationFrame(retreat);
      }
      escapeFrame = requestAnimationFrame(retreat);
    }
    function finishGlitch() {
      if (glitchFinishing || found !== targets.length - 1 || !escapeDone || targets.some(target => target.node !== escaped && target.node.isConnected)) return;
      glitchFinishing = true; transition(450); cursor.classList.add("rf-game-leaving");
      later(() => { fallen = []; enter("red-buttons"); tell(""); }, 450);
    }
    function tick(now) {
      const dt = lastTime ? Math.min(40, now - lastTime) : 0; lastTime = now;
      if (document.hidden) { frame = requestAnimationFrame(tick); return; }
      if (transitioning) { frame = requestAnimationFrame(tick); return; }
      if (phase === "scan") {
        scanner.style.setProperty("--light-x", `${pointer?.x ?? -500}px`); scanner.style.setProperty("--light-y", `${pointer?.y ?? -500}px`);
        for (const target of targets) {
          if (target.dead || target.escaping) continue;
          target.hold = pointer && Math.hypot(pointer.x - target.x, pointer.y - target.y) < 27 ? target.hold + dt : 0;
          target.node.style.setProperty("--scan-progress", target.hold / 500);
          if (target.hold >= 500) {
            target.dead = true; found++; target.node.classList.add("sc-destroyed"); later(() => target.node.remove(), 550);
            tell(`HEALTH CHECK · ${found}/8 · Illuminate the spiders`);
            if (found === 8) { scanComplete(); return; }
          }
        }
      } else if (phase === "dodge") {
        laneClock += dt; shotClock += dt;
        const firing = laneClock % 2400 >= 900 && laneClock % 2400 < 1650;
        lane.classList.toggle("rf-lane-firing", firing);
        if (!trapped && shotClock >= 1400) {
          shotClock = 0;
          const previous = position(actor);
          actor.style.transition = "left .35s ease-out, top .35s ease-out";
          put(actor, { x: innerWidth * (.42 + Math.random() * .43), y: innerHeight * (.2 + Math.random() * .38) });
          later(() => laser(previous), 350);
        }
        if (dragging) checkCapture();
        if (trapped && firing && Math.abs(cagePosition.x - innerWidth * .15) < 35) { capturedHit(); return; }
      } else if (phase === "glitch") {
        cursor.hidden = !pointer; if (pointer) put(cursor, pointer);
        for (const target of targets) {
          if (target.dead || target.escaping) continue;
          target.x += target.vx * dt / 1000; target.y += target.vy * dt / 1000;
          if (target.x < 25 || target.x > innerWidth - 25) { target.vx *= -1; target.x = Math.max(25, Math.min(innerWidth - 25, target.x)); }
          if (target.y < 60 || target.y > innerHeight - 30) { target.vy *= -1; target.y = Math.max(60, Math.min(innerHeight - 30, target.y)); }
          put(target.node, target);
          if (found < targets.length - 1 && pointer && Math.hypot(pointer.x - target.x, pointer.y - target.y) < 30) {
            target.dead = true; found++; target.node.classList.add("hk-spider-glitched");
            later(() => target.node.classList.add("hk-spider-exploding"), 450);
            later(() => target.node.remove(), 850);
            tell(`GLITCH RESTORED · Hover over spiders · ${found}/${targets.length - 1}`);
          }
        }
        if (found === targets.length - 1) {
          hideSurvivor();
          if (escapeDone && targets.every(target => target.node === escaped || !target.node.isConnected)) { finishGlitch(); return; }
        }
      } else return;
      frame = requestAnimationFrame(tick);
    }
    function showPortal(schedule = true) {
      if (!portal) {
        portal = document.createElement("div"); portal.className = "sf-portal rf-portal";
        portal.innerHTML = "<i></i><i></i><i></i><b></b>"; portal.setAttribute("role", "img"); portal.setAttribute("aria-label", "Recovery portal");
        layer.append(portal);
        if (schedule) later(startSuction, 2000);
      }
      put(portal, position(title));
    }
    function startSuction() {
      setPhase("suction"); tell("");
      const center = position(title);
      const bounds = shell.getBoundingClientRect();
      shell.style.transformOrigin = `${center.x - bounds.left}px ${center.y - bounds.top}px`;
      shell.style.setProperty("--camera-x", `${innerWidth / 2 - center.x}px`);
      shell.style.setProperty("--camera-y", `${innerHeight / 2 - center.y}px`);
      shell.style.setProperty("--camera-scale", String(Math.hypot(innerWidth, innerHeight) / 28));
      shell.classList.add("rf-screen-consuming");
      later(() => {
        window.HackuleanRecoveryState.finishPuzzleThree();
        location.replace(new URL("../defeathackers/", location.href).href);
      }, 2400);
    }
    function dropTitle(wait = 2000) {
      setPhase("title"); tell("");
      later(() => {
        fall(title); showPortal();
        later(() => { setPhase("portal"); }, 1400);
      }, wait);
    }
    buttons.forEach((button, index) => on(button, "click", () => {
      if (transitioning || !["buttons", "red-buttons"].includes(phase) || fallen.includes(index)) return;
      if (phase === "buttons" && index === 2) {
        fallen.push(index);
        retrieve();
        fall(button);
        return;
      }
      fall(button); fallen.push(index); save();
      if (phase === "red-buttons" && fallen.length === 3) dropTitle(3400);
    }));
    on(document, "pointermove", event => {
      pointer = { x: event.clientX, y: event.clientY };
      if (transitioning || !dragging || event.pointerId !== dragging.id || phase !== "dodge") return;
      event.preventDefault(); cagePosition = { x: Math.max(36, Math.min(innerWidth - 36, event.clientX + dragging.dx)), y: Math.max(36, Math.min(innerHeight - 36, event.clientY + dragging.dy)) };
      put(cage, cagePosition); checkCapture(); if (trapped) put(actor, cagePosition);
    });
    on(document, "pointerdown", event => { pointer = { x: event.clientX, y: event.clientY }; });
    on(document, "pointerup", event => { releaseDrag(); if (event.pointerType !== "mouse") pointer = null; });
    on(document, "pointercancel", () => { releaseDrag(); pointer = null; });
    on(document, "pointerout", event => { if (!event.relatedTarget) pointer = null; });
    on(window, "blur", () => { releaseDrag(); pointer = null; });
    on(window, "resize", () => {
      if (phase === "scan") scan();
      else if (phase === "dodge") dodge();
      else if (portal && phase !== "suction") put(portal, position(title));
    });
    on(window, "pagehide", () => { cleanSegment(); clearInterval(streamTimer); controls.abort(); });
    layer.dataset.phase = phase; updateButtons();
    if (phase === "retrieval") retrieve();
    else if (phase === "scan") scan();
    else if (phase === "circuits") circuits();
    else if (phase === "dodge") dodge();
    else if (phase === "infection") infection();
    else if (phase === "recharge") recharge();
    else if (phase === "glitch") glitch();
    else if (phase === "title") dropTitle();
    else if (phase === "portal") { title.style.visibility = "hidden"; showPortal(); }
    else if (phase === "suction") { title.style.visibility = "hidden"; showPortal(false); startSuction(); }
  }
  window.HackuleanRecoveryFinale = Object.freeze({ start });
})();
