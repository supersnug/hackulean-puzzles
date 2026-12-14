const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

const commands = [
  ["wake spider", "[RELAY] Spider signature detected inside the command prompt.", "SPIDER DETECTED"],
  ["spread glitch", "[SYSTEM] Spider interference is spreading through the interface.", "INTERFACE GLITCHING"],
  ["keep corrupt", "[SYSTEM] Corruption retained.", "CORRUPTION ACTIVE"],
  ["bend labels", "[GATEWAY] Interface labels no longer match the original panel.", "LABELS CORRUPTED"],
  ["split signal", "[RELAY] Every scanline is carrying a second spider signal.", "RELAY INTERFERENCE"],
  ["stain console", "[SYSTEM] Spider has overwritten the gateway's display buffers.", "DISPLAY CORRUPTED"],
  ["weave nest", "[SYSTEM] Spider activity persists.", "CORRUPTION ACTIVE // SPIDER PRESENT"],
];

export const spiderCommandCount = commands.length;

function logCommand(prompt, index) {
  const [command, reply, status] = commands[index];
  const log = prompt.parentElement;
  const screen = log.closest("main");
  const entry = document.createElement("p");
  entry.className = "fused-spider-command";
  entry.textContent = `guest@relay:~$ ${command}`;
  const response = document.createElement("p");
  response.className = "fused-spider-response";
  response.textContent = reply;
  const history = log.querySelector(".fused-log-history");
  history.append(entry, response);
  history.scrollTop = history.scrollHeight;
  const adminStatus = screen.querySelector(".admin-status");
  if (adminStatus) adminStatus.textContent = `SYSTEM STATUS: ${status}`;
  screen.classList.toggle("fused-corrupted", index > 0);
  if (index === 3) {
    screen.dataset.corruption = "infected";
    screen.querySelector("h1").textContent = "HACK PRETEND // ESCALATI0N GATEWAY";
    const relay = log.querySelector(".head span:last-child");
    if (relay) relay.textContent = "status: spider interference";
  } else if (index === 5) {
    screen.dataset.corruption = "severe";
    screen.querySelector(".fused-status > p").textContent = "Secondary authorization corrupted. Spider interference detected.";
  }
}

function promptParts(prompt) {
  const line = prompt.querySelector(".prompt");
  line.querySelector("input")?.remove();
  const input = document.createElement("span");
  input.className = "fused-scripted-input";
  line.append(input);
  return createTypingLine(input);
}

export function createTypingLine(input) {
  const text = document.createTextNode("");
  const cursor = document.createElement("span");
  cursor.className = "fused-fake-cursor";
  cursor.setAttribute("aria-hidden", "true");
  input.replaceChildren(text, cursor);
  return { text, cursor };
}

export function besideCursor(cursor, size) {
  const caret = cursor.getBoundingClientRect();
  return { x: caret.right + 8, y: caret.top + (caret.height - size) / 2 };
}

function spiderPosition(prompt, cursor) {
  const box = prompt.getBoundingClientRect();
  const position = besideCursor(cursor, 64);
  return `translate(${position.x - box.left}px, ${position.y - box.top}px)`;
}

async function roam(prompt, spider, reducedMotion) {
  const duration = 5000;
  if (reducedMotion) {
    await wait(duration);
    return;
  }
  const log = prompt.parentElement;
  const end = performance.now() + duration;
  spider.classList.remove("fused-spider-tracking");
  while (performance.now() < end) {
    const left = 4 + Math.random() * Math.max(0, prompt.clientWidth - 68);
    const height = Math.max(0, log.getBoundingClientRect().height - 64);
    const top = -18 - Math.random() * height;
    const target = `translate(${left}px, ${top}px)`;
    const motion = spider.animate([
      { transform: spider.style.transform },
      { transform: target },
    ], {
      duration: Math.min(650 + Math.random() * 500, Math.max(0, end - performance.now())),
      easing: "ease-in-out", fill: "forwards",
    });
    await motion.finished;
    spider.style.transform = target;
    motion.cancel();
  }
}

async function moveBehindEscalation(prompt, spider, target, reducedMotion) {
  target.classList.add("fused-upload-target");
  target.scrollIntoView({ block: "center", behavior: reducedMotion ? "instant" : "smooth" });
  if (!reducedMotion) {
    const box = prompt.getBoundingClientRect();
    const bounds = target.getBoundingClientRect();
    const x = bounds.left + bounds.width / 2 - box.left - 32;
    const y = bounds.top + bounds.height / 2 - box.top - 32;
    await spider.animate([
      { transform: spider.style.transform },
      { transform: `translate(${x}px, ${y}px) scale(.3)` },
    ], { duration: 900, easing: "ease-in-out", fill: "forwards" }).finished;
  }
  spider.remove();
  target.classList.remove("fused-upload-target");
}

