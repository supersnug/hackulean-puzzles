(() => {
  const key = "hackulean_puzzle06_secret_spider";
  const categories = ["DAMAGED", "QUARANTINE", "UNSORTED"];
  const phases = ["waiting", "arrival", "normal-record", "throwing", "category", "category-record", "fragments", "corrupted", "runner", "infected", "cleansed", "release", "breakout", "portal"];
  const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const wait = ms => new Promise(resolve => window.setTimeout(resolve, ms));

  function plan(seed, records, random) {
    const ids = records.map(record => record[0]);
    const take = list => list.splice(Math.floor(random() * list.length), 1)[0];
    const normalRecord = take(ids);
    const allocations = [...categories, take([...categories]), take([...categories])];
    const moves = Array.from({ length: allocations.length }, () => ({ id: take(ids), category: take(allocations) }));
    const category = take([...categories]);
    const target = take(moves.filter(move => move.category === category));
    return { seed, phase: "waiting", startAt: Date.now() + 10000, normalRecord, moves, category, target: target.id, moved: 0 };
  }

  function read(seed) {
    try {
      const saved = JSON.parse(localStorage.getItem(key));
      if (saved?.seed === seed && phases.includes(saved.phase)) return saved;
    } catch (_) {}
    return null;
  }

  function center(node) {
    const { left, top, width, height } = node.getBoundingClientRect();
    return { x: left + width / 2, y: top + height / 2 };
  }

  function scrollTo(node) {
    node.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "instant" });
    return center(node);
  }

  function place(node, { x, y }) {
    node.style.left = `${x}px`;
    node.style.top = `${y}px`;
  }

  async function travel(node, target, { ms = 650, arc = 45, scale = 1, tilt = 0, easing = "ease-in-out" } = {}) {
    const from = { x: parseFloat(node.style.left), y: parseFloat(node.style.top) };
    const dx = target.x - from.x;
    const dy = target.y - from.y;
    const end = `translate(${dx}px, ${dy}px) rotate(${tilt}deg) scale(${scale})`;
    let motion;
    if (reduced()) await wait(Math.min(160, ms));
    else {
      motion = node.animate([
        { transform: node.style.transform || "none" },
        { transform: `translate(${dx * .46}px, ${dy * .46 - arc}px) rotate(${tilt * .46}deg)`, offset: .46 },
        { transform: end },
      ], { duration: ms, easing, fill: "forwards" });
      await motion.finished;
    }
    place(node, target);
    node.style.transform = `rotate(${tilt}deg) scale(${scale})`;
    motion?.cancel();
  }

  async function fall(node, destination) {
    node.style.setProperty("--hk-fall-x", `${destination.x - parseFloat(node.style.left)}px`);
    node.style.setProperty("--hk-fall-distance", `${destination.y - parseFloat(node.style.top)}px`);
    node.classList.add("md-falling-actor");
    const [motion] = node.getAnimations();
    if (motion) await motion.finished;
    else await wait(150);
    place(node, destination);
    node.classList.remove("md-falling-actor");
  }

  function grab(spider) {
    const grips = document.createElement("span");
    grips.className = "md-spider-grips";
    grips.innerHTML = '<svg viewBox="0 0 120 68" aria-hidden="true"><path d="M40 34 Q32 47 30 62 L30 67 L40 67 M80 34 Q88 47 90 62 L90 67 L80 67"/></svg>';
    spider.classList.add("hk-spider-hauling");
    spider.append(grips);
    return () => {
      spider.classList.remove("hk-spider-hauling");
      grips.remove();
    };
  }

  function create({ seed, records, random, getRow, showCollection, renderCollection, inspectRecord, startInfectedX }) {
    const state = read(seed) ?? plan(seed, records.NORMAL, random("spider-route"));
    const logo = document.querySelector("#database-manager .viewer-mark");
    const dialog = document.getElementById("fragment-dialog");
    const close = document.getElementById("fragment-dialog-close");
    const warning = document.getElementById("secret-fragment-virus-alert");
    const integrity = document.getElementById("integrity-dialog");
    const actors = document.createElement("div");
    actors.className = "md-secret-actors";
    actors.setAttribute("aria-hidden", "true");
    actors.style.setProperty("--viewer-violet", getComputedStyle(logo).getPropertyValue("--viewer-violet"));
    const events = new AbortController();
    let busy = false;
    let timer;
    let spreadTimer;
    let warningTimer;
    let signatureTimer;
    let runnerTimer;
    let gameCleanup;
    let stagePortal;
    let signatureClicks = 0;

    function save(patch) {
      Object.assign(state, patch);
      try { localStorage.setItem(key, JSON.stringify(state)); } catch (_) {}
    }

    function rail(category) { return document.querySelector(`.rail-button[data-collection="${category}"]`); }

    function moveRecord({ id, category }) {
      const index = records.NORMAL.findIndex(record => record[0] === id);
      if (index >= 0) records[category].push(records.NORMAL.splice(index, 1)[0]);
    }

    function restoreRecords() { state.moves.slice(0, state.moved).forEach(moveRecord); }

    function markClues() {
      document.querySelectorAll(".md-spider-trace").forEach(node => node.classList.remove("md-spider-trace"));
      let trace;
      if (state.phase === "normal-record") trace = getRow(state.normalRecord);
      if (state.phase === "category") trace = rail(state.category);
      if (state.phase === "category-record") trace = getRow(state.target);
      if (trace) trace.classList.add("md-spider-trace");
    }

    function makeSpider(point, parent = actors) {
      const node = document.createElement("div");
      node.className = "md-secret-spider hk-spider-sprite hk-spider-glowing";
      node.setAttribute("aria-hidden", "true");
      node.innerHTML = window.HackuleanSpiderFinale.spiderMarkup;
      place(node, point);
      parent.append(node);
      return node;
    }

    function actorClone(node, className) {
      const actor = node.cloneNode(true);
      actor.classList.add(className);
      actor.removeAttribute("id");
      actor.tabIndex = -1;
      place(actor, center(node));
      actors.append(actor);
      return actor;
    }

    function scene(play) {
      if (busy || events.signal.aborted) return;
      busy = true;
      play().catch(error => {
        if (!events.signal.aborted) console.error(error);
      }).finally(() => {
        busy = false;
        actors.replaceChildren();
        logo.style.removeProperty("visibility");
        dialog.querySelectorAll(".md-secret-spider").forEach(node => node.remove());
        close.setAttribute("aria-disabled", String(fragmentLocked()));
        markClues();
      });
    }

    async function arrival() {
      save({ phase: "arrival" });
      showCollection("NORMAL");
      const nest = scrollTo(logo);
      const fallen = { x: nest.x, y: innerHeight + 70 };
      const hole = document.createElement("div");
      hole.className = "md-logo-hole";
      const { width, height } = logo.getBoundingClientRect();
      Object.assign(hole.style, { width: `${width}px`, height: `${height}px`, clipPath: getComputedStyle(logo).clipPath });
      place(hole, nest);
      actors.append(hole);
      const badge = actorClone(logo, "md-falling-mark");
      logo.style.visibility = "hidden";
      await fall(badge, fallen);

      const portal = document.createElement("div");
      portal.className = "md-secret-portal sf-portal sf-forming";
      portal.innerHTML = "<i></i><i></i><i></i><b></b>";
      hole.append(portal);
      await wait(480);
      const spider = makeSpider(nest);
      spider.style.transform = "scale(.12)";
      await travel(spider, { x: nest.x + 92, y: nest.y + 90 }, { ms: 700, arc: 55 });
      portal.classList.replace("sf-forming", "sf-sealed");
      await wait(610);
      portal.remove();

      await fall(spider, { x: fallen.x, y: fallen.y - 52 });
      const release = grab(spider);
      await Promise.all([
        travel(badge, nest, { ms: 1050, arc: 0 }),
        travel(spider, { x: nest.x, y: nest.y - 52 }, { ms: 1050, arc: 0 }),
      ]);
      release();
      logo.style.removeProperty("visibility");
      badge.remove();
      hole.remove();
      const row = getRow(state.normalRecord);
      await travel(spider, scrollTo(row), { ms: 890, arc: 74, scale: .08 });
      save({ phase: "normal-record" });
    }

    async function throwRecords(spider = null) {
      showCollection("NORMAL");
      if (!spider) spider = makeSpider(center(rail("NORMAL")));
      while (state.moved < state.moves.length) {
        const move = state.moves[state.moved];
        const row = getRow(move.id);
        const at = scrollTo(row);
        await travel(spider, { x: at.x, y: at.y - 44 }, { ms: 465, arc: 30 });
        const thrown = actorClone(row, "md-thrown-record");
        thrown.style.width = `${Math.min(390, row.offsetWidth)}px`;
        row.style.visibility = "hidden";
        const release = grab(spider);
        await Promise.all([
          travel(spider, { x: at.x, y: at.y - 64 }, { ms: 330, arc: 0 }),
          travel(thrown, { x: at.x, y: at.y - 20 }, { ms: 330, arc: 0 }),
        ]);
        release();
        const drop = center(rail(move.category));
        await travel(thrown, drop, { ms: 650, arc: 90, scale: .32, tilt: -22, easing: "cubic-bezier(.25, .42, .56, .94)" });
        thrown.remove();
        moveRecord(move);
        save({ moved: state.moved + 1 });
        renderCollection("NORMAL");
      }
      await travel(spider, scrollTo(rail(state.category)), { ms: 690, arc: 65, scale: .1 });
      save({ phase: "category" });
    }

    function visit(category) {
      if (state.phase !== "category" || category !== state.category) return;
      scene(async () => {
        const toolbar = document.querySelector("#collections-panel .browser-toolbar");
        scrollTo(toolbar);
        const bounds = toolbar.getBoundingClientRect();
        const origin = { x: bounds.right - 32, y: bounds.bottom + 24 };
        const spider = makeSpider(origin);
        spider.style.transform = "scale(.18)";
        await travel(spider, { x: origin.x - 32, y: origin.y + 35 }, { ms: 420, arc: 18 });
        await wait(280);
        await travel(spider, scrollTo(getRow(state.target)), { ms: 730, arc: 60, scale: .1 });
        save({ phase: "category-record" });
      });
    }

    function blocks() { return [...dialog.querySelectorAll(".fragment-block")]; }

    function fragmentPlan(size) {
      const next = random("spider-fragments");
      const hex = length => Array.from({ length }, () => Math.floor(next() * 16).toString(16).toUpperCase()).join("");
      const available = Array.from({ length: size }, (_, index) => index);
      const edits = Array.from({ length: Math.min(6, size) }, () => ({
        index: available.splice(Math.floor(next() * available.length), 1)[0],
        id: `FRG-${hex(4)}`, hash: Array.from({ length: 4 }, () => hex(2)).join(" "),
      }));
      return { edits, corrupted: edits.at(-1).index };
    }

    function applyEdit(block, edit) {
      block.querySelector("span").textContent = edit.id;
      block.querySelector("strong").textContent = edit.hash;
    }

    function corruptFragment(broken, index) {
      broken.classList.remove("valid");
      broken.classList.add("md-corrupted-fragment");
      broken.style.setProperty("--md-corruption-cycle", `${1500 + (index % 7) * 110}ms`);
      const label = broken.querySelector("small");
      label.textContent = label.textContent.replace("VALID", "CORRUPTED");
    }

    function showVirusWarning() {
      if (!state.warningAt) save({ warningAt: Date.now() });
      warning.hidden = false;
      const remaining = state.warningAt + 3400 - Date.now();
      if (remaining > 0) {
        warning.classList.add("md-virus-flashing");
        window.clearTimeout(warningTimer);
        warningTimer = window.setTimeout(() => warning.classList.remove("md-virus-flashing"), remaining);
      }
    }

    function openRunner() {
      const runner = document.createElement("iframe");
      runner.className = "md-virus-runner";
      runner.title = "Virus fragment runner";
      runner.src = `../fixcorruption/runner.html?layout=9&run=${encodeURIComponent(state.runnerId ?? state.seed)}`;
      document.getElementById("database-manager").inert = true;
      document.body.append(runner);
      window.addEventListener("message", event => {
        if (event.origin !== location.origin || event.source !== runner.contentWindow ||
            event.data?.type !== "hackulean:puzzle06-runner-complete" || state.phase !== "runner") return;
        runner.remove();
        save({ phase: "infected", game: 0 });
        playInfectedGame();
      }, { signal: events.signal });
    }

    function playInfectedGame() {
      const manager = document.getElementById("database-manager");
      manager.inert = true;
      const next = () => {
        if (state.game + 1 === window.HackuleanInfectedGames.count) {
          save({ phase: "cleansed", infected: [state.corrupted] });
          manager.inert = false;
          inspectRecord(state.category, state.target);
          return;
        }
        save({ game: state.game + 1 });
        playInfectedGame();
      };
      gameCleanup = state.game === 3 ? startInfectedX(next) : window.HackuleanInfectedGames.play(state.game, next);
    }

    warning.addEventListener("click", () => {
      if (warning.hidden || !dialog.open || state.phase !== "corrupted") return;
      warning.classList.remove("is-glitching");
      void warning.offsetWidth;
      warning.classList.add("is-glitching");
      window.clearTimeout(signatureTimer);
      signatureTimer = window.setTimeout(() => warning.classList.remove("is-glitching"), 130);
      if (++signatureClicks < 5) return;

      save({ phase: "runner", runnerId: `${seed}-${Date.now()}` });
      dialog.classList.add("virus-runner-launch");
      runnerTimer = window.setTimeout(() => {
        dialog.close();
        dialog.classList.remove("virus-runner-launch");
        openRunner();
      }, reduced() ? 20 : 700);
    }, { signal: events.signal });

    function showCorruption() {
      const list = blocks();
      const grid = list[0].parentElement;
      const summary = document.getElementById("fragment-dialog-summary");
      if (!state.infected) save({ infected: [state.corrupted] });
      const infected = new Set(state.infected);
      state.edits.forEach(edit => applyEdit(list[edit.index], edit));
      infected.forEach(index => corruptFragment(list[index], index));
      close.setAttribute("aria-disabled", "true");
      window.clearTimeout(spreadTimer);

      function spread() {
        summary.textContent = summary.textContent.replace(/\d+ irregular/, `${infected.size} irregular`);
        if (infected.size === list.length) {
          showVirusWarning();
          return;
        }

        const next = random(`fragment-spread-${infected.size}`);
        spreadTimer = window.setTimeout(() => {
          if (!dialog.open || events.signal.aborted) return;
          const columns = getComputedStyle(grid).gridTemplateColumns.trim().split(/\s+/).length;
          const neighbors = new Set();
          for (const index of infected) {
            const nearby = [index - columns, index + columns];
            if (index % columns > 0) nearby.push(index - 1);
            if (index % columns < columns - 1) nearby.push(index + 1);
            nearby.filter(cell => cell >= 0 && cell < list.length && !infected.has(cell)).forEach(cell => neighbors.add(cell));
          }
          const choices = [...neighbors];
          const index = choices[Math.floor(next() * choices.length)];
          infected.add(index);
          corruptFragment(list[index], index);
          save({ infected: [...infected] });
          spread();
        }, 380 + next() * 640);
      }
      spread();
    }

    function cracks(origin) {
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.classList.add("md-breakout-cracks");
      svg.setAttribute("viewBox", `0 0 ${innerWidth} ${innerHeight}`);
      const next = random("breakout-cracks");
      const distance = Math.hypot(innerWidth, innerHeight);
      for (let i = 0; i < 15; i++) {
        const angle = i * Math.PI * 2 / 15 + next() * .17;
        const path = document.createElementNS(svg.namespaceURI, "path");
        let route = `M ${origin.x} ${origin.y}`;
        for (let branch = 1; branch <= 8; branch++) {
          const at = distance * branch / 8;
          route += ` L ${origin.x + Math.cos(angle) * at + (next() - .5) * 90} ${origin.y + Math.sin(angle) * at + (next() - .5) * 90}`;
        }
        path.setAttribute("d", route);
        path.setAttribute("pathLength", "1");
        svg.append(path);
      }
      actors.append(svg);
      return svg;
    }

    function makePortal(at, enterable = false) {
      const portal = document.createElement(enterable ? "button" : "div");
      portal.className = "md-breakout-portal sf-portal sf-forming";
      portal.innerHTML = "<i></i><i></i><i></i><b></b>";
      place(portal, at);
      return portal;
    }

    function showExitPortal() {
      const manager = document.getElementById("database-manager");
      manager.classList.add("hidden");
      dialog.close();
      stagePortal = makePortal({ x: innerWidth / 2, y: innerHeight / 2 }, true);
      stagePortal.type = "button";
      stagePortal.setAttribute("aria-label", "Enter portal to Puzzle 1");
      document.body.append(stagePortal);
      stagePortal.focus({ preventScroll: true });
      stagePortal.addEventListener("click", () => {
        window.HackuleanRecoveryState.finishPuzzleSix();
        stagePortal.disabled = true;
        stagePortal.classList.replace("sf-forming", "sf-portal-expand");
        window.setTimeout(() => { location.href = "../hackpretend/"; }, reduced() ? 50 : 950);
      }, { once: true });
    }

    async function releaseSpider(block, original) {
      dialog.classList.add("md-release-glitch");
      await wait(5000);
      dialog.classList.remove("md-release-glitch");
      const origin = center(block);
      const spider = makeSpider(origin, dialog);
      spider.style.transform = "scale(.12)";
      await travel(spider, { x: origin.x, y: origin.y - block.offsetHeight / 2 - 24 }, { ms: 330, arc: 22 });
      block.replaceWith(original);
      document.getElementById("fragment-dialog-summary").textContent =
        document.getElementById("fragment-dialog-summary").textContent.replace(/\d+ irregular/, "0 irregular");
      save({ phase: "breakout", infected: [] });
      await travel(spider, center(dialog.querySelector(".fragment-dialog-header")), { ms: 650, arc: 42 });
      actors.append(spider);
      dialog.close();
      await breakViewer(spider);
    }

    async function breakViewer(spider) {
      const at = scrollTo(logo);
      spider ??= makeSpider({ x: innerWidth / 2, y: innerHeight / 2 });
      await travel(spider, at, { ms: 700, arc: 70 });
      const breaks = cracks(at);
      const badge = actorClone(logo, "md-falling-mark");
      logo.style.visibility = "hidden";
      const bottom = { x: at.x, y: innerHeight + 55 };
      await Promise.all([
        fall(badge, bottom),
        fall(spider, { x: bottom.x, y: bottom.y - 52 }),
      ]);
      const letGo = grab(spider);
      const aim = { x: Math.min(innerWidth - 65, at.x + 120), y: Math.max(75, innerHeight * .45) };
      await Promise.all([travel(badge, aim, { ms: 1050, arc: 0 }), travel(spider, { x: aim.x, y: aim.y - 52 }, { ms: 1050, arc: 0 })]);
      badge.classList.add("md-badge-forming");
      await wait(1100);
      letGo();
      const escape = makePortal(aim);
      actors.append(escape);
      badge.remove();
      await travel(spider, aim, { ms: 930, arc: 38, scale: .08 });
      spider.remove();
      escape.classList.replace("sf-forming", "sf-sealed");
      await wait(650);
      escape.remove();
      const behind = makePortal({ x: innerWidth / 2, y: innerHeight / 2 });
      behind.classList.add("md-behind-portal");
      document.body.prepend(behind);
      breaks.classList.add("md-cracks-spreading");
      await wait(5000);
      const manager = document.getElementById("database-manager");
      manager.classList.add("md-viewer-shatter");
      await wait(850);
      save({ phase: "portal" });
      showExitPortal();
      behind.remove();
    }

    function inspectCleansed() {
      const initial = blocks()[state.corrupted];
      const original = initial.cloneNode(true);
      const finalEdit = state.edits.find(edit => edit.index === state.corrupted);
      if (finalEdit) applyEdit(initial, finalEdit);
      corruptFragment(initial, state.corrupted);
      warning.hidden = true;
      warning.classList.remove("md-virus-flashing");
      document.getElementById("fragment-dialog-summary").textContent =
        document.getElementById("fragment-dialog-summary").textContent.replace(/\d+ irregular/, "1 irregular");
      close.setAttribute("aria-disabled", "true");
      if (state.phase === "release") {
        scene(() => releaseSpider(initial, original));
        return;
      }
      initial.tabIndex = 0;
      initial.setAttribute("role", "button");
      initial.setAttribute("aria-label", "Corrupted fragment");
      let hits = 0;
      function trigger() {
        if (state.phase !== "cleansed") return;
        initial.classList.add("is-glitching");
        window.clearTimeout(signatureTimer);
        signatureTimer = window.setTimeout(() => initial.classList.remove("is-glitching"), 130);
        if (++hits < 5) return;
        save({ phase: "release" });
        scene(() => releaseSpider(initial, original));
      }
      initial.addEventListener("click", trigger);
      initial.addEventListener("keydown", event => {
        if (["Enter", " "].includes(event.key) && !event.repeat) {
          event.preventDefault();
          trigger();
        }
      });
    }
    function inspect(record) {
      if (state.phase === "normal-record" && record === state.normalRecord) {
        scene(async () => {
          close.setAttribute("aria-disabled", "true");
          const token = center(blocks()[0]);
          const spider = makeSpider(token, dialog);
          spider.style.transform = "scale(.15)";
          const exit = center(dialog.querySelector(".fragment-dialog-header"));
          await travel(spider, exit, { ms: 760, arc: 52 });
          actors.append(spider);
          dialog.close();
          save({ phase: "throwing" });
          await throwRecords(spider);
        });
        return;
      }
      if (record !== state.target) return;
      if (state.phase === "cleansed" || state.phase === "release") {
        inspectCleansed();
        return;
      }
      if (state.phase === "corrupted") {
        showCorruption();
        return;
      }
      if (state.phase !== "category-record" && state.phase !== "fragments") return;
      scene(async () => {
        close.setAttribute("aria-disabled", "true");
        const list = blocks();
        if (!state.edits) save(fragmentPlan(list.length));
        save({ phase: "fragments" });
        const spider = makeSpider(center(list[0]), dialog);
        for (const edit of state.edits) {
          const block = list[edit.index];
          await travel(spider, scrollTo(block), { ms: 485, arc: 28 });
          block.classList.add("md-fragment-glitch");
          await wait(145);
          applyEdit(block, edit);
          await wait(235);
          block.classList.remove("md-fragment-glitch");
        }
        await travel(spider, center(list[state.corrupted]), { ms: 580, arc: 36, scale: .06 });
        save({ phase: "corrupted", infected: [state.corrupted], warningAt: null });
        showCorruption();
      });
    }

    function tryArrival() {
      window.clearTimeout(timer);
      if (!["waiting", "arrival"].includes(state.phase) || document.hidden || dialog.open || integrity.open) return;
      timer = window.setTimeout(() => {
        if (!document.hidden && !dialog.open && !integrity.open) scene(arrival);
      }, Math.max(0, state.startAt - Date.now()));
    }

    function show() {
      document.body.append(actors);
      save({});
      if (state.phase === "runner") openRunner();
      else if (state.phase === "infected") playInfectedGame();
      else if (state.phase === "breakout") scene(breakViewer);
      else if (state.phase === "portal") showExitPortal();
      else if (state.phase === "throwing") scene(throwRecords);
      else if (["corrupted", "fragments", "cleansed", "release"].includes(state.phase)) inspectRecord(state.category, state.target);
      else if (state.phase === "waiting" || state.phase === "arrival") {
        const options = { signal: events.signal };
        document.addEventListener("visibilitychange", tryArrival, options);
        dialog.addEventListener("close", tryArrival, options);
        integrity.addEventListener("close", tryArrival, options);
        tryArrival();
      }
      markClues();
    }

    function stop() {
      events.abort();
      window.clearTimeout(timer);
      window.clearTimeout(spreadTimer);
      window.clearTimeout(warningTimer);
      window.clearTimeout(signatureTimer);
      window.clearTimeout(runnerTimer);
      gameCleanup?.();
      stagePortal?.remove();
      actors.remove();
    }

    function fragmentLocked() {
      return busy || ["corrupted", "runner", "cleansed", "release"].includes(state.phase);
    }

    return { show, restoreRecords, markClues, inspect, visit, stop, isBusy: () => busy, fragmentLocked,
      isMoved: id => state.moves.slice(0, state.moved).some(move => move.id === id) };
  }

  window.HackuleanPuzzleSixSpider = Object.freeze({ create });
})();
