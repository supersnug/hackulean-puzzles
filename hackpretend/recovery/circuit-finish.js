const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
const hub = "/";

export async function showRestartComplete(finished) {
  const recovery = window.HackuleanRecoveryState;
  recovery.finishPuzzleOne();
  document.querySelector("main").inert = true;
  document.documentElement.classList.add("circuit-zoom-active");
  const restored = document.createElement("section");
  restored.className = "circuit-restored";
  restored.innerHTML = `<div class="panel"><p>RECOVERY CONSOLE // RESTART COMPLETE</p>
    <h1>Server online</h1><p class="ok">Restart circuit repaired. Corruption cleared.</p>
    <p>Final relay located: Puzzle 9.</p></div>`;
  document.body.append(restored);
  const frame = document.createElement("iframe");
  frame.title = "Puzzle Root";
  frame.className = "circuit-root-preview";
  frame.inert = true;
  const loaded = new Promise(resolve => frame.addEventListener("load", resolve, { once: true }));
  frame.src = hub;
  document.body.insertBefore(frame, restored);
  await Promise.all([Promise.race([loaded, wait(3500)]), wait(1800)]);
  if (frame.contentDocument?.querySelector(".shell") && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const options = { duration: 2100, easing: "cubic-bezier(.52, .06, .29, 1)", fill: "forwards" };
    await Promise.all([
      frame.animate([{ transform: "scale(1.65)" }, { transform: "scale(1)" }], options).finished,
      restored.animate([
        { transform: "none" },
        { transform: "scale(.005)" },
      ], options).finished,
    ]);
  }
  finished();
  location.replace(hub);
}
