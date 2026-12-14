(() => {
  const recovery = window.HackuleanRecoveryState;
  const repairDuration = 20000;
  const blackoutDuration = 2800;
  const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const random = (min, max) => min + Math.random() * (max - min);
  const restoreMessages = [
    "[CLIENT] Recovery unit disconnected.",
    "[BOOT] Independent operation requested.",
    "[CHECK] Verifying the recovery payload.",
    "[OK] Recovery payload accepted.",
    "[SYNC] Reclaiming local control.",
    "[CHECK] Validating the puzzle index.",
    "[WARN] Journal contains interrupted writes.",
    "[SYNC] Replaying the last valid journal.",
    "[OK] Puzzle completion records recovered.",
    "[OK] Recovery checkpoints recovered.",
    "[CHECK] Testing interface color channels.",
    "[OK] Red channel available.",
    "[OK] Green channel available.",
    "[OK] Blue channel available.",
    "[CHECK] Starting the root stage monitor.",
    "[WARN] Intermittent interference on node 06.",
    "[SYNC] Restoring local navigation.",
    "[OK] Puzzle routes registered.",
    "[OK] Independent operation enabled.",
    "[BOOT] Restarting the puzzle root.",
  ];
  const bootMessages = [
    "[BOOT] HacKulean network loader",
    "[CHECK] Enumerating local nodes",
    "[OK] Root node online",
    "[SYNC] Loading recovery records",
    "[OK] Progress store mounted",
    "[SYNC] Mounting puzzle index",
    "[OK] Puzzle routes 01–03 registered",
    "[OK] First stage descriptors loaded",
    "[SYNC] Checking metapuzzle gates",
    "[OK] Gate manifest accepted",
    "[OK] Puzzle routes 04–06 registered",
    "[WARN] Transient response from node 06",
    "[OK] Local route table retained",
    "[SYNC] Resuming node discovery",
    "[OK] Remaining puzzle routes registered",
    "[SYNC] Restoring presentation profile",
    "[OK] Stage monitor attached",
    "[OK] Color channels locked",
    "[SYNC] Starting root interface",
    "[OK] Puzzle root ready",
  ];

  function jitter(seed, index) {
    // A resumed boot keeps the same pacing on reload.
    const noise = Math.sin((seed % 104729) + index * 113) * 10000;
    return noise - Math.floor(noise);
  }

  function line(text, tag) {
    const node = document.createElement(tag);
    const status = text.match(/^\[(\w+)\]/)?.[1].toLowerCase();
    if (status) node.dataset.status = status;
    else if (text.startsWith("[1AE/")) node.dataset.status = "sector";
    node.textContent = text;
    return node;
  }

  function publish(entries, start, finish, output, append, next) {
    let cursor = 0;
    const show = () => {
      const age = Date.now() - start;
      while (cursor < entries.length && entries[cursor].at <= age) {
        append(output, entries[cursor].text);
        cursor++;
      }
      if (Date.now() >= finish) {
        next();
        return;
      }
      const nextLine = cursor < entries.length ? start + entries[cursor].at : finish;
      window.setTimeout(show, Math.max(0, nextLine - Date.now()));
    };
    show();
  }

  function resume(log, closedAt) {
    const blackoutAt = closedAt + repairDuration;
    const bootAt = blackoutAt + blackoutDuration;
    const bootDuration = 4500 + jitter(closedAt, 22) * 1100;
    const hubAt = bootAt + bootDuration;

    function finish() {
      if (recovery.secretRootPhase() === "log") {
        recovery.finishPuzzleTwo();
        recovery.saveSecretRootPhase("independent-banner");
        if (window.HackuleanKnowledge.isCorrupted()) window.HackuleanKnowledge.save("restored");
      }
      location.reload();
    }

    function boot() {
      if (Date.now() >= hubAt) {
        finish();
        return;
      }
      document.body.className = "sr-booting";
      const screen = document.createElement("main");
      screen.className = "shell sr-loader";
      screen.innerHTML = `<header class="masthead panel">
        <p class="eyebrow">SYSTEM ROOT // STARTUP</p>
        <h1>HacKulean Puzzles</h1>
        <p class="deck">Initializing independent operation</p>
      </header>
      <section class="panel sr-loader-panel" aria-label="Startup log">
        <div class="sr-loader-output" role="log"></div>
      </section>`;
      document.body.replaceChildren(screen);
      window.scrollTo({ top: 0, behavior: "instant" });
      const output = screen.querySelector(".sr-loader-output");
      const entries = bootMessages.map((text, index) => ({
        text, at: (index + .45 + jitter(closedAt, index + 40) * .45) * bootDuration / bootMessages.length,
      }));
      publish(entries, bootAt, hubAt, output, (target, text) => {
        target.append(line(text, "p"));
        target.scrollTo({ top: target.scrollHeight, behavior: reducedMotion() ? "instant" : "smooth" });
      }, finish);
    }

    function blackout() {
      if (Date.now() >= bootAt) {
        boot();
        return;
      }
      document.body.className = "sr-blackout";
      document.body.replaceChildren();
      window.setTimeout(boot, Math.max(0, bootAt - Date.now()));
    }

    if (Date.now() >= blackoutAt) {
      blackout();
      return;
    }

    document.body.classList.add("sr-log-color");
    function append(target, text) { target.append(line(text, "span"), "\n"); }
    const previous = log.textContent.split("\n");
    log.replaceChildren();
    previous.forEach(text => append(log, text));
    window.scrollTo({ top: document.body.scrollHeight, behavior: "instant" });
    const entries = restoreMessages.map((text, index) => ({
      text, at: (index + 1) * 980 + jitter(closedAt, index) * 520 - 290,
    }));
    publish(entries, closedAt, blackoutAt, log, (target, text) => {
      append(target, text);
      window.scrollTo({ top: document.body.scrollHeight, behavior: "instant" });
    }, blackout);
  }

  function glitchNextPuzzleWhenVisible(signal) {
    const repeat = recovery.isPuzzleOneRecovered();
    const next = repeat ? "09-knowledge-test" : recovery.isPuzzleSixRecovered() ? "01-hackpretend" : "06-manage-database";
    const card = document.querySelector(`[data-puzzle-id="${next}"]`);
    if (!card) return;
    const events = new AbortController();
    let pending;
    let recurring;
    let cancelGlitch;
    const visible = () => {
      const bounds = card.getBoundingClientRect();
      const height = Math.min(bounds.bottom, innerHeight) - Math.max(bounds.top, 0);
      return !document.hidden && bounds.height > 0 && card.classList.contains("revealed") &&
        height >= Math.min(bounds.height, innerHeight) * .9;
    };
    function queueGlitch() {
      window.clearTimeout(pending);
      if (!visible()) return;
      pending = window.setTimeout(() => {
        if (!visible()) return;
        observer.disconnect();
        reveal.disconnect();
        events.abort();
        const glitch = () => {
          if (visible()) cancelGlitch = window.HackuleanSpiderFinale.glitchPuzzleCard(card, { red: repeat || next === "06-manage-database" });
        };
        glitch();
        if (repeat) {
          recurring = window.setInterval(glitch, 1400);
        }
      }, 160);
    }
    const observer = new IntersectionObserver(queueGlitch, { threshold: [0, .5, .9, 1] });
    observer.observe(card);
    const reveal = new MutationObserver(queueGlitch);
    reveal.observe(card, { attributes: true, attributeFilter: ["class"] });
    window.addEventListener("scroll", queueGlitch, { passive: true, signal: events.signal });
    window.addEventListener("resize", queueGlitch, { signal: events.signal });
    document.addEventListener("visibilitychange", queueGlitch, { signal: events.signal });
    signal.addEventListener("abort", () => {
      window.clearTimeout(pending);
      window.clearInterval(recurring);
      cancelGlitch?.();
      observer.disconnect();
      reveal.disconnect();
      events.abort();
    }, { once: true });
  }

  function startGlitches() {
    const events = new AbortController();
    if (recovery.isPuzzleOneRecovered() && window.HackuleanHubAttack.mount(() => events.abort())) return;
    window.addEventListener("pagehide", () => events.abort(), { once: true, signal: events.signal });
    glitchNextPuzzleWhenVisible(events.signal);
    let timer;
    let restore;
    function schedule() {
      timer = window.setTimeout(() => {
        if (document.hidden) {
          schedule();
          return;
        }
        restore = window.HackuleanSecretRoot.flashInfectedHub();
        timer = window.setTimeout(() => {
          restore();
          restore = undefined;
          schedule();
        }, random(145, 255));
      }, random(4050, 5950));
    }
    schedule();
    events.signal.addEventListener("abort", () => {
      window.clearTimeout(timer);
      restore?.();
    }, { once: true });
  }

  function enter(showBanner) {
    const puzzle = document.querySelector('[data-puzzle-id="06-manage-database"]');
    if (puzzle && !recovery.isPuzzleSixRecovered()) puzzle.href = "/managedatabase/?secret=1&viewer=6";
    if (!showBanner) {
      startGlitches();
      return;
    }
    const hub = document.querySelector(".shell");
    const banner = document.createElement("section");
    banner.className = "stage-two-reveal sr-independent-banner";
    banner.setAttribute("role", "dialog");
    banner.setAttribute("aria-modal", "true");
    banner.setAttribute("aria-labelledby", "sr-independent-title");
    banner.innerHTML = `<div class="stage-two-gate" aria-hidden="true"><span></span><span></span><span></span></div>
      <p class="stage-two-kicker">NETWORK RECOVERY // COMPLETE</p>
      <h2 id="sr-independent-title">The Spiders<br/><strong>Remain</strong></h2>
      <p class="stage-two-message">The root is back online. Spider signatures are still present.</p>
      <button class="stage-two-continue" type="button">Enter Puzzle Root</button>`;
    hub.inert = true;
    document.body.classList.add("sr-banner-open");
    document.body.append(banner);
    window.scrollTo({ top: 0, behavior: "instant" });
    const button = banner.querySelector("button");
    button.focus({ preventScroll: true });
    function dismiss() {
      recovery.saveSecretRootPhase("independent");
      banner.remove();
      document.body.classList.remove("sr-banner-open");
      hub.inert = false;
      startGlitches();
    }
    button.addEventListener("click", dismiss, { once: true });
    banner.addEventListener("keydown", event => {
      if (event.key === "Escape") dismiss();
    });
  }

  window.HackuleanIndependentRoot = Object.freeze({ resume, enter });
})();
