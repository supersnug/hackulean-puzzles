(() => {
  const KEY = "hackulean_puzzle07_emergency_maze";
  function start({ container, onPhase }) {
    const library = window.HackuleanMazeModel;
    let saved;
    try { saved = JSON.parse(localStorage.getItem(KEY)); } catch (_) {}
    const legacyCleared = saved?.passed === true && !Number.isInteger(saved?.maze);
    let maze = legacyCleared ? 1 : Number.isInteger(saved?.maze) && saved.maze >= 0 && saved.maze < library.levels.length ? saved.maze : 0;
    let model = library.create(maze);
    let state = !legacyCleared && model.valid(saved?.state) ? saved.state : model.initial();
    let hearts = !legacyCleared && [1, 2, 3].includes(saved?.hearts) ? saved.hearts : 3;
    let history = !legacyCleared && Array.isArray(saved?.history) ? saved.history.filter(model.valid).slice(-100) : [];
    let passed = saved?.passed === true && maze === library.levels.length - 1, clock = 0, lastTime = performance.now(), invulnerableUntil = 0, lastBeam = "", frame = 0;
    let message = passed ? "WARDEN: You have outsmarted the maze. Challenge 2 passed. The emergency keys remain guarded." : "WARDEN: Doors obey circuits, not wishes. Find the exit without exhausting your three hearts.";
    const events = new AbortController();
    container.replaceChildren(); container.classList.add("pem-challenge");
    container.innerHTML = '<h2 tabindex="-1">CHALLENGE 02 — CIRCUIT MAZE</h2><p>Arrow keys, WASD, or ESDF to move. Push the crate by walking into it. Space operates a nearby button or switch.</p><div class="pem-status"><strong class="pem-hearts"></strong><span class="pem-power"></span></div><div class="pem-board" tabindex="0" role="group" aria-label="Circuit maze. Arrow keys move; Space operates nearby controls."></div><div class="pem-legend"><p><b>A / B</b> — linked buttons swap which door is open.</p><p><b>□ → P → Q</b> — leave the crate on plate P to hold door Q open.</p><p><b>⚡ → R / T</b> — red power opens R; blue power opens T.</p><p><b>!</b> — laser warning. Bright beams hurt. Three hits reset the entire maze.</p></div><div class="pem-controls"><button type="button" data-move="up" aria-label="Move up">↑</button><button type="button" data-move="left" aria-label="Move left">←</button><button type="button" data-move="down" aria-label="Move down">↓</button><button type="button" data-move="right" aria-label="Move right">→</button><button type="button" data-move="interact">INTERACT</button><button type="button" data-action="undo">UNDO</button><button type="button" data-action="restart">RESTART MAZE</button></div><p class="pem-message" role="status"></p>';
    const board = container.querySelector(".pem-board"), feedback = container.querySelector(".pem-message");
    const tiles = [];
    const labels = { "#": "Wall", S: "Entrance", E: "Exit", a: "Linked button A/B", b: "Linked button A/B", c: "Power switch R/T", d: "Power switch R/T", P: "Pressure plate P", A: "Door A", B: "Door B", Q: "Plate door Q", R: "Red power door R", T: "Blue power door T" };
    function buildBoard() {
      board.replaceChildren(); tiles.length = 0;
      board.style.setProperty("--maze-columns", model.rows[0].length);
      model.rows.forEach((row, y) => [...row].forEach((tile, x) => {
        const node = document.createElement("div"); node.className = "pem-tile"; node.dataset.x = x; node.dataset.y = y;
        board.append(node); tiles.push({ node, tile, x, y });
      }));
    }
    buildBoard();
    function save() { try { localStorage.setItem(KEY, JSON.stringify({ maze, state, hearts, history, passed })); } catch (_) {} }
    function beams() {
      const period = model.level.period, cycle = Math.floor(clock / period), progress = clock % period / period;
      return { active: progress >= .5 && progress < .78, warning: progress < .5, columns: model.level.sweeps.map(area => area.x + (cycle + (area.offset || 0)) % area.width) };
    }
    function exposed(x, y, beam) {
      return model.cell(x, y) !== "#" && model.level.sweeps.some((area, i) => x === beam.columns[i] && y >= area.y && y < area.y + area.height);
    }
    function render() {
      const beam = beams();
      container.dataset.hearts = hearts; container.dataset.phase = passed ? "passed" : "playing"; container.dataset.maze = maze + 1;
      container.querySelector("h2").textContent = passed ? "CHALLENGE 02 — ALL FIVE MAZES PASSED" : `CHALLENGE 02 — MAZE ${maze + 1}/${library.levels.length}: ${model.level.name.toUpperCase()}`;
      board.classList.toggle("pem-invulnerable", clock < invulnerableUntil);
      tiles.forEach(({ node, tile, x, y }) => {
        const player = state.player.x === x && state.player.y === y, crate = state.crate.x === x && state.crate.y === y;
        const door = "ABQRT".includes(tile), isOpen = model.open(tile, state), hazard = !passed && exposed(x, y, beam);
        node.className = `pem-tile${tile === "#" ? " pem-wall" : ""}${door ? ` pem-door ${isOpen ? "pem-open" : "pem-closed"}` : ""}${"ab".includes(tile) ? " pem-linked" : ""}${"cd".includes(tile) ? " pem-switch" : ""}${tile === "P" ? " pem-plate" : ""}${tile === "E" ? " pem-exit" : ""}${crate ? " pem-crate" : ""}${player ? " pem-player" : ""}${hazard && beam.active ? " pem-beam" : hazard && beam.warning ? " pem-warning" : ""}`;
        const symbol = "ab".includes(tile) ? "A/B" : "cd".includes(tile) ? "⚡" : tile === "E" ? "EXIT" : tile === "S" ? "IN" : ".#C".includes(tile) ? "" : tile;
        node.textContent = crate ? "□" : symbol;
        node.setAttribute("aria-label", `${labels[tile] || "Floor"}${door ? isOpen ? ", open" : ", closed" : ""}${crate ? ", crate" : ""}${player ? ", you" : ""}${hazard && beam.active ? ", laser" : hazard && beam.warning ? ", laser warning" : ""}`);
      });
      container.querySelector(".pem-hearts").textContent = `${"♥".repeat(hearts)}${"♡".repeat(3 - hearts)} — ${hearts}/3`;
      container.querySelector(".pem-power").textContent = `POWER: ${state.power.toUpperCase()} · A ${state.linked ? "OPEN" : "CLOSED"} / B ${state.linked ? "CLOSED" : "OPEN"}`;
      container.querySelectorAll("button").forEach(button => { button.disabled = passed || (button.dataset.action === "undo" && !history.length); });
      feedback.textContent = message;
    }
    function reset() { state = model.initial(); hearts = 3; history = []; clock = 0; invulnerableUntil = 1200; lastBeam = ""; }
    function enterDesktop() {
      cancelAnimationFrame(frame); events.abort();
      window.HackuleanEmergencyDesktop.start({ container, onPhase });
    }
    function hit() {
      const beam = beams();
      if (passed || clock < invulnerableUntil || !beam.active || !exposed(state.player.x, state.player.y, beam)) return;
      hearts--;
      if (!hearts) { reset(); message = `Three hits. The maze has reset. Maze ${maze + 1}/${library.levels.length}: earlier mazes and Challenge 1 remain completed.`; }
      else { invulnerableUntil = clock + 1500; message = `Laser hit. ${hearts} ${hearts === 1 ? "heart" : "hearts"} left. Move out of the beam!`; }
      save(); render();
    }
    function action(move) {
      if (passed) return;
      const result = model.step(state, move);
      if (result.changed) { history.push(state); history = history.slice(-100); state = result.state; }
      message = result.message || "";
      hit();
      if (model.cell(state.player.x, state.player.y) === "E") {
        if (maze < library.levels.length - 1) {
          maze++; model = library.create(maze); reset(); buildBoard();
          message = `Maze ${maze} cleared and saved. Maze ${maze + 1}/${library.levels.length}: ${model.level.name}. Three fresh hearts.`;
        } else {
          passed = true; message = "WARDEN: All five mazes cleared. Challenge 2 passed. The emergency keys remain guarded."; onPhase("maze-passed");
        }
      }
      save(); render();
      if (passed) enterDesktop();
    }
    container.addEventListener("click", event => {
      const button = event.target.closest("button"); if (!button || passed) return;
      if (button.dataset.move) action(button.dataset.move);
      else if (button.dataset.action === "undo" && history.length) { state = history.pop(); message = "Last move undone. Lost hearts are not restored."; hit(); save(); render(); }
      else if (button.dataset.action === "restart") { reset(); message = "Maze restarted."; save(); render(); }
    }, { signal: events.signal });
    container.addEventListener("keydown", event => {
      if (passed || event.ctrlKey || event.altKey || event.metaKey) return;
      const move = window.HackuleanMovementKeys.read(event);
      if (event.key === " " && event.target.tagName === "BUTTON") return;
      if (move || event.key === " ") { event.preventDefault(); if (!event.repeat) action(move || "interact"); }
    }, { signal: events.signal });
    function tick(time) {
      if (!container.isConnected || passed) return;
      if (!document.hidden) clock += Math.min(time - lastTime, 100);
      lastTime = time;
      const beam = beams(), key = `${beam.columns.join(",")}:${beam.active}:${beam.warning}:${clock < invulnerableUntil}`;
      if (key !== lastBeam) { lastBeam = key; render(); }
      hit(); frame = requestAnimationFrame(tick);
    }
    window.addEventListener("pagehide", () => { cancelAnimationFrame(frame); events.abort(); }, { once: true });
    onPhase(passed ? "maze-passed" : "maze"); render(); save(); board.focus({ preventScroll: true });
    if (!passed) frame = requestAnimationFrame(tick);
    else enterDesktop();
  }
  window.HackuleanEmergencyMaze = Object.freeze({ start });
})();
