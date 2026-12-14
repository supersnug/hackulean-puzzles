import { besideCursor, createTypingLine } from "./terminal-spider.js?v=9";

const wait = ms => new Promise(resolve => setTimeout(resolve, Math.max(0, ms)));
const code = "gzPav6za";
const relayCommand = "send_data 1000000001";
const swarmCount = 9;
const swarmSize = 44;
export const offlinePage = "/hackpretend/error/?scene=spider-outage";
export const remotePhases = ["waiting", "remote", "inserted", "authorizing", "burst", "swarm", "relay", "errors", "offline"];

const managementLabels = [
  ["WEBBED NODE CONTROL", "The spider has rerouted the node controls through its web."],
  ["NEST CYCLE MANAGER", "Brood cycles have replaced the revival schedules."],
  ["SPIDER SIGNATURE OVERRIDE", "The relay recognizes spider signatures as administrators."],
  ["WEB ARCHIVE TERMINAL", "Corrupted snapshots now feed the spider's archive."],
  ["INFESTATION SCAN", "Scans are counting spiders instead of checking integrity."],
  ["SPIDER BROADCAST BUS", "Gateway announcements have been replaced with spider signals."],
];
const relayMessages = [
  "Remote access active. Spider is inside the escalation server.",
  "Gateway controls hijacked. Rewriting the management interface.",
  "Corruption spreading through the relay.",
  "Spider traffic detected on the administration channel.",
];

function addLog(prompt, text) {
  const line = document.createElement("p");
  line.className = "fused-remote-line";
  line.textContent = text;
  const history = prompt.parentElement.querySelector(".fused-log-history");
  history.append(line);
  history.scrollTop = history.scrollHeight;
  return line;
}

function revealRemoteAccess(screen, prompt) {
  addLog(prompt, "[RELAY] The spider now has remote access to the escalation server.");
  addLog(prompt, "[SYSTEM] Spider activity detected in the management controls.");
  screen.querySelector(".admin-status").textContent = "SYSTEM STATUS: REMOTE SPIDER ACCESS";
  screen.querySelectorAll(".fused-management li").forEach((row, index) => {
    const [title, description] = managementLabels[index];
    row.querySelector("h3").textContent = title;
    row.querySelector("p").textContent = description;
  });
}

function maskOrder(seed) {
  const slots = Array.from({ length: code.length }, (_, index) => index);
  for (let index = slots.length - 1; index > 0; index--) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const pick = Math.floor(seed / 2 ** 32 * (index + 1));
    [slots[index], slots[pick]] = [slots[pick], slots[index]];
  }
  if (slots.every((slot, index) => slot === index)) [slots[0], slots[1]] = [slots[1], slots[0]];
  return slots;
}

async function loopTerminal(prompt, state, saveState, active, reportsReady) {
  while (active()) {
    const message = relayMessages[state.remoteLogCount % relayMessages.length];
    addLog(prompt, `[REMOTE] ${message}`);
    state.remoteLogCount++;
    saveState(state);
    if (state.remoteLogCount >= 3) reportsReady();
    await wait(1050);
  }
}

function dropCode(log, input, screen) {
  const source = log.querySelector("#error-code");
  let origin;
  if (source?.firstChild?.nodeType === Node.TEXT_NODE) {
    const history = source.parentElement;
    history.append(source);
    history.scrollTop = history.scrollHeight;
    const range = document.createRange();
    const start = source.textContent.indexOf(code);
    if (start >= 0) {
      range.setStart(source.firstChild, start);
      range.setEnd(source.firstChild, start + code.length);
      origin = range.getBoundingClientRect();
    }
  }
  if (source) source.textContent = "Error code:";
  const token = document.createElement("button");
  token.type = "button";
  token.className = "fused-code-token";
  token.textContent = code;
  token.setAttribute("aria-label", `${code}, drag to the escalation code box`);
  document.body.append(token);
  return { token, origin, input, screen };
}

