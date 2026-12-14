(() => {
  const KEY = "hackulean_puzzle07_warden_boss";
  function snatchKeys(keys, guard, summary, done) {
    const from = keys.getBoundingClientRect(), robot = guard.querySelector("svg").getBoundingClientRect();
    const width = innerWidth, height = innerHeight;
    const origin = { x: from.left + from.width / 2, y: from.top + from.height / 2 };
    const reach = { x: width * .53, y: height * .53 };
    const shoulder = { x: robot.left + robot.width * .76, y: robot.top + robot.height * .66 };
    const held = { x: Math.min(width - 48, robot.right + 30), y: Math.max(70, robot.top + robot.height * .22) };
    const overlay = document.createElement("div"); overlay.className = "pwb-snatch-scene";
    overlay.innerHTML = `<svg viewBox="0 0 ${width} ${height}" preserveAspectRatio="none" aria-hidden="true"><path class="pwb-snatch-arm-shadow"/><path class="pwb-snatch-arm"/><g class="pwb-flying-keys">${[-24, 0, 24].map((y, i) => `<g transform="translate(-30,${y - 15}) rotate(${(i - 1) * 8},30,15)">${window.HackuleanKeyArt.shape}</g>`).join("")}</g><g class="pwb-snatch-claw"><path class="pwb-claw-top"/><path class="pwb-claw-bottom"/><circle r="9"/></g></svg><p class="pwb-snatch-caption" role="status">The keys are almost yours…</p>`;
    document.body.append(overlay); keys.classList.add("pwb-keys-away");
    const flying = overlay.querySelector(".pwb-flying-keys"), claw = overlay.querySelector(".pwb-snatch-claw"), caption = overlay.querySelector(".pwb-snatch-caption");
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const mix = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
    const clamp = n => Math.max(0, Math.min(1, n));
    const ease = n => 1 - Math.pow(1 - n, 3);
    let frame, startTime, lastBeat = "";
    function cleanup() { cancelAnimationFrame(frame); overlay.remove(); window.removeEventListener("pagehide", cleanup); }
    function tick(now) {
      startTime ??= now; const time = now - startTime;
      // Approach, a tantalizing pause, a fast grab, then a visible held pose.
      const approach = ease(clamp(time / 650)), grab = ease(clamp((time - 1000) / 230)), yank = clamp((time - 1320) / 300);
      const position = time < 1320 ? mix(origin, reach, approach) : mix(reach, held, ease(yank));
      const scale = reduced ? 1 : time < 1320 ? 1 + approach * 1.25 : 2.25 - ease(yank) * 1.35;
      const hand = time < 1320 ? mix(shoulder, reach, grab) : position;
      const bend = { x: shoulder.x + (hand.x - shoulder.x) * .42, y: Math.min(height - 30, Math.max(shoulder.y, hand.y) + 45) };
      const path = `M${shoulder.x} ${shoulder.y} Q${bend.x} ${bend.y} ${hand.x} ${hand.y}`;
      overlay.querySelectorAll(".pwb-snatch-arm,.pwb-snatch-arm-shadow").forEach(node => { node.setAttribute("d", path); node.style.opacity = time >= 1000 ? "1" : "0"; });
      flying.setAttribute("transform", `translate(${position.x} ${position.y}) scale(${scale}) rotate(${time >= 1320 ? -12 * ease(yank) : 0})`);
      claw.setAttribute("transform", `translate(${hand.x} ${hand.y})`); claw.style.opacity = time >= 1000 ? "1" : "0";
      const spread = time < 1230 ? 35 : 14;
      overlay.querySelector(".pwb-claw-top").setAttribute("d", `M-12 -5L8 -${spread}L30 -${spread}L36 -8`);
      overlay.querySelector(".pwb-claw-bottom").setAttribute("d", `M-12 5L8 ${spread}L30 ${spread}L36 8`);
      const beat = time < 1000 ? "reach" : time < 1620 ? "snatch" : "held";
      if (beat !== lastBeat) {
        lastBeat = beat; overlay.dataset.beat = beat;
        caption.textContent = beat === "reach" ? "The keys are almost yours…" : beat === "snatch" ? "WARDEN: Not so fast." : "WARDEN: You want these? Come and take them.";
        summary.textContent = caption.textContent;
        if (beat !== "reach") guard.classList.add("pwb-guard-angry");
      }
      if (time >= 2600) { cleanup(); done(); return; }
      frame = requestAnimationFrame(tick);
    }
    window.addEventListener("pagehide", cleanup, { once: true });
    frame = requestAnimationFrame(tick);
  }
  function offer({ container, onPhase, onBegin }) {
    const room = container.closest(".pek-room"), keys = room.querySelector(".pek-keys"), guard = room.querySelector(".pek-security");
    let saved;
    try { saved = JSON.parse(localStorage.getItem(KEY)); } catch (_) {}
    if (["fighting", "defeated"].includes(saved?.phase)) { onBegin(); start({ container, room, guard, keys, onPhase, saved }); return; }
    if (keys.querySelector(".pwb-take-keys")) return;
    onPhase("keys-offered"); keys.classList.add("pwb-key-offer"); keys.setAttribute("aria-label", "Emergency keys offered by the Warden");
    keys.innerHTML = `<button type="button" class="pwb-take-keys">${window.HackuleanKeyArt.trio}<small>TAKE THE EMERGENCY KEYS</small></button>`;
    const take = keys.querySelector("button");
    container.querySelector(".ped-summary").textContent = "WARDEN: All errors cleared. You have earned the emergency keys. Come and take them.";
    const invitation = document.createElement("p"); invitation.className = "pwb-offer-invitation"; invitation.textContent = "The Warden is offering the keys above the desktop.";
    container.prepend(invitation); keys.scrollIntoView({ block: "center", behavior: "smooth" });
    take.addEventListener("click", () => {
      take.disabled = true; onPhase("key-betrayal");
      const state = window.HackuleanWardenModel.initial();
      saved = { phase: "fighting", state, hearts: 5 };
      try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch (_) {}
      snatchKeys(keys, guard, container.querySelector(".ped-summary"), () => { onBegin(); start({ container, room, guard, keys, onPhase, saved }); });
    }, { once: true });
  }
  function start({ container, room, guard, keys, onPhase, saved }) {
    const model = window.HackuleanWardenModel, events = new AbortController();
    let state = model.restore(saved?.state), hearts = [1, 2, 3, 4, 5].includes(saved?.hearts) ? saved.hearts : 5;
    const choices = { worker: "ROOT", policy: "RESTART", carrier: "VIOLET", checksum: "D2", snapshot: "6", journal: "REPLACE", ...saved?.choices };
    let sequence = Array.isArray(saved?.sequence) ? saved.sequence.filter(value => ["GROUND", "ISOLATE", "HALT"].includes(value)).slice(0, 3) : [];
    let tab = ["faults", "notes"].includes(saved?.tab) ? saved.tab : "faults";
    let station = ["M", "N", "O", "F"].includes(saved?.station) ? saved.station : "M";
    let clock = 0, lastTime = performance.now(), frame = 0, invulnerableUntil = 1800, lastPaint = "", sweepCycle = -1, blastCycle = -1;
    let sweep = { axis: "row", at: state.player.y }, blast = { ...state.player };
    const bounded = (value, max) => Number.isFinite(value) ? Math.max(0, Math.min(max, value)) : 0;
    let monitor = { phase: ["warning", "dodge"].includes(saved?.monitor?.phase) ? saved.monitor.phase : "ready", used: bounded(saved?.monitor?.used, 30000), remaining: bounded(saved?.monitor?.remaining, 10000) };
    const nearbyConsole = () => ["M", "N", "O", "F"].find(id => model.near(state, id));
    const protectedNow = () => Boolean(nearbyConsole()) && monitor.phase !== "dodge";
    let wasProtected = protectedNow();
    let message = state.defeated ? "Warden defeated. Checkpoint saved. The emergency keys have not been collected." : "WARDEN: One final test. Shut down my control core—if you can stay alive.";
    room.classList.add("pwb-active"); keys.classList.remove("pwb-key-offer"); keys.setAttribute("aria-label", "Emergency keys held by the Warden");
    container.className = "pwb-shell"; container.replaceChildren();
    const header = document.createElement("header"); header.className = "pwb-header";
    const portrait = guard.cloneNode(true); portrait.className = "pwb-guard"; header.append(portrait);
    const title = document.createElement("div"); title.innerHTML = '<h2>WARDEN // FINAL LOCKDOWN</h2><div class="pwb-health"></div><small>KEYS: HELD BY WARDEN</small>'; header.append(title); container.append(header);
    const progress = document.createElement("div"); progress.className = "pwb-progress"; container.append(progress);
    const monitorStatus = document.createElement("div"); monitorStatus.className = "pwb-monitor-status"; container.insertBefore(monitorStatus, progress);
    const main = document.createElement("div"); main.className = "pwb-main";
    main.innerHTML = '<section class="pwb-map-wrap"><div class="pwb-attack-status" aria-live="off"></div><div class="pwb-board" tabindex="0" role="group" aria-label="Warden arena. Arrow keys, WASD, or ESDF move. Space interacts."></div><p class="pwb-map-legend">M scheduler · N route · O archive · F shutdown<br>□ crate → P opens Q · ⚡ red opens R / blue opens T</p></section><section class="pwb-console"><nav><button type="button" data-tab="faults">Circuit consoles</button><button type="button" data-tab="notes">Field notes</button></nav><div class="pwb-panel"></div></section>';
    container.append(main);
    const footer = document.createElement("footer"); footer.className = "pwb-footer";
    footer.innerHTML = '<div class="pwb-controls"><button type="button" data-move="up" aria-label="Move up">↑</button><button type="button" data-move="left" aria-label="Move left">←</button><button type="button" data-move="down" aria-label="Move down">↓</button><button type="button" data-move="right" aria-label="Move right">→</button><button type="button" data-interact>INTERACT (SPACE)</button><button type="button" data-recover>Reset crate & return</button></div><p class="pwb-feedback" role="status"></p>';
    container.append(footer);
    const board = container.querySelector(".pwb-board"), panel = container.querySelector(".pwb-panel"), feedback = footer.querySelector(".pwb-feedback"), tiles = [];
    model.rows.forEach((row, y) => [...row].forEach((tile, x) => { const node = document.createElement("div"); node.dataset.x = x; node.dataset.y = y; board.append(node); tiles.push({ node, x, y, tile }); }));
    function save() { try { localStorage.setItem(KEY, JSON.stringify({ phase: state.defeated ? "defeated" : "fighting", state, hearts, choices, sequence, tab, station, monitor })); } catch (_) {} }
    function freshAttacks() { clock = 0; sweepCycle = -1; blastCycle = -1; sweep = { axis: "row", at: state.player.y }; blast = { ...state.player }; invulnerableUntil = 1800; }
    function recover(cause) {
      hearts = 5; state = { ...state, player: model.initial().player };
      monitor = { phase: "ready", used: 0, remaining: 0 }; wasProtected = false; freshAttacks();
      message = `${cause} Recovered at the entrance. Circuit progress and repairs preserved.`;
      save(); renderBoard();
    }
    function updateMonitor(delta) {
      const near = nearbyConsole();
      if (monitor.phase === "ready" && near) {
        monitor.used = Math.min(30000, monitor.used + delta);
        if (monitor.used >= 30000) {
          monitor.phase = "warning"; monitor.remaining = 3000;
          message = "MONITOR ERROR! Leave all console zones within 3 seconds or the monitor will kill you.";
          save();
        }
      } else if (monitor.phase === "warning") {
        if (!near) { monitor.phase = "dodge"; monitor.remaining = 10000; message = "Console protection offline. Dodge outside the console zones for 10 seconds."; save(); }
        else {
          monitor.remaining = Math.max(0, monitor.remaining - delta);
          if (!monitor.remaining) { recover("The faulty monitor killed you."); return; }
        }
      } else if (monitor.phase === "dodge" && !near) {
        monitor.remaining = Math.max(0, monitor.remaining - delta);
        if (!monitor.remaining) { monitor = { phase: "ready", used: 0, remaining: 0 }; message = "Monitor error cleared. Console protection is available again."; save(); }
      }
      const protectedNext = protectedNow();
      if (wasProtected && !protectedNext) freshAttacks();
      wasProtected = protectedNext;
    }
    function hazards() {
      if (protectedNow()) return { sweepWarning: false, sweepActive: false, blastWarning: false, blastActive: false };
      const sweepTime = clock % 3600, blastTime = clock < 1900 ? -1 : (clock - 1900) % 5300;
      return { sweepWarning: sweepTime < 1400, sweepActive: sweepTime >= 1400 && sweepTime < 2050, blastWarning: blastTime >= 0 && blastTime < 1200, blastActive: blastTime >= 1200 && blastTime < 1750 };
    }
    const onSweep = (x, y) => sweep.axis === "row" ? y === sweep.at : x === sweep.at;
    const onBlast = (x, y) => Math.abs(x - blast.x) + Math.abs(y - blast.y) <= 1;
    function renderBoard() {
      const hazard = hazards();
      container.dataset.phase = state.defeated ? "defeated" : "fighting"; container.dataset.hearts = hearts;
      container.dataset.monitor = state.defeated ? "offline" : monitor.phase;
      container.classList.toggle("pwb-protected", !state.defeated && protectedNow());
      monitorStatus.textContent = state.defeated ? "MONITORS OFFLINE" : monitor.phase === "warning" ? `MONITOR ERROR — LEAVE CONSOLE ZONE IN ${Math.ceil(monitor.remaining / 1000)}s OR DIE` : monitor.phase === "dodge" ? `DODGE BREAK — ${Math.ceil(monitor.remaining / 1000)}s outside console zones${nearbyConsole() ? " · STEP AWAY TO COUNT DOWN" : ""}` : protectedNow() ? `PROTECTED AT CONSOLE ${nearbyConsole()} — monitor fault in ${Math.ceil((30000 - monitor.used) / 1000)}s` : `Reach a console for protection · ${Math.ceil((30000 - monitor.used) / 1000)}s console time remaining`;
      portrait.classList.toggle("pwb-firing", !state.defeated && (hazard.sweepActive || hazard.blastActive));
      board.classList.toggle("pwb-invulnerable", !state.defeated && clock < invulnerableUntil);
      tiles.forEach(({ node, x, y, tile }) => {
        const player = state.player.x === x && state.player.y === y, crate = state.crate.x === x && state.crate.y === y;
        const door = "DGQRTX".includes(tile), beam = !state.defeated && tile !== "#" && onSweep(x, y), target = !state.defeated && tile !== "#" && onBlast(x, y);
        node.className = `pwb-tile${tile === "#" ? " pwb-wall" : ""}${door ? model.open(tile, state) ? " pwb-door-open" : " pwb-door-closed" : ""}${"MNOF".includes(tile) ? " pwb-station" : ""}${tile === "P" ? " pwb-plate" : ""}${crate ? " pwb-crate" : ""}${player ? " pwb-player" : ""}${beam && hazard.sweepWarning ? " pwb-laser-warning" : ""}${beam && hazard.sweepActive ? " pwb-laser-active" : ""}${target && hazard.blastWarning ? " pwb-blast-warning" : ""}${target && hazard.blastActive ? " pwb-blast-active" : ""}`;
        node.textContent = crate ? "□" : tile === "W" ? "⚡" : ".#C".includes(tile) ? "" : tile;
        const consoleZone = tile !== "#" && ["M", "N", "O", "F"].some(id => model.near({ player: { x, y } }, id));
        node.classList.toggle("pwb-console-zone", consoleZone);
        node.setAttribute("aria-label", `${x},${y}: ${tile === "#" ? "wall" : tile === "." || tile === "C" ? "floor" : tile}${door ? model.open(tile, state) ? " open" : " closed" : ""}${consoleZone ? ", console zone" : ""}${crate ? ", crate" : ""}${player ? ", you" : ""}`);
      });
      container.querySelector(".pwb-health").textContent = `${"♥".repeat(hearts)}${"♡".repeat(5 - hearts)} ${hearts}/5`;
      container.querySelector(".pwb-attack-status").textContent = state.defeated ? "ATTACK SYSTEM OFFLINE" : protectedNow() ? "CONSOLE SHIELD ACTIVE" : `${hazard.sweepWarning ? `LASER AIMING AT ${sweep.axis.toUpperCase()} ${sweep.at}` : hazard.sweepActive ? "LASER FIRING — MOVE!" : "LASER RECHARGING"}${hazard.blastWarning ? " · BLAST TARGET LOCKED" : hazard.blastActive ? " · BLAST!" : ""}`;
      progress.textContent = `Circuits ${Object.values(state.circuits).filter(Boolean).length}/3 · ${state.watchdog ? "✓" : "○"} Watchdog · ${state.route ? "✓" : "○"} Route · ${state.archive ? "✓" : "○"} Archive · POWER ${state.power.toUpperCase()}`;
      feedback.textContent = message;
      const range = panel.querySelector(".pwb-console-range");
      if (range) range.textContent = model.near(state, station) ? `Console ${station} in reach. Watch the monitor countdown above.` : `Console ${station} is out of reach. You may inspect its settings here.`;
      container.querySelectorAll("button").forEach(button => { button.disabled = state.defeated || button.dataset.locked === "true" || (monitor.phase !== "ready" && panel.contains(button) && !button.hasAttribute("data-station")); });
    }
    function addText(parent, value, tag = "p") { const node = document.createElement(tag); node.textContent = value; parent.append(node); return node; }
    function addButton(parent, value, handler) { const button = document.createElement("button"); button.type = "button"; button.textContent = value; button.addEventListener("click", handler); parent.append(button); return button; }
    function selectChoice(label, key, values) {
      const group = document.createElement("fieldset"); addText(group, label, "legend");
      values.forEach(value => { const button = addButton(group, value, () => { choices[key] = value; save(); renderPanel(); }); button.setAttribute("aria-pressed", String(choices[key] === value)); button.dataset.choice = key; button.dataset.value = value; }); panel.append(group);
    }
    function commit(result) {
      state = result.state; message = result.message;
      if (state.defeated) {
        cancelAnimationFrame(frame); onPhase("boss-defeated"); portrait.classList.add("pwb-defeated");
        container.querySelector("h2").textContent = "WARDEN DEFEATED — CHECKPOINT SAVED";
      }
      save(); renderPanel(); renderBoard();
      if (state.defeated) { events.abort(); room.dispatchEvent(new Event("warden-defeated")); }
    }
    function renderCircuit() {
      const library = window.HackuleanWardenCircuits, circuit = library.boards[station], report = library.read(station, state.wiring[station]);
      const details = document.createElement("details"); details.className = "pwb-circuit-section"; details.open = !state.circuits[station];
      addText(details, state.circuits[station] ? `Circuit ${station} restored ✓` : `Circuit ${station} — restore control power`, "summary");
      addText(details, "Click wires to rotate clockwise. Connect IN to OUT through every gold capacitor. Avoid red grounded contacts.");
      const grid = document.createElement("div"); grid.className = "pwb-circuit"; grid.style.setProperty("--wire-columns", circuit.width); grid.setAttribute("aria-label", `Console ${station} wire routing`);
      circuit.ports.forEach((ports, index) => {
        const mask = library.maskAt(station, state.wiring[station], index), tile = document.createElement(ports ? "button" : "div");
        tile.className = `pwb-wire${ports ? "" : " pwb-ground"}${report.live.includes(index) ? " pwb-wire-live" : ""}${report.shorted.includes(index) ? " pwb-wire-short" : ""}`;
        if (ports) {
          tile.type = "button"; tile.dataset.wire = index; tile.dataset.locked = String(state.circuits[station]);
          const names = [[1, "north"], [2, "east"], [4, "south"], [8, "west"]].filter(([bit]) => mask & bit).map(([, name]) => name);
          tile.setAttribute("aria-label", `Wire ${Math.floor(index / circuit.width) + 1},${index % circuit.width + 1}: ${names.join(" and ")}. Rotate clockwise.`);
          const paths = [[1, "M50 50V0"], [2, "M50 50H100"], [4, "M50 50V100"], [8, "M50 50H0"]].filter(([bit]) => mask & bit).map(([, path]) => `<path d="${path}"/>`).join("");
          tile.innerHTML = `<svg viewBox="0 0 100 100" aria-hidden="true">${paths}<circle cx="50" cy="50" r="${circuit.capacitors.includes(index) ? 20 : 8}" class="${circuit.capacitors.includes(index) ? "pwb-capacitor" : ""}"/></svg>`;
          if (index === circuit.input || index === circuit.output) addText(tile, index === circuit.input ? "IN" : "OUT", "small");
          tile.addEventListener("click", () => { state = model.rotate(state, station, index); save(); renderPanel(); panel.querySelector(`[data-wire="${index}"]`)?.focus({ preventScroll: true }); });
        } else { tile.textContent = "⊥"; tile.setAttribute("aria-label", "Grounded contact: avoid powering this tile"); }
        grid.append(tile);
      });
      details.append(grid); addText(details, state.circuits[station] ? "Circuit committed. Diagnostic output unlocked." : report.message);
      if (!state.circuits[station]) { const energize = addButton(details, "ENERGIZE CIRCUIT", () => commit(model.energize(state, station))); energize.dataset.energize = ""; }
      panel.append(details);
    }
    function renderPanel() {
      const scroll = panel.scrollTop; panel.replaceChildren();
      container.querySelectorAll("[data-tab]").forEach(button => button.setAttribute("aria-pressed", String(button.dataset.tab === tab)));
      if (tab === "faults") {
        const stations = document.createElement("div"); stations.className = "pwb-stations";
        ["M", "N", "O", "F"].forEach(id => { const button = addButton(stations, `Console ${id}`, () => { station = id; save(); renderPanel(); }); button.dataset.station = id; button.setAttribute("aria-pressed", String(station === id)); }); panel.append(stations);
        addText(panel, "", "p").className = "pwb-console-range";
        if (station !== "F") renderCircuit();
        if (station !== "F" && !state.circuits[station]) { panel.scrollTop = scroll; renderBoard(); return; }
        if (station === "M") { addText(panel, "DIAGNOSTIC: ECHO owns door D's lock and respawns from startup. Quarantine both process and startup entry. ROOT is the protected desktop host."); selectChoice("Worker", "worker", ["ROOT", "ECHO", "NOVA"]); selectChoice("Startup policy", "policy", ["RESTART", "QUARANTINE"]); }
        if (station === "N") { addText(panel, "DIAGNOSTIC: verified carrier AMBER / checksum C7. Restore gate G's route. Q separately requires weight on P."); selectChoice("Carrier", "carrier", ["VIOLET", "AMBER", "CYAN"]); selectChoice("Checksum", "checksum", ["D2", "C7", "A0"]); }
        if (station === "O") { addText(panel, "DIAGNOSTIC: generation 7 is verified. The live journal contains current authorizations: merge them, do not replace them."); selectChoice("Snapshot generation", "snapshot", ["6", "7"]); selectChoice("Live journal policy", "journal", ["REPLACE", "MERGE"]); if (state.archive) addText(panel, "RECOVERED REPORT: GROUND → ISOLATE → HALT. Gate X is unlocked."); }
        if (station === "F") {
          addText(panel, "CORE INTERLOCK: all repairs must be committed. Enter the sequence recovered from the archive.");
          addText(panel, sequence.length ? sequence.join(" → ") : "Sequence empty.", "pre");
          ["HALT", "GROUND", "ISOLATE"].forEach(value => { const button = addButton(panel, value, () => { if (sequence.length < 3) sequence.push(value); save(); renderPanel(); }); button.dataset.sequence = value; });
          addButton(panel, "Clear sequence", () => { sequence = []; save(); renderPanel(); });
        }
        const apply = addButton(panel, station === "F" ? "EXECUTE SHUTDOWN" : "APPLY REPAIR", () => commit(model.operate(state, station, { ...choices, sequence }))); apply.dataset.apply = "";
      } else {
        addText(panel, "ONE CONTROL SYSTEM", "h3");
        addText(panel, "Restore each console's wire circuit to read its diagnosis. Repair M to open D, N to open G, and O to open X. Carry the crate to P and route red/blue power to reach the final shutdown console F.");
        addText(panel, "Arrow keys, WASD, or ESDF move even while a console is open. Space operates a nearby console or power switch. Red opens R; blue opens T. Bright lines and blast crosses hurt; their warning marks show where to move away from.");
        addText(panel, "Standing on or beside a console protects you. Dotted outlines mark console zones. After 30 seconds of total console use, a monitor error gives you 3 seconds to leave every console zone or die instantly. Then spend 10 seconds outside dodging before protection returns. Attack hits only remove one heart; they never trigger the monitor kill. Leaving protection starts a fresh attack warning.");
        addText(panel, "Five hearts. Death returns you to the entrance with circuit layouts, completed circuits, repairs, power routing, and crate placement retained. Reset crate & return can recover a trapped crate without undoing repairs or restoring hearts.");
        if (state.archive) addText(panel, "ARCHIVE REPORT: GROUND → ISOLATE → HALT.");
      }
      panel.scrollTop = scroll; renderBoard();
    }
    function hurt() {
      if (state.defeated || protectedNow() || clock < invulnerableUntil) return;
      const h = hazards(), { x, y } = state.player;
      if (!(h.sweepActive && onSweep(x, y)) && !(h.blastActive && onBlast(x, y))) return;
      hearts--;
      if (!hearts) {
        recover("Five attack hits.");
      } else { invulnerableUntil = clock + 1500; message = `Warden hit! ${hearts} ${hearts === 1 ? "heart" : "hearts"} remaining.`; }
      save(); renderBoard();
    }
    function move(direction) { if (state.defeated) return; state = model.move(state, direction); updateMonitor(0); hurt(); save(); renderBoard(); }
    function interact() {
      if (state.defeated) return;
      const tile = model.cell(state.player.x, state.player.y);
      if (tile === "W" || (model.near(state, "W") && !"MNOF".includes(tile))) { commit(model.operate(state, "W")); return; }
      const found = ["M", "N", "O", "F"].find(id => model.near(state, id));
      if (found) { tab = "faults"; station = found; save(); renderPanel(); }
      else { message = "Stand beside a marked console or power switch. Keep moving when an attack is marked."; renderBoard(); }
    }
    container.addEventListener("click", event => {
      const button = event.target.closest("button"); if (!button || state.defeated) return;
      if (button.dataset.move) move(button.dataset.move);
      else if (button.dataset.tab) { tab = button.dataset.tab; save(); renderPanel(); }
      else if (button.hasAttribute("data-interact")) interact();
      else if (button.hasAttribute("data-recover")) { state = { ...state, player: model.initial().player, crate: model.initial().crate }; updateMonitor(0); message = "Crate and position reset. Circuits and repairs retained; hearts unchanged."; save(); renderBoard(); }
    }, { signal: events.signal });
    window.addEventListener("keydown", event => {
      if (state.defeated || event.ctrlKey || event.altKey || event.metaKey) return;
      const direction = window.HackuleanMovementKeys.read(event);
      if (direction || event.key === " ") { event.preventDefault(); if (direction) move(direction); else if (!event.repeat) interact(); }
    }, { signal: events.signal });
    function tick(time) {
      if (state.defeated || !container.isConnected) return;
      const delta = document.hidden ? 0 : Math.min(time - lastTime, 100);
      updateMonitor(delta);
      if (!protectedNow()) clock += delta;
      lastTime = time;
      const sc = Math.floor(clock / 3600), bc = clock < 1900 ? -1 : Math.floor((clock - 1900) / 5300);
      if (sc !== sweepCycle) { sweepCycle = sc; sweep = { axis: sc % 2 ? "column" : "row", at: sc % 2 ? state.player.x : state.player.y }; }
      if (bc !== blastCycle) { blastCycle = bc; blast = { ...state.player }; }
      const h = hazards(), paint = `${sc}:${bc}:${h.sweepWarning}:${h.sweepActive}:${h.blastWarning}:${h.blastActive}:${clock < invulnerableUntil}:${monitor.phase}:${Math.ceil(monitor.used / 1000)}:${Math.ceil(monitor.remaining / 1000)}:${protectedNow()}`;
      if (paint !== lastPaint) { lastPaint = paint; renderBoard(); save(); }
      hurt(); frame = requestAnimationFrame(tick);
    }
    window.addEventListener("pagehide", () => { save(); cancelAnimationFrame(frame); events.abort(); }, { once: true });
    onPhase(state.defeated ? "boss-defeated" : "boss-fighting");
    if (state.defeated) { portrait.classList.add("pwb-defeated", "pwb-defeat-restored"); container.querySelector("h2").textContent = "WARDEN DEFEATED — CHECKPOINT SAVED"; }
    renderPanel(); save(); board.focus({ preventScroll: true });
    if (state.defeated) { events.abort(); queueMicrotask(() => room.dispatchEvent(new Event("warden-defeated"))); }
    if (!state.defeated) frame = requestAnimationFrame(tick);
  }
  window.HackuleanWardenFinale = Object.freeze({ offer });
})();
