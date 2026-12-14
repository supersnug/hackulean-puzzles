import "../../spider-finale.js?v=independent-2";
import { playSpiderCommands, spiderCommandCount } from "./terminal-spider.js?v=9";
import { offlinePage, playRemoteEscalation, remotePhases } from "./remote-escalation.js?v=6";

const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
const saveKey = "hackulean_puzzle01_escalation";
const spiderArt = "../../runner-spider.svg?v=2";

function readState() {
  try {
    const saved = JSON.parse(localStorage.getItem(saveKey));
    if (saved?.merged === true) {
      const played = Number.isInteger(saved.spiderCommandCount)
        ? Math.min(spiderCommandCount, Math.max(0, saved.spiderCommandCount))
        : saved.spiderCommandsDone === true ? 3 : 0;
      return {
        merged: true, hinted: saved.hinted === true, unlocked: saved.unlocked === true,
        spiderCommandCount: played, spiderUploaded: saved.spiderUploaded === true,
        remoteAt: Number.isFinite(saved.remoteAt) ? saved.remoteAt : 0,
        remotePhase: remotePhases.includes(saved.remotePhase) ? saved.remotePhase : "waiting",
        remotePhaseAt: Number.isFinite(saved.remotePhaseAt) ? saved.remotePhaseAt : 0,
        remoteLogCount: Number.isSafeInteger(saved.remoteLogCount) ? Math.max(0, saved.remoteLogCount) : 0,
      };
    }
  } catch (_) {}
  return {
    merged: false, hinted: false, unlocked: false, spiderCommandCount: 0, spiderUploaded: false,
    remoteAt: 0, remotePhase: "waiting", remotePhaseAt: 0, remoteLogCount: 0,
  };
}

function saveState(state) {
  const saved = readState();
  const remote = remotePhases.indexOf(saved.remotePhase) > remotePhases.indexOf(state.remotePhase) ? saved : state;
  try {
    localStorage.setItem(saveKey, JSON.stringify({
      merged: state.merged,
      hinted: state.hinted || saved.hinted,
      unlocked: state.unlocked || saved.unlocked,
      spiderCommandCount: Math.max(state.spiderCommandCount, saved.spiderCommandCount),
      spiderUploaded: state.spiderUploaded || saved.spiderUploaded,
      remoteAt: saved.remoteAt || state.remoteAt,
      remotePhase: remote.remotePhase,
      remotePhaseAt: remote.remotePhaseAt,
      remoteLogCount: Math.max(state.remoteLogCount, saved.remoteLogCount),
    }));
  } catch (_) {}
}

function createWindow(title, src, prepare) {
  const frame = document.createElement("iframe");
  frame.className = "escalation-interface";
  frame.title = title;
  frame.src = src;
  frame.setAttribute("sandbox", "allow-same-origin");
  frame.inert = true;
  frame.hidden = true;
  if (prepare) frame.addEventListener("load", () => prepare(frame.contentDocument), { once: true });
  document.body.append(frame);
  return frame;
}

function showCodeHint(log) {
  if (log.querySelector(".fused-code-hint")) return;
  const hint = document.createElement("p");
  hint.className = "fused-code-hint";
  hint.textContent = "Think about the filename...";
  log.querySelector(".fused-log-history").append(hint);
}

function openTerminal(gate, prompt) {
  const bounds = gate.getBoundingClientRect();
  const slot = gate.parentElement;
  slot.style.minHeight = `${bounds.height}px`;
  gate.inert = true;
  prompt.hidden = false;
  return bounds;
}

function createSpider() {
  const spider = document.createElement("span");
  spider.className = "hk-spider-sprite hk-spider-glowing";
  spider.setAttribute("aria-hidden", "true");
  spider.innerHTML = window.HackuleanSpiderFinale.spiderMarkup;
  return spider;
}

async function runTerminalSpider(prompt, spider, state, reducedMotion, onApproach) {
  await playSpiderCommands(prompt, spider, {
    reducedMotion,
    played: state.spiderCommandCount,
    uploaded: state.spiderUploaded,
    onApproach,
    onCommandsDone() {
      state.spiderCommandCount = spiderCommandCount;
      saveState(state);
    },
    onUploaded() {
      state.spiderUploaded = true;
      saveState(state);
    },
  });
  if (!state.remoteAt) {
    state.remoteAt = Date.now();
    saveState(state);
  }
  void playRemoteEscalation(prompt, state, saveState, reducedMotion);
}