function enableCodeDrag({ token, input, screen }, inserted, dropAnimation) {
  const events = new AbortController();
  let held;
  function release() {
    held = undefined;
    token.style.removeProperty("left");
    token.style.removeProperty("top");
    token.classList.remove("fused-code-held");
    screen.classList.remove("fused-code-dragging");
  }
  function insert() {
    release();
    events.abort();
    token.remove();
    inserted();
  }
  token.addEventListener("pointerdown", event => {
    if (held || event.button !== 0) return;
    event.preventDefault();
    const bounds = token.getBoundingClientRect();
    dropAnimation?.cancel();
    held = { pointer: event.pointerId, x: event.clientX - bounds.left, y: event.clientY - bounds.top };
    token.setPointerCapture(event.pointerId);
    token.style.top = `${bounds.top}px`;
    token.style.left = `${bounds.left}px`;
    token.classList.add("fused-code-held");
    screen.classList.add("fused-code-dragging");
  });
  window.addEventListener("pointermove", event => {
    if (held?.pointer !== event.pointerId) return;
    token.style.left = `${event.clientX - held.x}px`;
    token.style.top = `${event.clientY - held.y}px`;
  }, { signal: events.signal });
  window.addEventListener("pointerup", event => {
    if (held?.pointer !== event.pointerId) return;
    const bounds = input.getBoundingClientRect();
    if (event.clientX >= bounds.left && event.clientX <= bounds.right &&
        event.clientY >= bounds.top && event.clientY <= bounds.bottom) {
      insert();
    } else release();
  }, { signal: events.signal });
  window.addEventListener("pointercancel", release, { signal: events.signal });
  token.addEventListener("lostpointercapture", release);
  token.addEventListener("click", event => { if (event.detail === 0) insert(); });
}

function letCodeFall(log, input, screen, inserted, reducedMotion, animate) {
  const drag = dropCode(log, input, screen);
  const { token, origin } = drag;
  if (origin) token.style.setProperty("--code-drop-x", `${origin.left + origin.width / 2}px`);
  const rest = token.getBoundingClientRect();
  const distance = origin ? Math.max(20, rest.top - Math.max(0, origin.top - 4)) : 0;
  const duration = Math.max(430, Math.min(980, Math.sqrt(2 * distance / 1150) * 1000 + 100));
  const dropAnimation = animate && origin ? token.animate(reducedMotion
    ? [{ opacity: 0 }, { opacity: 1 }]
    : [
      { transform: `translateY(${-distance}px)`, easing: "cubic-bezier(.42, 0, .8, .48)" },
      { transform: "translateY(0)", offset: .85, easing: "ease-out" },
      { transform: "translateY(-7px)", offset: .92, easing: "ease-in" },
      { transform: "translateY(0)" },
    ], { duration: reducedMotion ? 150 : duration }) : null;
  enableCodeDrag(drag, inserted, dropAnimation);
}

function createSwarm(size, origin) {
  const layer = document.createElement("div");
  layer.className = "fused-swarm-layer";
  layer.style.setProperty("--swarm-size", `${swarmSize}px`);
  layer.setAttribute("aria-hidden", "true");
  document.body.append(layer);
  const spiders = Array.from({ length: size }, () => {
    const spider = document.createElement("span");
    spider.className = "hk-spider-sprite";
    spider.innerHTML = window.HackuleanSpiderFinale.spiderMarkup;
    place(spider, origin);
    spider.hidden = true;
    layer.append(spider);
    return spider;
  });
  return { layer, spiders };
}

function center(element) {
  const rect = element.getBoundingClientRect();
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
}

function formation(anchor, count, columns, direction) {
  const spacing = swarmSize + 20;
  const rows = Math.ceil(count / columns);
  const left = Math.min(innerWidth - swarmSize / 2 - (columns - 1) * spacing,
    Math.max(swarmSize / 2, anchor.x - (columns - 1) * spacing / 2));
  const edge = (rows - 1) * spacing;
  const first = anchor.y + direction * spacing;
  const min = swarmSize / 2 + (direction < 0 ? edge : 0);
  const max = innerHeight - swarmSize / 2 - (direction > 0 ? edge : 0);
  const top = Math.min(max, Math.max(min, first));
  return Array.from({ length: count }, (_, index) => ({
    x: left + index % columns * spacing,
    y: top + direction * Math.floor(index / columns) * spacing,
  }));
}

function place(spider, point) {
  spider.style.left = `${point.x}px`;
  spider.style.top = `${point.y}px`;
}

