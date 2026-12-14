(() => {
  const { forRun, mod, letters, scans, phaseReadings } = window.HackuleanRecoveryBoards;
  const storage = window.HackuleanRecoveryRun;
  const spider = window.HackuleanSpiderFinale.spiderMarkup;
  const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  let mounted = false;

  function button(label, action, className = "") {
    const node = document.createElement("button");
    node.type = "button";
    node.className = className;
    node.textContent = label;
    node.addEventListener("click", action);
    return node;
  }

  function grid(container, widths) {
    const board = document.createElement("div");
    board.className = "rc-grid";
    board.style.setProperty("--rc-columns", widths);
    container.append(board);
    return board;
  }

  function powerBoard(pane, stage, state, save, test, watchWrites) {
    pane.innerHTML = '<div class="rc-instruments" aria-label="Rail readings"></div><div class="rc-couplers" aria-label="Rail couplers"></div>';
    const instruments = pane.querySelector(".rc-instruments");
    const couplers = pane.querySelector(".rc-couplers");
    const values = state.draft?.length === stage.initial.length ? state.draft : [...stage.initial];
    const meters = values.map((value, i) => {
      const meter = document.createElement("div");
      meter.className = "rc-meter";
      meter.innerHTML = `<span>RAIL ${letters[i]}</span><strong>${value}</strong><i></i>`;
      instruments.append(meter);
      return meter;
    });
    const draw = () => meters.forEach((meter, i) => {
      meter.querySelector("strong").textContent = values[i];
      meter.style.setProperty("--rc-load", `${values[i] * 25 + 8}%`);
    });
    stage.effects.forEach(rails => couplers.append(button(rails.map(index => letters[index]).join(" + "), () => {
      rails.forEach(index => { values[index] = mod(values[index] + 1, 4); });
      save(values);
      draw();
    }, "rc-coupler")));
    draw();
    watchWrites(() => {
      const index = values.length - 2;
      values[index] = mod(values[index] + 1, 4);
      draw();
      return { values, fault: `rail ${letters[index]} overwritten` };
    });
    test("Energize", () => values.every((value, i) => value === stage.target[i]), "Load rejected · calibration mismatch.");
  }

  function phaseBoard(pane, stage, state, save, test, watchWrites) {
    const values = state.draft?.length === stage.initial.length ? state.draft : [...stage.initial];
    const outputs = () => phaseReadings(values, stage.trim, stage.effects);
    const racks = document.createElement("div");
    racks.className = "rc-dial-bank";
    pane.append(racks);
    const readouts = values.map((_, index) => {
      const rack = document.createElement("div");
      rack.className = "rc-dial-rack";
      const feeds = stage.effects[index].map(channel => letters[channel]).join(" + ");
      rack.innerHTML = `<strong>${letters[index]}</strong><span>TRIM +${stage.trim[index]}</span><small>FEEDS ${feeds}</small><small>OUTPUT <b></b></small>`;
      const dial = button("", () => {
        values[index] = mod(values[index] + 1, 8);
        save(values);
        draw();
      }, "rc-dial");
      rack.insertBefore(dial, rack.lastElementChild);
      racks.append(rack);
      return { dial, output: rack.querySelector("b") };
    });
    function draw() {
      const signal = outputs();
      readouts.forEach(({ dial, output }, index) => {
        dial.textContent = values[index];
        dial.style.setProperty("--rc-angle", `${values[index] * 45}deg`);
        dial.setAttribute("aria-label", `Dial ${letters[index]}, position ${values[index]}`);
        output.textContent = signal[index];
      });
    }
    draw();
    watchWrites(() => {
      const index = values.length - 1;
      values[index] = mod(values[index] - 1, 8);
      draw();
      return { values, fault: `dial ${letters[index]} rolled back` };
    });
    test("Lock carrier", () => outputs().every((value, i) => value === stage.target[i]), "Carrier refused · reference mismatch.");
  }

  function routeBoard(pane, stage, state, save, test, watchWrites) {
    const trace = state.draft?.length ? state.draft : [stage.start];
    const { size, goal, start, walls, names, rough } = stage;
    const board = grid(pane, size);
    const controls = document.createElement("div");
    controls.className = "rc-trace-controls";
    const meter = document.createElement("output");
    const resistance = () => trace.slice(1).reduce((sum, cell) => sum + (rough.includes(cell) ? 2 : 1), 0);
    const distance = (a, b) => Math.abs(a % size - b % size) + Math.abs(Math.floor(a / size) - Math.floor(b / size));
    const tiles = Array.from({ length: size ** 2 }, (_, index) => {
      const wall = walls.includes(index);
      const label = wall ? "×" : index === start ? "IN" : index === goal ? "OUT" : names[index] ?? (rough.includes(index) ? "≋" : "·");
      const tile = button(label, () => {
        const last = trace.at(-1);
        if (trace.length > 1 && index === trace.at(-2)) trace.pop();
        else if (distance(index, last) === 1 && last !== goal && !trace.includes(index)) trace.push(index);
        else return;
        save(trace);
        draw();
      }, "rc-tile");
      tile.disabled = wall;
      tile.dataset.rough = rough.includes(index);
      tile.setAttribute("aria-label", `${label} at row ${Math.floor(index / size) + 1}, column ${index % size + 1}`);
      board.append(tile);
      return tile;
    });
    const clear = button("Clear trace", () => {
      trace.splice(1);
      save(trace);
      draw();
    });
    controls.append(meter, clear);
    pane.append(controls);
    function draw() {
      tiles.forEach((tile, index) => {
        tile.dataset.live = trace.includes(index);
        tile.dataset.head = trace.at(-1) === index;
        const from = trace.indexOf(index);
        const next = from < 0 ? undefined : trace[from + 1];
        tile.dataset.direction = next === undefined ? "" : next === index + 1 ? "east" : next === index - 1 ? "west" : next > index ? "south" : "north";
      });
      meter.textContent = `Impedance ${resistance()} · ${trace.filter(cell => names[cell]).map(cell => names[cell]).join(" → ") || "No relay"}`;
    }
    draw();
    watchWrites(() => {
      if (trace.length < 2) return null;
      const cell = trace.pop();
      draw();
      return { values: trace, fault: `segment ${Math.floor(cell / size) + 1}:${cell % size + 1} erased` };
    });
    test("Send pulse", () => trace.at(-1) === goal && resistance() === stage.energy &&
      trace.filter(cell => names[cell]).map(cell => names[cell]).join() === stage.order.join(),
    "Return pulse rejected · path signature mismatch.");
  }

  function quarantineBoard(pane, stage, state, save, test, watchWrites) {
    const { size, rowRuns } = stage;
    const cells = state.draft?.length === size ** 2 ? state.draft : Array(size ** 2).fill(0);
    const board = grid(pane, size + 1);
    const redraw = [];
    board.classList.add("rc-scanner");
    for (const label of ["", ...Array.from({ length: size }, (_, i) => String(i + 1))]) {
      const index = document.createElement("span");
      index.className = "rc-scan-label";
      index.textContent = label;
      board.append(index);
    }
    rowRuns.forEach((run, row) => {
      const label = document.createElement("span");
      label.className = "rc-scan-label";
      label.textContent = run;
      label.setAttribute("aria-label", `Row ${row + 1} run lengths: ${run}`);
      board.append(label);
      for (let column = 0; column < size; column++) {
        const offset = row * size + column;
        const tile = button("", () => {
          cells[offset] = mod(cells[offset] + 1, 3);
          save(cells);
          draw();
        }, "rc-tile");
        board.append(tile);
        function draw() {
          const choices = ["Unknown", "Isolate", "Clear"];
          tile.textContent = ["·", "■", "×"][cells[offset]];
          tile.dataset.mark = cells[offset];
          tile.setAttribute("aria-label", `Row ${row + 1}, column ${column + 1}: ${choices[cells[offset]]}`);
        }
        draw();
        redraw.push(draw);
      }
    });
    watchWrites(() => {
      const offset = cells.lastIndexOf(1);
      if (offset < 0) return null;
      cells[offset] = 0;
      redraw[offset]();
      return { values: cells, fault: `block ${Math.floor(offset / size) + 1}:${offset % size + 1} returned to the address pool` };
    });
    test("Isolate blocks", () => {
      const rows = rowRuns.map((_, index) => cells.slice(index * size, (index + 1) * size).map(mark => mark === 1 ? "#" : "."));
      return scans(rows).join("/") === rowRuns.join("/") &&
        scans(rows[0].map((_, column) => rows.map(row => row[column]))).join("/") === stage.columnRuns.join("/");
    }, "Isolation refused · memory signature mismatch.");
  }

  const boards = { power: powerBoard, phase: phaseBoard, route: routeBoard, quarantine: quarantineBoard };
  const injectedFragments = {
    stale: "FASTBOOT MODE  /  SECURE BOOT FAILED",
    foreign: "DATABASE VIEWER  /  MONITORING ACTIVE",
    crawl: "COMMAND REPLAY  /  DELAYED WRITE",
  };

  function start() {
    if (mounted) return;
    mounted = true;
    const state = storage.read() ?? { stage: 0, draft: null, transcript: [] };
    if (!Number.isInteger(state.boardSeed)) {
      state.boardSeed = Math.floor(Math.random() * 2 ** 32);
      state.firstRandomStage = state.stage + Number(state.issued === state.stage || Boolean(state.draft) || state.passed === true);
      storage.write(state);
    }
    const stages = forRun(state.boardSeed, state.firstRandomStage ?? 0);
    const shell = document.createElement("main");
    shell.className = "rc-shell";
    shell.innerHTML = `
      <header class="rc-masthead"><div><span>RECOVERY • NODE 1AE</span><h1 tabindex="-1"></h1></div><p class="rc-count"></p></header>
      <div class="rc-strip" aria-hidden="true"></div>
      <section class="rc-module"><p class="rc-note"></p><div class="rc-work"></div><p class="rc-feedback" role="status"></p><div class="rc-actions"></div></section>`;
    const intro = document.querySelector(".node-console");
    intro.hidden = true;
    document.body.classList.replace("recovery-node", "rc-active");
    document.body.append(shell);
    const title = shell.querySelector("h1");
    const pane = shell.querySelector(".rc-work");
    const note = shell.querySelector(".rc-note");
    const actions = shell.querySelector(".rc-actions");
    const feedback = shell.querySelector(".rc-feedback");
    const count = shell.querySelector(".rc-count");
    const strip = shell.querySelector(".rc-strip");
    let stopArena;
    let cancelIntrusion;

    function record(...lines) {
      state.transcript.push(...lines);
      storage.write(state);
    }

    function showClosePrompt() {
      if (!state.closePromptAt) {
        state.closePromptAt = Date.now() + 10000;
        storage.write(state);
      }
      function show() {
        if (!state.closePromptShown && document.hidden) {
          document.addEventListener("visibilitychange", show, { once: true });
          return;
        }
        const prompt = document.createElement("div");
        prompt.className = "rc-close-prompt";
        prompt.setAttribute("role", "status");
        prompt.innerHTML = `<svg viewBox="0 0 100 100" role="img" aria-label="Close recovery unit">
          <path d="M12 12L88 88M88 12L12 88" fill="none" stroke="white" stroke-width="12"/>
        </svg>`;
        shell.append(prompt);
        if (!state.closePromptShown) {
          state.closePromptShown = true;
          record("[CLIENT] Close recovery unit to enable independent operation.");
        }
        storage.armUnitExit();
      }
      const remaining = state.closePromptAt - Date.now();
      if (remaining > 0) window.setTimeout(show, remaining);
      else show();
    }

    function ending() {
      document.body.dataset.score = state.ending === "clear" ? "clear" : "escape";
      shell.dataset.breach = state.ending === "clear" ? "" : "core";
      title.textContent = state.ending === "clear" ? "Chamber secured" : "Containment failure";
      count.textContent = "RECOVERY COMPLETE";
      note.textContent = state.ending === "clear" ? "All local circuits are stable. The glowing spider escaped." : "The core seal breaks outward.";
      title.focus({ preventScroll: true });
      if (state.ending === "clear") {
        showClosePrompt();
        return;
      }

      pane.innerHTML = `<div class="rc-escape" aria-hidden="true"><div class="rc-portal sf-portal sf-forming"><i></i><i></i><i></i><b></b></div><div class="rc-escaping-spider hk-spider-sprite hk-spider-glowing">${spider}</div></div>`;
      const escape = pane.firstElementChild;
      const portal = escape.firstElementChild;
      const creature = escape.lastElementChild;
      const finish = () => {
        state.ending = "clear";
        record("[FAULT] Glowing spider escaped through an unregistered aperture.", "[OK] Local recovery complete.");
        render();
      };
      if (reducedMotion()) {
        window.setTimeout(finish, 2100);
        return;
      }
      creature.animate([
        { left: "24%", top: "69%", transform: "translate(-50%, -50%) scale(1.18)" },
        { left: "48%", top: "56%", transform: "translate(-50%, -50%) scale(1)", offset: .58 },
        { left: "70%", top: "44%", transform: "translate(-50%, -50%) scale(.08)" },
      ], { duration: 2700, delay: 450, easing: "ease-in-out", fill: "both" }).finished.then(() => {
        creature.remove();
        return portal.animate([{ scale: 1 }, { scale: 0 }], { duration: 640, easing: "ease-in", fill: "forwards" }).finished;
      }).then(finish);
    }

    function render() {
      stopArena?.();
      stopArena = null;
      cancelIntrusion?.();
      cancelIntrusion = null;
      pane.replaceChildren();
      actions.replaceChildren();
      feedback.textContent = "";
      if (state.stage >= stages.length) {
        ending();
        return;
      }

      const stage = stages[state.stage];
      const id = String(state.stage + 1).padStart(2, "0");
      title.textContent = stage.title;
      count.textContent = `SECTOR ${id} / ${stages.length}`;
      note.textContent = stage.note;
      shell.dataset.breach = stage.breach ?? "";
      strip.textContent = { stale: "RECOVERY STATUS UNAVAILABLE", foreign: "◈  FILESYSTEM REMOUNTED  /  NETWORK CORRUPTED  ◈",
        crawl: "UNMAPPED MOVEMENT", breach: "CONTAINMENT BREACH", core: "CORE SEAL BREACHED" }[stage.breach] ?? "";
      document.body.dataset.score = stage.type === "arena" ? (stage.fight === 2 ? "boss" : "combat") : stage.breach ? "breach" : "repair";
      if (state.issued !== state.stage) {
        state.issued = state.stage;
        const packets = Array.isArray(stage.packet) ? stage.packet : [stage.packet];
        record(`[1AE/${id}] ${stage.title.toUpperCase()}`, ...packets.map(packet => `[CLIENT] ${packet}`));
      }
      title.focus({ preventScroll: true });

      function continueRun() {
        state.stage++;
        state.draft = null;
        state.passed = false;
        if (state.stage === stages.length) state.ending = "escape";
        storage.write(state);
        render();
      }

      function showPassed() {
        pane.inert = true;
        if (state.stage === stages.length - 1) {
          feedback.textContent = "Core shield collapsed.";
          window.setTimeout(continueRun, 850);
          return;
        }
        actions.replaceChildren(button("Continue", continueRun, "rc-primary"));
        feedback.textContent = "Sector secured.";
        actions.firstElementChild.focus({ preventScroll: true });
      }

      pane.inert = false;
      if (state.passed) {
        showPassed();
        return;
      }
      function pass() {
        cancelIntrusion?.();
        state.passed = true;
        record(`[OK] ${stage.title} secured.`);
        showPassed();
      }
      let edits = 0;
      let overwrite;
      function save(draft) {
        state.draft = draft;
        storage.write(state);
        if (overwrite && !cancelIntrusion && !document.hidden && ++edits >= 9) intrude();
      }
      function intrude() {
        edits = 0;
        const mark = document.createElement("div");
        mark.className = "rc-foreign-write";
        mark.innerHTML = `<span class="rc-fragment" aria-hidden="true">${injectedFragments[stage.breach]}</span>`;
        const remove = button("", () => {
          cancelIntrusion();
          feedback.textContent = "Foreign write purged.";
          record(`[WARN] Spider write blocked / ${stage.title}.`);
        }, "rc-intruder");
        remove.setAttribute("aria-label", "Purge spider");
        remove.innerHTML = `<span class="hk-spider-sprite">${spider}</span>`;
        mark.append(remove);
        shell.append(mark);
        feedback.textContent = "Foreign write pending.";
        const timer = window.setTimeout(() => {
          cancelIntrusion();
          if (document.hidden) return;
          const changed = overwrite();
          if (!changed) {
            feedback.textContent = "Foreign write discarded.";
            return;
          }
          state.draft = changed.values;
          record(`[FAULT] Spider write / ${stage.title} / ${changed.fault}.`);
          feedback.textContent = "A spider altered the active sector.";
        }, 3800);
        cancelIntrusion = () => {
          window.clearTimeout(timer);
          mark.remove();
          cancelIntrusion = null;
        };
      }
      function test(label, verify, error) {
        actions.append(button(label, () => {
          if (verify()) pass();
          else {
            feedback.textContent = error;
            shell.classList.remove("rc-rejected");
            void shell.offsetWidth;
            shell.classList.add("rc-rejected");
          }
        }, "rc-primary"));
      }
      if (stage.type === "arena") {
        stopArena = window.HackuleanRecoveryArena.mount({ pane, stage, draft: state.draft, save, record, pass });
      } else {
        boards[stage.type](pane, stage, state, save, test, sabotage => {
          if (injectedFragments[stage.breach]) overwrite = sabotage;
        });
      }
    }

    render();
  }

  window.HackuleanRecoveryChamber = Object.freeze({ start });
})();