async function playTerminalBreakout(gate, bounds, prompt, state, reducedMotion) {
  const slot = gate.parentElement;
  slot.classList.add("fused-terminal-hole");
  const depth = document.createElement("div");
  depth.className = "fused-hole-depth";
  const spider = createSpider();
  depth.append(spider);
  slot.prepend(depth);
  const fallDistance = Math.max(0, innerHeight - bounds.top) + bounds.height + 40;
  const falling = gate.animate(reducedMotion ? [{ opacity: 1 }, { opacity: 0 }] : [
    { transform: "none" },
    { transform: `translate(20px, ${fallDistance}px) rotate(19deg)` },
  ], { duration: reducedMotion ? 150 : 850, easing: "cubic-bezier(.45, 0, .92, .55)", fill: "forwards" })
    .finished.then(() => gate.remove());

  await wait(1000);
  await runTerminalSpider(prompt, spider, state, reducedMotion, () => {
    depth.remove();
    slot.classList.add("fused-hole-closing");
    slot.addEventListener("animationend", () => {
      slot.classList.remove("fused-terminal-hole", "fused-hole-closing");
    }, { once: true });
  });
  await falling;
}

function bindTerminalGate(gate, log, prompt, state, reducedMotion) {
  const input = gate.querySelector("#gate-input");
  gate.addEventListener("submit", async event => {
    event.preventDefault();
    if (gate.inert) return;
    const code = input.value.trim().toLowerCase().replace(/^term-?/, "");
    if (code === "123456789") {
      showCodeHint(log);
      state.hinted = true;
      saveState(state);
      return;
    }
    if (code !== "bcdefghij" && code !== "ypqrstuvwx") return;

    const bounds = openTerminal(gate, prompt);
    state.unlocked = true;
    saveState(state);
    await playTerminalBreakout(gate, bounds, prompt, state, reducedMotion);
  });
}

function fuseContent(card, error, dashboard, terminal, state, reducedMotion) {
  const screen = document.createElement("main");
  screen.className = "escalation-fused-screen";
  screen.inert = true;
  screen.innerHTML = `
    <h1>HACK PRETEND // ESCALATION GATEWAY</h1>
    <div class="fused-status"></div>
    <div class="fused-controls"></div>
    <h2>SYSTEM INCIDENT LOG</h2>
    <div class="fused-incident-log"><div class="fused-log-history" role="log" aria-label="Incident messages"></div></div>
    <h2>MANAGEMENT CONTROLS</h2>
    <ul class="fused-management"></ul>
  `;
  function copy(target, source, selector) {
    for (const node of source?.querySelectorAll(selector) ?? []) {
      target.append(document.importNode(node, true));
    }
  }

  const status = screen.querySelector(".fused-status");
  copy(status, card, "h1 + p");
  copy(status, dashboard, "#admin-status");

  const controls = screen.querySelector(".fused-controls");
  copy(controls, card, "#escalate-form");
  const escalationForm = controls.querySelector("#escalate-form");
  escalationForm.inert = true;
  escalationForm.addEventListener("submit", event => event.preventDefault());
  const slot = document.createElement("div");
  slot.className = "fused-terminal-slot";
  controls.append(slot);
  copy(slot, terminal, "#gate-form");
  copy(controls, dashboard, "#privilege-toggle");
  const privileges = controls.querySelector("#privilege-toggle");
  if (privileges) privileges.inert = true;

  const log = screen.querySelector(".fused-incident-log");
  const history = log.querySelector(".fused-log-history");
  copy(history, terminal, "#terminal-shell .head");
  copy(history, terminal, "#gate h1 + p");
  const errorTitle = document.createElement("strong");
  errorTitle.textContent = error?.getElementById("error-title")?.textContent ?? "";
  history.append(errorTitle);
  copy(history, error, "#error-line-1, #error-line-2, #error-code");

  const prompt = document.createElement("div");
  prompt.className = "fused-terminal-prompt";
  prompt.inert = true;
  prompt.hidden = true;
  copy(prompt, terminal, "#terminal .prompt");
  log.append(prompt);

  const gate = slot.querySelector("#gate-form");
  if (gate) {
    const label = document.createElement("label");
    label.htmlFor = "gate-input";
    label.textContent = "TERMINAL ACCESS CODE";
    gate.prepend(label);
    bindTerminalGate(gate, log, prompt, state, reducedMotion);
  }

  const management = screen.querySelector(".fused-management");
  for (const option of dashboard?.querySelectorAll(".admin-option") ?? []) {
    const row = document.createElement("li");
    copy(row, option, ":scope > h3, :scope > p, :scope > button");
    management.append(row);
  }
  return screen;
}