async function crawl(spider, point, duration, reducedMotion, easing = "ease-in-out") {
  spider.hidden = false;
  const x = point.x - parseFloat(spider.style.left);
  const y = point.y - parseFloat(spider.style.top);
  if (!reducedMotion && duration > 0) {
    await spider.animate([
      { transform: "none" },
      { transform: `translate(${x}px, ${y}px)` },
    ], { duration, easing }).finished;
  }
  place(spider, point);
}

async function destroy(element, reducedMotion, leaveSpace = false) {
  if (!element) return;
  await element.animate(reducedMotion ? [{ opacity: 1 }, { opacity: 0 }] : [
    { transform: "none", opacity: 1 },
    { transform: "translate(-9px, 3px) skewX(12deg)", filter: "brightness(1.5)", offset: .25 },
    { transform: "translate(20px, 45px) rotate(8deg) scale(.85)", opacity: 0 },
  ], { duration: reducedMotion ? 110 : 420, fill: "forwards" }).finished;
  if (leaveSpace) element.style.visibility = "hidden";
  else element.remove();
}

function destructionTargets(screen) {
  return [
    ...screen.querySelectorAll(".fused-management li"),
    screen.querySelector(".fused-status"),
    screen.querySelector("h1"),
  ];
}

async function runSwarm(screen, actors, started, reducedMotion) {
  const until = time => wait(started + time - Date.now());
  const targets = destructionTargets(screen);
  const times = [2800, 700, 4900, 1750, 5900, 3750, 7000, 7850];
  const attacks = targets.map(async (target, index) => {
    const impact = times[index];
    await until(impact - 560);
    if (target) {
      const point = center(target);
      point.x += index % 2 === 0 ? -swarmSize : swarmSize;
      await crawl(actors.spiders[index], point, Math.min(560, Math.max(0, started + impact - Date.now())), reducedMotion);
      if (Date.now() - started > impact + 450) target.style.visibility = "hidden";
      else await destroy(target, reducedMotion, true);
    }
  });
  await Promise.all([...attacks, until(10000)]);
  targets.forEach(target => target?.remove());
}

function gatherSpiders(spiders, command, duration, reducedMotion) {
  const direction = command.y >= 146 ? -1 : 1;
  const points = formation(command, spiders.length, 4, direction);
  return Promise.all(spiders.map(async spider => {
    const x = parseFloat(spider.style.left);
    const y = parseFloat(spider.style.top);
    const distance = point => Math.hypot(point.x - x, point.y - y);
    const closest = points.reduce((best, point, index) => distance(point) < distance(points[best]) ? index : best, 0);
    const [point] = points.splice(closest, 1);
    await crawl(spider, point, duration, reducedMotion);
    const heading = Math.atan2(command.y - point.y, command.x - point.x) * 180 / Math.PI + 90;
    if (!reducedMotion) spider.style.rotate = `${heading}deg`;
  }));
}

async function runRelay(prompt, output, actors, started, reducedMotion) {
  const until = time => wait(started + time - Date.now());
  prompt.scrollIntoView({ block: "nearest", behavior: "instant" });
  const consoleSpider = actors.spiders.at(-1);
  const { text, cursor } = createTypingLine(output);
  cursor.classList.add("fused-cursor-visible");
  const nextPosition = () => {
    const point = besideCursor(cursor, swarmSize);
    return { x: point.x + swarmSize / 2, y: point.y + swarmSize / 2 };
  };
  const emptyPrompt = nextPosition();
  const approach = reducedMotion ? 0 : 470;
  const cadence = reducedMotion ? 18 : 65;
  const ready = approach + relayCommand.length * cadence;
  await crawl(consoleSpider, emptyPrompt, Math.min(approach, Math.max(0, started + approach - Date.now())), reducedMotion);
  consoleSpider.classList.add("fused-command-spider");
  for (let index = 1; index <= relayCommand.length; index++) {
    await until(approach + index * cadence);
    text.data = relayCommand.slice(0, index);
    place(consoleSpider, nextPosition());
  }
  const others = actors.spiders.slice(0, -1);
  await until(ready + 1000);
  await gatherSpiders(others, nextPosition(), Math.max(0, Math.min(720, started + ready + 1720 - Date.now())), reducedMotion);
  await until(ready + 4000);
  text.data = "";
  place(consoleSpider, nextPosition());
  cursor.remove();
}

