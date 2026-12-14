import { hasCircuitProgress, showCircuitZoom } from "./circuit-zoom.js?v=9";

const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
const boardKey = "hackulean_puzzle01_restart_board";

function puff(button, index, reducedMotion) {
  const bounds = button.getBoundingClientRect();
  if (bounds.top >= innerHeight) return;
  const cloud = document.createElement("span");
  cloud.className = "secret-restart-smoke";
  cloud.setAttribute("aria-hidden", "true");
  const size = 21 + index % 4 * 6;
  cloud.style.width = cloud.style.height = `${size}px`;
  cloud.style.left = `${bounds.left + bounds.width * (.18 + index % 6 * .12)}px`;
  cloud.style.top = `${bounds.top + bounds.height * .38}px`;
  document.body.append(cloud);
  const drift = (index % 2 === 0 ? -1 : 1) * (16 + index % 5 * 11);
  const frames = reducedMotion ? [{ opacity: .65 }, { opacity: 0 }] : [
    { opacity: .85, transform: "scale(.45)" },
    { opacity: .65, transform: `translate(${drift * .45}px, -20px) scale(1.5)`, offset: .38 },
    { opacity: 0, transform: `translate(${drift}px, -60px) scale(2.8)` },
  ];
  void cloud.animate(frames, { duration: reducedMotion ? 240 : 850 + index % 4 * 110, easing: "ease-out" })
    .finished.then(() => cloud.remove());
}

export function enableRestartBreakout() {
  const restart = document.getElementById("restart-btn");
  document.getElementById("reload-btn").inert = true;
  const slot = document.createElement("span");
  slot.className = "secret-restart-slot";
  restart.before(slot);
  const board = document.createElement("button");
  board.type = "button";
  board.className = "secret-restart-board";
  board.setAttribute("aria-label", "Zoom into the restart circuit board");
  board.innerHTML = '<img src="restart-board.svg?v=1" alt="" />';
  board.hidden = true;
  board.addEventListener("click", () => showCircuitZoom(board), { once: true });
  slot.append(board, restart);

  if (hasCircuitProgress()) {
    board.hidden = false;
    restart.inert = true;
    restart.style.visibility = "hidden";
    showCircuitZoom(board, { resume: true });
    return;
  }
  try {
    if (localStorage.getItem(boardKey) === "1") {
      board.hidden = false;
      restart.inert = true;
      restart.style.visibility = "hidden";
      return;
    }
  } catch (_) {}

  restart.addEventListener("click", async () => {
    const bounds = restart.getBoundingClientRect();
    const falling = restart.cloneNode(true);
    falling.removeAttribute("id");
    falling.className = "secret-restart-falling";
    falling.inert = true;
    falling.setAttribute("aria-hidden", "true");
    Object.assign(falling.style, {
      left: `${bounds.left}px`, top: `${bounds.top}px`,
      width: `${bounds.width}px`, height: `${bounds.height}px`,
    });
    document.body.append(falling);
    board.hidden = false;
    restart.inert = true;
    restart.style.visibility = "hidden";
    try { localStorage.setItem(boardKey, "1"); } catch (_) {}

    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const clouds = reducedMotion ? [0, 70, 140] : [0, 45, 100, 155, 205, 255, 310, 360, 415, 470, 530, 595, 660, 730];
    clouds.forEach((delay, index) => {
      window.setTimeout(() => puff(falling, index, reducedMotion), delay);
    });
    if (!reducedMotion) await wait(140);
    await falling.animate(reducedMotion ? [{ opacity: 1 }, { opacity: 0 }] : [
      { transform: "none" },
      { transform: "translate(5px, 11px) rotate(5deg)", offset: .24 },
      { transform: `translate(68px, ${innerHeight - bounds.top + bounds.height + 100}px) rotate(92deg)` },
    ], {
      duration: reducedMotion ? 220 : 900,
      easing: reducedMotion ? "ease-out" : "cubic-bezier(.42, 0, .85, .55)",
      fill: "forwards",
    }).finished;
    falling.remove();
  }, { once: true });
}