function convergePanels(panels, reducedMotion) {
  return Promise.all(panels.map(panel => {
    const bounds = panel.getBoundingClientRect();
    const dx = innerWidth / 2 - bounds.left - bounds.width / 2;
    const dy = innerHeight / 2 - bounds.top - bounds.height / 2;
    return panel.animate(reducedMotion ? [{ opacity: 1 }, { opacity: 0 }] : [
      { transform: "none", opacity: 1 },
      { transform: `translate(${dx}px, ${dy}px) scale(.18)`, opacity: .9, offset: .88 },
      { transform: `translate(${dx}px, ${dy}px) scale(.12)`, opacity: 0 },
    ], { duration: reducedMotion ? 150 : 730, easing: "ease-in", fill: "forwards" }).finished;
  }));
}

async function showFusedScreen(panels, state, reducedMotion) {
  const [card, error, dashboard, terminal] = panels;
  const restoring = state.merged;
  const screen = fuseContent(card, error.contentDocument, dashboard.contentDocument, terminal.contentDocument, state, reducedMotion);
  if (!restoring) await convergePanels(panels, reducedMotion);
  panels.forEach(panel => panel.remove());
  document.body.classList.remove("escalation-interfaces");
  document.body.classList.add("escalation-fused", "hackpretend-theme");
  document.body.append(screen);
  if (restoring) {
    if (state.hinted) showCodeHint(screen.querySelector(".fused-incident-log"));
    const gate = screen.querySelector("#gate-form");
    if (gate && state.unlocked) {
      const prompt = screen.querySelector(".fused-terminal-prompt");
      openTerminal(gate, prompt);
      gate.remove();
      void runTerminalSpider(prompt, createSpider(), state, reducedMotion);
    }
  } else {
    state.merged = true;
    saveState(state);
    window.scrollTo(0, 0);
    await screen.animate(reducedMotion ? [{ opacity: 0 }, { opacity: 1 }] : [
      { clipPath: "inset(49% 0)", opacity: .1 },
      { clipPath: "inset(0)", opacity: 1 },
    ], { duration: reducedMotion ? 150 : 420, easing: "ease-out" }).finished;
  }
  screen.inert = false;
}

