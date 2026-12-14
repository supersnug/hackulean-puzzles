(() => {
  const KEY = "hackulean_puzzle05_spider_hunt";
  // Invisible hop positions; the spider moves between them with no markers.
  const SPOTS = [
    { x: 18, y: 24 }, { x: 50, y: 18 }, { x: 82, y: 26 },
    { x: 26, y: 52 }, { x: 50, y: 50 }, { x: 74, y: 54 },
    { x: 16, y: 80 }, { x: 50, y: 82 }, { x: 84, y: 80 },
  ];
  // Each hack: a symptom-only brief (never names the app), the blocking
  // app, and a CRT log that leaks the reasoning — no minigame knowledge
  // required, but the answer is never stated outright.
  const baseHacks = [
    { id: "reopen-wan", label: "REOPEN WAN-0", ms: 60000, app: "network", title: "Re-dialing the delivery interface",
      brief: "The interface is re-dialing an external endpoint.",
      log: ["> carrier lost on LOOP-0 (local, ignore)", "> ARCH-1 heartbeat steady (local, ignore)", "> handshake: repair-cdn.external:443 via WAN-0", "> note: only the outside line can be cut"],
      puzzle: { kind: "pick", prompt: "Which interface must stay isolated?", options: ["LOOP-0", "WAN-0", "ARCH-1"], answer: "WAN-0" } },
    { id: "respawn-helper", label: "RESPAWN HELPER", ms: 60000, app: "tasks", title: "Restarting unsigned children",
      brief: "Two unsigned child processes keep respawning.",
      log: ["> pid 7 steady · pid 52 steady (signed, ignore)", "> pid 412 + pid 608: restart loop, signer NONE", "> both fork from supervisor job-19", "> note: suspend the supervisor, not the children"],
      puzzle: { kind: "pick", prompt: "Which supervisor owns the unsigned children?", options: ["job-07", "job-19", "job-42"], answer: "job-19" } },
    { id: "forge-manifest", label: "FORGE MANIFEST", ms: 65000, app: "files", title: "Forging a boot manifest",
      brief: "Unarchived records are appearing in the ledger.",
      log: ["> ledger: 3 fragments filed, checksums PASS", "> each filed span holds 32 bytes", "> forged span claims 128 bytes (too long)", "> note: a true record covers exactly the filed spans"],
      puzzle: { kind: "math", prompt: "Filed spans hold 32 bytes each, 3 spans total. How many bytes is a true record?", answer: "96" } },
    { id: "poison-route", label: "POISON ROUTE", ms: 60000, app: "network", title: "Rewriting the host mapping",
      brief: "Archive requests are being routed through a detour.",
      log: ["> route.conf: HOST archive.internal = 10.5.0.20", "> rig dials 10.5.0.20 via forced proxy", "> direct path needs no proxy", "> note: the last octet is what changed"],
      puzzle: { kind: "text", prompt: "Restore the host's last octet (10.5.0.x).", answer: "20" } },
    { id: "hide-payload", label: "HIDE PAYLOAD", ms: 60000, app: "files", title: "Stashing a payload",
      brief: "An unlisted payload is being stashed among records.",
      log: ["> quarantine receipt Q-05 lists 3 payloads", "> rig smuggles 2 more behind the stacks", "> note: count everything, listed + smuggled"],
      puzzle: { kind: "math", prompt: "Three payloads quarantined under receipt Q-05. 3 + 2 = ?", answer: "5" } },
    { id: "wake-supervisor", label: "WAKE SUPERVISOR", ms: 65000, app: "tasks", title: "Waking the supervisor",
      brief: "A suspended supervisor process is warming back up.",
      log: ["> job-19 heartbeat rising", "> children pids: 412 (restarts fast), 608 (restarts slow)", "> note: 412 finishes restarting first — stop it before it completes"],
      puzzle: { kind: "text", prompt: "Infected children are PIDs 412 and 608. Enter the one that restarts fastest.", answer: "412" } },
  ];
  const baseSetbacks = [
    { title: "LINE REOPENED", log: ["> WAN-0 handshake complete", "> note: the outside line is the only cuttable one"],
      puzzle: { kind: "pick", prompt: "Cut the outside line.", options: ["LOOP-0", "WAN-0", "ARCH-1"], answer: "WAN-0" } },
    { title: "CHILDREN TWITCHING", log: ["> pid 412 restarting… pid 608 restarting…", "> note: 412 restarts fastest — stop it before it finishes"],
      puzzle: { kind: "text", prompt: "Enter the PID that restarts fastest.", answer: "412" } },
    { title: "PAPERS STREWN", log: ["> 16 sheets scattered, 3 already gathered", "> note: gather the rest — how many remain?"],
      puzzle: { kind: "math", prompt: "16 strewn − 3 gathered = ?", answer: "13" } },
  ];
  function read() { try { const v = JSON.parse(localStorage.getItem(KEY)); return v && typeof v === "object" ? v : null; } catch (_) { return null; } }
  function write(patch) { try { localStorage.setItem(KEY, JSON.stringify({ ...(read() || {}), ...patch })); } catch (_) {} }
  function ruinsFallen() { try { return JSON.parse(localStorage.getItem("hackulean_puzzle05_desktop_ruins"))?.phase === "fallen"; } catch (_) { return false; } }
  let root = null, timers = [], raf = 0, last = 0, winSeq = 0;
  let hacks = baseHacks, setbacks = baseSetbacks;
  const S = { spot: 4, hack: 0, hacksBlocked: 0, hacksDone: 0, escaped: false, hackLeft: baseHacks[0].ms, hopAt: 0, setback: null, appOpen: null };
  function later(fn, ms) { const id = setTimeout(() => { timers = timers.filter(t => t !== id); fn(); }, ms); timers.push(id); return id; }
  function clearTimers() { timers.forEach(clearTimeout); timers = []; cancelAnimationFrame(raf); raf = 0; }
  function el(tag, cls, text) { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; }
  function maybeBegin() {
    if (!ruinsFallen() || document.querySelector(".psh-stage")) return;
    const seed = window.HackuleanInfectedDesktop.read()?.state?.seed;
    if (seed) {
      const { translate } = window.HackuleanInfectedDesktopModel.forRun(seed);
      const translatePuzzle = item => ({
        ...item,
        title: translate(item.title),
        label: item.label && translate(item.label),
        log: item.log.map(translate),
        puzzle: {
          ...item.puzzle,
          prompt: translate(item.puzzle.prompt),
          answer: translate(item.puzzle.answer),
          options: item.puzzle.options?.map(translate),
        },
      });
      hacks = baseHacks.map(translatePuzzle);
      setbacks = baseSetbacks.map(translatePuzzle);
    }
    const saved = read();
    if (saved?.escaped) { buildEscape(); return; }
    if (saved) {
      build(false);
      S.hacksBlocked = saved.hacksBlocked | 0; S.hacksDone = saved.hacksDone | 0;
      S.hack = Math.min(saved.hack | 0, hacks.length - 1); S.spot = saved.spot ?? 4;
      if (S.hacksBlocked + S.hacksDone >= 5) return escape();
      return rigLive();
    }
    build(true);
    rigEntry();
  }
  function build(waking = true) {
    root = el("main", "psh-stage");
    root.setAttribute("aria-label", "Spider counterattack");
    root.innerHTML = '<div class="psh-grid" aria-hidden="true"></div><div class="psh-rig"><div class="psh-crt"><div class="psh-screen" role="status"></div></div><div class="psh-spider" role="img" aria-label="Spider"></div></div><section class="psh-panel" aria-label="Response tools"><h2>SPIDER COUNTERATTACK</h2><p class="psh-status">The spider stirs at the center of the grid.</p><div class="psh-hack"><span class="psh-hack-label"></span><div class="psh-track" role="progressbar" aria-label="Spider hack progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i></i></div></div><div class="psh-tools"><button type="button" data-app="tasks">Process Monitor</button><button type="button" data-app="network">Network Console</button><button type="button" data-app="files">File Explorer</button></div><p class="psh-score"></p></section><div class="psh-wins"></div>';
    if (waking) root.classList.add("psh-waking");
    else root.classList.add("psh-awake");
    document.body.append(root);
    root.querySelector(".psh-spider").innerHTML = window.HackuleanSpiderFinale.spiderMarkup;
    root.querySelectorAll("[data-app]").forEach(btn => btn.addEventListener("click", () => openApp(btn.dataset.app)));
  }
  // Wake: one message only. The spider scuttles fully off-screen
  // (top-right, no fade), waits, then hauls the rig back along the same
  // path. Never duplicates, never teleports.
  function rigEntry() {
    const idle = document.querySelector(".pdr-spider");
    const rig = root.querySelector(".psh-rig");
    rig.style.left = "50%"; rig.style.top = "50%"; rig.style.display = "none";
    setStatus("The spider is back — and it brought a rig.");
    later(() => { root.classList.add("psh-glitching"); }, 1400);
    later(() => { root.classList.remove("psh-waking"); root.classList.add("psh-awake"); }, 3400);
    later(() => { if (idle) idle.classList.add("psh-fetching"); }, 3600);
    later(() => { if (idle) idle.style.display = "none"; }, 5600);
    later(() => { rig.style.display = ""; rig.classList.add("psh-dragging"); }, 8600);
    later(() => {
      rig.classList.remove("psh-dragging"); rig.classList.add("psh-live");
      root.classList.add("psh-live"); root.classList.remove("psh-glitching");
      setStatus("The spider is typing on the rig. Read its screen, open the right console, shut it down.");
      startHack();
    }, 11200);
  }
  function rigLive() {
    const idle = document.querySelector(".pdr-spider"); if (idle) idle.style.display = "none";
    const rig = root.querySelector(".psh-rig");
    rig.style.display = ""; rig.classList.add("psh-live"); root.classList.add("psh-live");
    placeSpider();
    setStatus("The spider is typing on the rig. Read its screen, open the right console, shut it down.");
    startHack();
  }
  function setStatus(text) { root.querySelector(".psh-status").textContent = text; }
  function setScore() { root.querySelector(".psh-score").textContent = `Blocked ${S.hacksBlocked}/5 · Spider hacks completed: ${S.hacksDone}`; }
  function placeSpider() {
    const rig = root.querySelector(".psh-rig"), n = SPOTS[S.spot];
    rig.style.left = `${n.x}%`; rig.style.top = `${n.y}%`;
  }
  function startHack() {
    if (S.escaped) return;
    const hack = hacks[S.hack];
    S.hackLeft = hack.ms; S.setback = null; S.appOpen = null; S.hopAt = performance.now() + 6000;
    S.spot = (S.spot + 3 + Math.floor(Math.random() * 3)) % SPOTS.length;
    placeSpider();
    paint(0, hack.label);
    showLog(hack);
    setStatus(hack.brief);
    setScore(); save();
    last = performance.now();
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(tick);
  }
  function appName(a) { return a === "tasks" ? "Process Monitor" : a === "network" ? "Network Console" : "File Explorer"; }
  function tick(now) {
    if (S.escaped) return;
    if (document.hidden) { last = now; raf = requestAnimationFrame(tick); return; }
    const dt = Math.min(now - last, 100); last = now;
    const hack = hacks[S.hack];
    S.hackLeft -= dt;
    if (now >= S.hopAt && S.hackLeft > 8000) {
      S.hopAt = now + 6000 + Math.random() * 2000;
      S.spot = (S.spot + 1 + Math.floor(Math.random() * (SPOTS.length - 1))) % SPOTS.length;
      placeSpider();
    }
    paint(1 - S.hackLeft / hack.ms, hack.label);
    if (S.hackLeft <= 0) return hackCompletes();
    raf = requestAnimationFrame(tick);
  }
  // The CRT leaks the reasoning: symptom lines plus a note pointing at the
  // answer without stating it. No minigame knowledge required.
  function showLog(hack) {
    root.querySelector(".psh-screen").textContent = [`> ${hack.label.toLowerCase()} --target archive`, ...hack.log].join("\n").slice(0, 600);
  }
  function paint(frac, label) {
    const bar = root.querySelector(".psh-track"), fill = bar.querySelector("i");
    const pct = Math.max(0, Math.min(100, Math.round(frac * 100)));
    fill.style.width = `${pct}%`; bar.setAttribute("aria-valuenow", String(pct));
    root.querySelector(".psh-hack-label").textContent = label;
  }
  function flashOk(text) { const s = root.querySelector(".psh-screen"); s.textContent = `> ${text}\n${s.textContent}`.slice(0, 600); }
  function openApp(app) {
    if (S.escaped || !root.classList.contains("psh-live")) return;
    closeWindows();
    const hack = hacks[S.hack];
    const id = `app-${app}-${++winSeq}`;
    const win = el("section", "psh-window"); win.dataset.win = id; win.setAttribute("role", "dialog"); win.setAttribute("aria-label", appName(app));
    const bar = el("header", "psh-titlebar"); bar.append(el("strong", "", appName(app)));
    const x = el("button", "", "×"); x.setAttribute("aria-label", `Close ${appName(app)}`); x.addEventListener("click", () => { win.remove(); if (S.appOpen === id) S.appOpen = null; });
    bar.append(x); win.append(bar);
    const body = el("div", "psh-window-body"); win.append(body);
    if (app === hack.app && !S.setback) {
      text(body, hack.title, "h3");
      text(body, hack.puzzle.prompt);
      puzzleForm(body, hack.puzzle, () => {
        cancelAnimationFrame(raf);
        S.hacksBlocked++; flashOk(`blocked ${hack.label.toLowerCase()}`);
        setStatus(`Quiet for now. It moves somewhere unseen.`);
        win.remove(); S.appOpen = null;
        advance();
      });
    } else {
      // Never names the right app; the CRT log rules that out instead.
      text(body, "Wrong console — the spider's screen points elsewhere.");
    }
    root.querySelector(".psh-wins").append(win);
    makeDraggable(win, bar);
    S.appOpen = id;
  }
  function text(parent, value, tag = "p") { const n = document.createElement(tag); n.textContent = value; parent.append(n); return n; }
  function puzzleForm(body, puzzle, onSolve) {
    const form = document.createElement("form");
    if (puzzle.kind === "pick") {
      puzzle.options.forEach(opt => {
        const label = document.createElement("label");
        const input = document.createElement("input");
        input.type = "checkbox";
        input.name = "answer";
        input.value = opt;
        label.append(input, opt); form.append(label);
      });
    } else {
      const prompt = document.createElement("p");
      prompt.className = "psh-prompt"; prompt.textContent = puzzle.prompt;
      form.append(prompt);
      const input = document.createElement("input");
      input.setAttribute("aria-label", puzzle.prompt); input.autocomplete = "off"; input.spellcheck = false;
      input.placeholder = puzzle.kind === "math" ? "Enter the number" : "Enter the value";
      form.append(input);
    }
    const go = document.createElement("button"); go.type = "submit"; go.textContent = "Verify"; form.append(go);
    const msg = text(body, "", "p"); msg.className = "psh-verdict";
    form.addEventListener("submit", event => {
      event.preventDefault();
      const answers = puzzle.kind === "pick"
        ? new FormData(form).getAll("answer")
        : [form.querySelector("input").value];
      if (answers.length !== 1) {
        msg.textContent = "Select exactly one answer.";
        return;
      }
      const value = answers[0].trim();
      if (value.toLowerCase() === puzzle.answer.toLowerCase()) onSolve();
      else msg.textContent = "No match — try again. Nothing was lost.";
    });
    body.append(form);
  }
  function closeWindows() { root.querySelectorAll(".psh-window").forEach(w => w.remove()); S.appOpen = null; }
  function makeDraggable(win, bar) {
    let drag = null;
    bar.style.cursor = "move";
    bar.style.touchAction = "none";
    bar.addEventListener("pointerdown", event => {
      if (event.button !== 0 || event.target.closest("button")) return;
      const r = win.getBoundingClientRect(), stage = root.getBoundingClientRect();
      drag = { id: event.pointerId, dx: event.clientX - r.left, dy: event.clientY - r.top };
      win.style.left = `${r.left - stage.left}px`; win.style.top = `${r.top - stage.top}px`;
      win.style.transform = "none"; win.style.margin = "0";
      try { bar.setPointerCapture(event.pointerId); } catch (_) {}
      event.preventDefault();
    });
    bar.addEventListener("pointermove", event => {
      if (!drag || drag.id !== event.pointerId) return;
      const stage = root.getBoundingClientRect();
      win.style.left = `${Math.max(0, Math.min(event.clientX - stage.left - drag.dx, stage.width - 60))}px`;
      win.style.top = `${Math.max(0, Math.min(event.clientY - stage.top - drag.dy, stage.height - 40))}px`;
    });
    ["pointerup", "pointercancel", "lostpointercapture"].forEach(type => bar.addEventListener(type, event => {
      if (drag && drag.id === event.pointerId) drag = null;
    }));
  }
  function hackCompletes() {
    cancelAnimationFrame(raf);
    const hack = hacks[S.hack];
    S.hacksDone++;
    S.setback = setbacks[S.hacksDone % setbacks.length];
    setStatus("The spider got one through — a corruption popup demands attention.");
    flashOk(`${hack.label.toLowerCase()} completed — popup incoming`);
    setScore(); save();
    popup();
  }
  function popup() {
    closeWindows();
    const pop = el("section", "psh-popup"); pop.setAttribute("role", "alertdialog"); pop.setAttribute("aria-label", S.setback.title);
    const bar = el("header", "psh-titlebar"); bar.append(el("strong", "", `⚠ ${S.setback.title}`));
    pop.append(bar);
    const body = el("div", "psh-window-body"); pop.append(body);
    text(body, "Spider corruption. Solve to dismiss and resume.");
    const excerpt = el("pre", "psh-log-excerpt"); excerpt.textContent = S.setback.log.join("\n");
    body.append(excerpt);
    puzzleForm(body, S.setback.puzzle, () => {
      flashOk("popup cleared");
      setStatus("Popup cleared. Back on the trace.");
      S.setback = null; pop.remove();
      startHack();
    });
    root.querySelector(".psh-wins").append(pop);
    makeDraggable(pop, bar);
  }
  function advance() {
    setScore(); save();
    if (S.hacksBlocked + S.hacksDone >= 5 || S.hack >= hacks.length - 1) {
      if (S.hacksBlocked >= 3) return escape();
      S.hack = Math.min(S.hack + 1, hacks.length - 1); startHack(); return;
    }
    S.hack++; startHack();
  }
  function save() { write({ spot: S.spot, hack: S.hack, hacksBlocked: S.hacksBlocked, hacksDone: S.hacksDone, escaped: S.escaped }); }
  function escape() {
    S.escaped = true; cancelAnimationFrame(raf); save();
    closeWindows();
    const rig = root.querySelector(".psh-rig");
    // Puzzle 7 key-chamber language: the spider shrinks into a portal, then
    // the portal itself closes. The portal opens at the rig's actual rendered
    // position (it may be mid-hop), and the rig is pinned there so the two
    // shrink into the same point.
    const stage = root.getBoundingClientRect(), r = rig.getBoundingClientRect();
    const cx = (r.left + r.width / 2 - stage.left) / stage.width * 100;
    const cy = (r.top + r.height / 2 - stage.top) / stage.height * 100;
    rig.style.transition = "none"; rig.style.left = `${cx}%`; rig.style.top = `${cy}%`;
    const portal = document.createElement("div");
    portal.className = "sf-portal psh-portal sf-forming"; portal.setAttribute("role", "img"); portal.setAttribute("aria-label", "Portal");
    portal.innerHTML = "<i></i><i></i><i></i><b></b>";
    portal.style.left = `${cx}%`; portal.style.top = `${cy}%`;
    root.append(portal);
    setStatus("The spider abandons the rig and dives into a portal…");
    flashOk("signal lost — spider entering portal");
    later(() => { rig.classList.add("psh-escaping"); }, 600);
    later(() => {
      rig.style.display = "none"; portal.classList.remove("sf-forming");
      portal.classList.add("psh-portal-closed");
      renderEscapePanel();
      setStatus("The spider dove into the portal, and it closed behind it…");
    }, 1600);
  }
  function renderEscapePanel() {
    root.classList.add("psh-done");
    root.querySelector(".psh-status").textContent = "The spider dove into the portal, and it closed behind it…";
    root.querySelector(".psh-hack-label").textContent = "SPIDER GONE — PORTAL CLOSED";
    write({ escaped: true });
    // Camera push: the panel and grid rush toward the viewer, the panel
    // slips behind, and the grid passes through. Then the System Core
    // approach begins. Endpoint only — the core does nothing yet.
    later(() => {
      if (!document.querySelector(".psh-stage")) return;
      root.classList.add("psh-diving");
      write({ escaped: true, dove: true });
    }, 1200);
    later(() => {
      if (!document.querySelector(".psh-stage")) return;
      window.HackuleanSystemCore.begin();
      // Opportunistic resume: if the core was already saved as arrived (e.g.
      // a reload raced the first build), rebuild it in its settled state.
      window.HackuleanSystemCore.resume?.();
    }, 4200);
  }
  function buildEscape() {
    build(false);
    root.classList.add("psh-done");
    root.querySelector(".psh-rig").style.display = "none";
    const idle = document.querySelector(".pdr-spider"); if (idle) idle.style.display = "none";
    const saved = read() || {};
    if (saved.dove) {
      root.classList.add("psh-diving");
      // The dive already played: rebuild the settled core immediately.
      window.HackuleanSystemCore.resume();
    }
    root.querySelector(".psh-status").textContent = "The spider dove into the portal, and it closed behind it…";
    root.querySelector(".psh-hack-label").textContent = "SPIDER GONE — PORTAL CLOSED";
    root.querySelector(".psh-score").textContent = `Blocked ${saved.hacksBlocked | 0}/5 · Spider hacks completed: ${saved.hacksDone | 0}`;
    S.escaped = true;
  }
  window.addEventListener("pagehide", () => { clearTimers(); }, { once: true });
  window.HackuleanSpiderHunt = Object.freeze({ maybeBegin });
})();