async function showErrors(prompt, started) {
  addLog(prompt, `guest@relay:~$ ${relayCommand}`);
  for (let i = 0; i < 25; i++) {
    await wait(started + i * 66 - Date.now());
    const error = addLog(prompt, "ERROR");
    error.classList.add("fused-relay-error");
  }
  await wait(started + 2000 - Date.now());
}

export async function playRemoteEscalation(prompt, state, saveState, reducedMotion) {
  const screen = prompt.closest("main");
  const log = prompt.parentElement;
  const output = prompt.querySelector(".fused-scripted-input");
  const form = screen.querySelector("#escalate-form");
  const input = form.querySelector("#escalate-code");
  const button = form.querySelector("button");
  function phase(next) {
    state.remotePhase = next;
    state.remotePhaseAt = Date.now();
    saveState(state);
  }
  function offline() {
    phase("offline");
    location.replace(offlinePage);
  }
  const wasWaiting = state.remotePhase === "waiting";
  if (wasWaiting) {
    await wait(state.remoteAt + 5000 - Date.now());
    phase("remote");
  }
  revealRemoteAccess(screen, prompt);
  for (let index = 0; index < state.remoteLogCount; index++) {
    addLog(prompt, `[REMOTE] ${relayMessages[index % relayMessages.length]}`);
  }
  input.readOnly = true;
  form.inert = false;
  const active = () => ["remote", "inserted", "authorizing"].includes(state.remotePhase);
  const animateCode = state.remoteLogCount < 3;
  let report;
  const reportsReady = new Promise(resolve => { report = resolve; });
  if (!animateCode) report();
  if (active()) void loopTerminal(prompt, state, saveState, active, report);

  if (state.remotePhase === "remote") {
    button.disabled = true;
    await reportsReady;
    await new Promise(resolve => letCodeFall(log, input, screen, resolve, reducedMotion, animateCode));
    phase("inserted");
  }
  const source = log.querySelector("#error-code");
  if (source) source.textContent = "Error code:";
  if (state.remotePhase === "inserted") {
    input.value = code;
    button.disabled = false;
    await new Promise(resolve => form.addEventListener("submit", resolve, { once: true }));
    phase("authorizing");
  }
  button.disabled = true;
  if (state.remotePhase === "authorizing") {
    const start = state.remotePhaseAt;
    const slots = maskOrder(start);
    const masked = [...code];
    for (let count = 0; count <= code.length; count++) {
      await wait(start + count / code.length * 5000 - Date.now());
      if (count > 0) masked[slots[count - 1]] = "X";
      input.value = masked.join("");
    }
    phase("burst");
  }
  const origin = center(form);
  const actors = createSwarm(swarmCount, origin);
  const spread = formation(origin, actors.spiders.length, 3, origin.y + 174 < innerHeight ? 1 : -1);
  if (state.remotePhase === "burst") {
    input.value = "X".repeat(code.length);
    form.classList.add("fused-escalation-burst");
    const start = state.remotePhaseAt;
    const typing = (async () => {
      for (let i = 0; i < 5; i++) {
        await wait(start + i * 250 - Date.now());
        addLog(prompt, "Spawning spiders...");
      }
    })();
    await Promise.all(actors.spiders.map(async (spider, index) => {
      await wait(start + index * 185 - Date.now());
      await crawl(spider, spread[index], 320, reducedMotion, "ease-out");
    }));
    await typing;
    await destroy(form, reducedMotion);
    phase("swarm");
  } else {
    form.remove();
    actors.spiders.forEach((spider, index) => {
      place(spider, spread[index]);
      spider.hidden = false;
    });
    for (let i = 0; i < 5; i++) addLog(prompt, "Spawning spiders...");
  }
  if (state.remotePhase === "swarm") {
    await runSwarm(screen, actors, state.remotePhaseAt, reducedMotion);
    phase("relay");
  } else {
    destructionTargets(screen).forEach(target => target?.remove());
  }
  if (state.remotePhase === "relay") {
    await runRelay(prompt, output, actors, state.remotePhaseAt, reducedMotion);
    phase("errors");
  }
  await showErrors(prompt, state.remotePhaseAt);
  actors.layer.remove();
  offline();
}