export async function playBreakout(card) {
  const state = readState();
  if (state.remotePhase === "offline") {
    location.replace(offlinePage);
    return;
  }
  if (state.merged) card.hidden = true;
  const hint = card.querySelector(".hint");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const error = createWindow("Server Resources Unavailable", hint.href, page => {
    const code = page?.getElementById("error-code");
    if (code) code.textContent = "Error code: gzPav6za";
    page?.getElementById("error-link")?.remove();
  });
  error.classList.add("escalation-error-window");
  const dashboard = createWindow("Hack Pretend Dashboard", "../", page => {
    page?.getElementById("main-panel")?.classList.remove("boot-screen-hidden");
    page?.getElementById("admin-panel")?.classList.remove("hidden");
    page?.getElementById("system-log")?.classList.remove("hidden");
  });
  dashboard.classList.add("escalation-dashboard-window");
  const terminal = createWindow("Terminal Access", "../terminal/");
  terminal.classList.add("escalation-terminal-window");
  const panels = [card, error, dashboard, terminal];
  const framesReady = Promise.all(panels.slice(1).map(frame =>
    new Promise(resolve => frame.addEventListener("load", resolve, { once: true })),
  ));
  if (state.merged) {
    await framesReady;
    return showFusedScreen(panels, state, reducedMotion);
  }

  const spider = document.createElement("img");
  spider.className = "escalation-spider";
  spider.src = spiderArt;
  spider.alt = "";
  document.body.append(spider);

  await wait(reducedMotion ? 180 : 550);
  const bounds = hint.getBoundingClientRect();
  const x = bounds.left + bounds.width / 2;
  const y = bounds.top + bounds.height / 2;
  const crawl = (left, top, rotation = 0) => `translate(${left}px, ${top}px) rotate(${rotation}deg)`;

  if (!reducedMotion) {
    card.classList.add("escalation-glitch");
    await spider.animate([
      { transform: crawl(-70, y + 20) },
      { transform: crawl(Math.max(0, x - 120), y - 95, -24), offset: .58 },
      { transform: crawl(x - 32, y - 32, 8) },
    ], { duration: 1050, easing: "ease-in-out", fill: "forwards" }).finished;
  }
  card.classList.remove("escalation-glitch");
  hint.style.visibility = "hidden";

  const blast = document.createElement("div");
  blast.className = "escalation-hint-blast";
  blast.style.left = `${x}px`;
  blast.style.top = `${y}px`;
  blast.setAttribute("aria-hidden", "true");
  document.body.append(blast);
  if (!reducedMotion) {
    blast.animate([
      { opacity: .9, transform: "scale(.15)" },
      { opacity: 0, transform: "scale(3.8)" },
    ], { duration: 440, fill: "forwards" });
    for (let i = 0; i < 12; i++) {
      const shard = document.createElement("i");
      const angle = i * Math.PI / 6;
      const distance = 52 + i % 4 * 21;
      blast.append(shard);
      shard.animate([
        { transform: "translate(0, 0) rotate(0deg)", opacity: 1 },
        { transform: crawl(Math.cos(angle) * distance, Math.sin(angle) * distance + 54, i * 41), opacity: 0 },
      ], { duration: 560, easing: "ease-out", fill: "forwards" });
    }
    spider.animate([
      { transform: crawl(x - 32, y - 32, 8) },
      { transform: crawl(x + 60, innerHeight + 40, 160) },
    ], { duration: 590, easing: "ease-in", fill: "forwards" });
  }

  error.hidden = false;
  const target = error.getBoundingClientRect();
  const dx = x - target.left - target.width / 2;
  const dy = y - target.top - target.height / 2;
  await error.animate([
    { transform: `translate(${dx}px, ${dy}px) scale(.06)`, opacity: 0 },
    { transform: "none", opacity: 1 },
  ], { duration: reducedMotion ? 140 : 760, easing: "cubic-bezier(.16, 1, .3, 1)" }).finished;
  blast.remove();
  spider.remove();

  document.body.classList.add("escalation-sync");
  await wait(reducedMotion ? 180 : 620);
  document.body.classList.remove("escalation-sync");
  const source = error.getBoundingClientRect();
  document.body.classList.add("escalation-interfaces");
  const reveals = [dashboard, terminal].map((panel, index) => {
    panel.hidden = false;
    const target = panel.getBoundingClientRect();
    const dx = source.left + source.width / 2 - target.left - target.width / 2;
    const dy = source.top + source.height / 2 - target.top - target.height / 2;
    const frames = reducedMotion ? [{ opacity: 0 }, { opacity: 1 }] : [
      { translate: `${dx}px ${dy}px`, clipPath: "inset(48% 0)", opacity: 0 },
      { translate: `${dx * .4}px ${dy * .4}px`, clipPath: "inset(23% 0 36%)", opacity: 1, offset: .45 },
      { translate: "0 0", clipPath: "inset(0)", opacity: 1 },
    ];
    return panel.animate(frames, {
      duration: reducedMotion ? 140 : 620,
      delay: reducedMotion ? 0 : index * 90,
      easing: "steps(7, end)",
      fill: "backwards",
    }).finished;
  });
  document.body.classList.add("escalation-sync");
  if (!reducedMotion) {
    const start = document.timeline.currentTime;
    for (const panel of panels) {
      const glitch = panel.getAnimations().find(animation => animation.animationName === "escalation-glitch");
      if (glitch) glitch.startTime = start;
    }
  }
  await Promise.all(reveals);
  await wait(reducedMotion ? 0 : 950);
  document.body.classList.remove("escalation-sync");
  await framesReady;
  await showFusedScreen(panels, state, reducedMotion);
}
