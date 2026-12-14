(() => {
  const recovery = window.HackuleanRecoveryState;
  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
  const random = (min, max) => min + Math.random() * (max - min);
  const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const logLines = [
    "[BOOT] root index unavailable",
    "[BOOT] fastboot interface destroyed",
  ];

  function spider() {
    const node = document.createElement("div");
    node.className = "secret-root-spider";
    node.setAttribute("aria-hidden", "true");
    node.innerHTML = window.HackuleanSpiderFinale.spiderMarkup;
    return node;
  }

  function place(node, point) {
    node.style.left = `${point.x}px`;
    node.style.top = `${point.y}px`;
  }

  function infest(layer) {
    for (let i = 0; i < 12; i++) {
      const crawler = spider();
      const from = { x: i % 2 ? innerWidth + 40 : -40, y: innerHeight * random(.04, .91) };
      const stops = [[random(.18, .81), random(.12, .78)], [random(.15, .85), random(.14, .88)], [random(.1, .9), random(.23, .89)]];
      place(crawler, from);
      layer.append(crawler);
      if (reducedMotion()) {
        const [x, y] = stops[0];
        place(crawler, { x: x * innerWidth, y: y * innerHeight });
      } else {
        crawler.animate([
          { transform: "none" },
          ...stops.map(([x, y]) => ({ transform: `translate(${x * innerWidth - from.x}px, ${y * innerHeight - from.y}px)` })),
        ], { duration: random(5900, 7850), delay: i * 120, fill: "both", easing: "ease-in-out" });
      }
    }
  }

  function paintInfectedHub(still = false) {
    document.body.classList.add("network-corrupted", "secret-root-infected");
    const shell = document.querySelector(".shell");
    const widget = shell.querySelector(".stage-widget");
    const cards = [...shell.querySelectorAll(".puzzle-card")];
    const labels = [
      [document.getElementById("stage-widget-icon"), "-"],
      [document.getElementById("current-stage"), "STAGE -"],
      [document.getElementById("stage-widget-status"), "NETWORK CORRUPTED"],
      [document.getElementById("online-count"), "0 ONLINE"],
      [document.getElementById("locked-count"), `${cards.length} LOCKED`],
      ...cards.map(card => [card.querySelector(".puzzle-state"), "CORRUPTED"]),
    ];
    const previous = labels.map(([label, text]) => {
      const original = label.textContent;
      label.textContent = text;
      return [label, original];
    });
    const unlocked = cards.filter(card => !card.classList.contains("puzzle-card-locked"));
    widget.classList.add("stage-corrupted");
    cards.forEach(card => card.classList.add("puzzle-card-locked"));
    if (!still) {
      shell.inert = true;
      for (const card of cards) {
        card.classList.add("revealed");
        card.removeAttribute("href");
        card.setAttribute("aria-disabled", "true");
        card.tabIndex = -1;
      }
      window.scrollTo({ top: 0, behavior: "instant" });
    }

    if (still) {
      document.body.classList.add("sr-root-flash");
    } else {
      const swarm = document.createElement("div");
      swarm.className = "secret-root-swarm";
      swarm.setAttribute("aria-hidden", "true");
      document.body.append(swarm);
      infest(swarm);
    }
    return () => {
      document.body.classList.remove("network-corrupted", "secret-root-infected", "sr-root-flash");
      widget.classList.remove("stage-corrupted");
      unlocked.forEach(card => card.classList.remove("puzzle-card-locked"));
      previous.forEach(([label, text]) => { label.textContent = text; });
    };
  }

  async function infectedHub() {
    paintInfectedHub();
    await wait(8600);
    document.body.classList.add("secret-root-losing-sync");
    await wait(750);
    recovery.saveSecretRootPhase("fastboot");
    await fastboot();
  }

  async function crawl(node, from, to, ms) {
    place(node, from);
    if (reducedMotion()) await wait(ms);
    else await node.animate([
      { transform: "none" },
      { transform: `translate(${to.x - from.x}px, ${to.y - from.y}px)` },
    ], { duration: ms, easing: "ease-in-out" }).finished;
    place(node, to);
  }

  async function fastboot() {
    document.body.className = "hk-recovery-mode secret-root-fastboot";
    const screen = window.HackuleanCorruptionUI.createFastbootScreen();
    screen.inert = true;
    document.body.replaceChildren(screen);
    window.scrollTo({ top: 0, behavior: "instant" });
    await wait(1400);

    const robot = spider();
    let point = { x: innerWidth + 42, y: innerHeight * .8 };
    place(robot, point);
    document.body.append(robot);
    const data = [...screen.querySelectorAll("dl > *")];
    const targets = [
      [screen.querySelector("h1")],
      [screen.querySelector("section > p")],
      ...data.flatMap((node, index) => index % 2 === 0 ? [[node, data[index + 1]]] : []),
      [screen.querySelector(".hk-recovery-selection"), screen.querySelector(".hk-recovery-note")],
      [screen.querySelector(".hk-fastboot-error-log")],
      [screen.querySelector(".hk-robot")],
    ];
    for (const group of targets) {
      const anchor = group[0];
      let bounds = anchor.getBoundingClientRect();
      if (bounds.top < 0 || bounds.bottom > innerHeight) {
        anchor.scrollIntoView({ block: "nearest", behavior: "instant" });
        bounds = anchor.getBoundingClientRect();
      }
      const next = {
        x: Math.max(32, Math.min(innerWidth - 32, bounds.left + bounds.width / 2)),
        y: Math.max(32, Math.min(innerHeight - 32, bounds.top + bounds.height / 2)),
      };
      await crawl(robot, point, next, group === targets[0] ? 860 : 390);
      point = next;
      group.forEach(node => node.classList.add("secret-fastboot-erasing"));
      robot.classList.add("secret-root-spider-hit");
      await wait(390);
      robot.classList.remove("secret-root-spider-hit");
      group.forEach(node => { node.style.visibility = "hidden"; });
    }
    robot.querySelector("svg").classList.add("secret-fastboot-erasing");
    await wait(420);
    robot.remove();
    recovery.saveSecretRootPhase("log");
    rawLog();
  }

  function rawLog() {
    document.body.className = "secret-root-log";
    const log = document.createElement("pre");
    log.id = "secret-root-log";
    let resuming = false;
    const updateLog = () => {
      if (resuming) return;
      const connected = recovery.isRecoveryNetworkEnabled();
      const lastLine = connected
        ? "[BOOT] recieved recovery payload"
        : "[HALT] fastboot error log ID DDdwF8Pj";
      const transcript = connected ? window.HackuleanRecoveryRun.read()?.transcript : null;
      const text = [...logLines, lastLine, ...(transcript?.length ? ["", ...transcript] : [])].join("\n");
      if (log.textContent !== text) log.textContent = text;
      if (connected) recovery.markRecoveryClientFound();
    };
    recovery.onRecoveryNetworkChange(updateLog);
    window.HackuleanRecoveryRun.onChange(updateLog);
    updateLog();
    document.body.replaceChildren(log);
    const replayNode = window.HackuleanSecretReplay?.nodeLink();
    if (replayNode) document.body.append(replayNode);
    window.HackuleanRecoveryRun.watchUnitExit(closedAt => {
      if (resuming) return;
      resuming = true;
      window.HackuleanIndependentRoot.resume(log, closedAt);
    });
  }

  function show(phase) {
    if (phase === "log") rawLog();
    else if (phase === "fastboot") fastboot();
    else infectedHub();
    window.addEventListener("pageshow", event => { if (event.persisted) location.reload(); });
  }

  window.HackuleanSecretRoot = Object.freeze({ show, flashInfectedHub: () => paintInfectedHub(true) });
})();