async function showUpload(reducedMotion) {
  const toast = document.createElement("aside");
  toast.className = "fused-upload transfer-notice";
  toast.innerHTML = '<strong>↑ Escalation server</strong><span role="status">Uploading… 0%</span><div role="progressbar" aria-label="Spider upload" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i></i></div>';
  const status = toast.querySelector("span");
  const track = toast.querySelector('[role="progressbar"]');
  const bar = track.querySelector("i");
  function setProgress(value) {
    track.setAttribute("aria-valuenow", value);
    bar.style.width = `${value}%`;
    status.textContent = `Uploading… ${value}%`;
  }
  document.body.append(toast);
  if (!reducedMotion) {
    const start = performance.now();
    await new Promise(resolve => {
      function tick(now) {
        const value = Math.min(100, Math.floor((now - start) / 21));
        setProgress(value);
        if (value < 100) requestAnimationFrame(tick);
        else resolve();
      }
      requestAnimationFrame(tick);
    });
  }
  setProgress(100);
  toast.classList.add("transfer-complete");
  status.textContent = "Spider has been uploaded to the escalation server.";
  window.setTimeout(() => toast.remove(), 5000);
}

async function uploadSpider(prompt, spider, reducedMotion, onUploaded) {
  await roam(prompt, spider, reducedMotion);
  const target = prompt.closest("main").querySelector("#privilege-toggle");
  await moveBehindEscalation(prompt, spider, target, reducedMotion);
  await showUpload(reducedMotion);
  onUploaded?.();
  await target.animate(reducedMotion ? [{ opacity: 1 }, { opacity: 0 }] : [
    { opacity: 1, transform: "none" },
    { opacity: .8, transform: "translateX(-4px) skewX(-8deg)", boxShadow: "-4px 0 #51d1ff, 4px 0 #ff5252", offset: .25 },
    { opacity: .4, transform: "translateX(5px) skewX(5deg)", clipPath: "inset(18% 0 22%)", offset: .65 },
    { opacity: 0, transform: "scaleY(.08)", clipPath: "inset(48% 0)" },
  ], { duration: reducedMotion ? 150 : 620, easing: reducedMotion ? "ease-out" : "steps(6, end)", fill: "forwards" }).finished;
  target.remove();
}

export async function playSpiderCommands(prompt, spider, { reducedMotion, played = 0, uploaded, onApproach, onCommandsDone, onUploaded } = {}) {
  const { text, cursor } = promptParts(prompt);
  const origin = spider.isConnected ? spider.getBoundingClientRect() : null;
  const box = prompt.getBoundingClientRect();
  for (let index = 0; index < played; index++) logCommand(prompt, index);
  if (uploaded) {
    cursor.remove();
    prompt.closest("main").querySelector("#privilege-toggle")?.remove();
    return;
  }
  spider.classList.add("fused-prompt-spider");
  prompt.append(spider);
  const target = spiderPosition(prompt, cursor);
  if (played === commands.length) {
    spider.style.transform = target;
    cursor.remove();
    return uploadSpider(prompt, spider, reducedMotion, onUploaded);
  }

  if (origin && !reducedMotion) {
    const approach = spider.animate([
      { transform: `translate(${origin.left - box.left}px, ${origin.top - box.top}px)` },
      { transform: target },
    ], { duration: 530, easing: "ease-in-out", fill: "forwards" });
    await wait(300);
    cursor.classList.add("fused-cursor-visible");
    onApproach?.();
    await approach.finished;
    approach.cancel();
  } else {
    cursor.classList.add("fused-cursor-visible");
    onApproach?.();
  }
  spider.style.transform = target;
  spider.classList.add("fused-spider-tracking");
  prompt.scrollIntoView({ block: "nearest", behavior: reducedMotion ? "instant" : "smooth" });
  for (let index = played; index < commands.length; index++) {
    const [command] = commands[index];
    for (const character of command) {
      text.data += character;
      spider.style.transform = spiderPosition(prompt, cursor);
      await wait(reducedMotion ? 15 : 72);
    }
    await wait(reducedMotion ? 85 : 290);
    text.data = "";
    spider.style.transform = spiderPosition(prompt, cursor);
    logCommand(prompt, index);
    if (index === commands.length - 1) cursor.remove();
    prompt.scrollIntoView({ block: "nearest", behavior: reducedMotion ? "instant" : "smooth" });
    if (index < commands.length - 1) await wait(reducedMotion ? 105 : 540);
  }
  onCommandsDone?.();
  await uploadSpider(prompt, spider, reducedMotion, onUploaded);
}
