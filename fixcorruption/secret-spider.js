(() => {
  if (!window.HackuleanRecoveryState?.isPuzzleFiveSecretEligible()) return;
  if (window.HackuleanInfectedDesktop?.hasSave() || document.querySelector(".pid-desktop")) return;
  const timers = new Set();
  const animations = [];
  let scene;
  const later = (fn, ms) => { const id = setTimeout(() => { timers.delete(id); fn(); }, ms); timers.add(id); };
  function hackPanel() {
    const panel = document.getElementById("viewer-intro");
    const original = document.createElement("div"); original.className = "p5-hack-original";
    while (panel.firstChild) original.append(panel.firstChild);
    panel.append(original); original.inert = true;
    const scam = document.createElement("section"); scam.className = "p5-scam-message"; scam.setAttribute("aria-label", "Critical system infection warning");
    scam.innerHTML = '<div class="p5-scam-symbol" aria-hidden="true">!</div><p class="p5-scam-label">SECURITY ALERT // IMMEDIATE ACTION REQUIRED</p><h2>CRITICAL SYSTEM INFECTION</h2><p>Your files are at risk. Activate emergency protection to repair your system.</p><button type="button" disabled>REPAIR NOW</button>';
    scam.setAttribute("aria-hidden", "true"); panel.append(scam);
    panel.classList.add("p5-being-hacked"); panel.dataset.hack = "breach";
    scene.dataset.phase = "hacking";
    later(() => { panel.dataset.hack = "rewrite"; original.querySelector(".eyebrow").textContent = "UNAUTHORIZED WRITE ACCESS"; original.querySelector("#intro-status strong").textContent = "SYST_M INT_GRITY L_ST"; }, 1200);
    later(() => { panel.dataset.hack = "overwrite"; original.querySelector("h1").textContent = "DATAB_SE // INFECTED"; original.querySelector(".message").textContent = "Integrity check failed. Security provider replacing this interface…"; }, 2700);
    later(() => { panel.dataset.hack = "claimed"; }, 4000);
    later(() => {
      panel.dataset.hack = "complete"; panel.classList.remove("p5-being-hacked"); panel.classList.add("p5-scam-complete");
      original.setAttribute("aria-hidden", "true"); scam.removeAttribute("aria-hidden"); scene.dataset.phase = "scam";
      const repair = scam.querySelector("button"); repair.disabled = false;
      repair.addEventListener("click", () => window.HackuleanSecretInfection.start(repair), { once: true });
    }, 5000);
  }
  function hideBehindPanel(spider) {
    scene.dataset.phase = "burrowing";
    const panel = document.getElementById("viewer-intro").getBoundingClientRect(), from = spider.getBoundingClientRect();
    scene.style.left = `${from.left}px`; scene.style.top = `${from.top}px`;
    spider.style.left = "0"; spider.style.top = "0"; spider.style.transform = "none";
    const dx = Math.min(innerWidth - 64, panel.right - 80) - from.left, dy = panel.bottom + 8 - from.top;
    animations.push(spider.animate([{ transform: "translate(0,0)" }, { transform: `translate(${dx}px,${dy}px)` }], { duration: 900, easing: "ease-in-out", fill: "forwards" }));
    later(() => {
      scene.style.zIndex = "0";
      // Occlude the spider under the translucent panel instead of letting it show through.
      const left = panel.left - from.left, top = panel.top - from.top;
      const right = panel.right - from.left, bottom = panel.bottom - from.top;
      scene.style.clipPath = `path(evenodd, "M${-from.left} ${-from.top}H${innerWidth - from.left}V${innerHeight - from.top}H${-from.left}Z M${left} ${top}H${right}V${bottom}H${left}Z")`;
      animations.push(spider.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: `translate(${dx}px,${dy - 85}px)` }], { duration: 700, easing: "ease-in-out", fill: "forwards" }));
      later(() => { spider.hidden = true; hackPanel(); }, 700);
    }, 900);
  }
  later(() => {
    if (document.querySelector(".p5-spider-arrival")) return;
    scene = document.createElement("div"); scene.className = "p5-spider-arrival";
    const portal = document.createElement("div"); portal.className = "sf-portal p5-spider-portal sf-forming";
    portal.setAttribute("role", "img"); portal.setAttribute("aria-label", "Portal"); portal.innerHTML = '<i></i><i></i><i></i><b></b>';
    const spider = document.createElement("div"); spider.className = "p5-arriving-spider";
    spider.setAttribute("role", "img"); spider.setAttribute("aria-label", "Spider"); spider.innerHTML = window.HackuleanSpiderFinale.spiderMarkup; spider.hidden = true;
    scene.append(portal, spider); document.body.append(scene);
    function position() {
      if (["burrowing", "hacking", "scam"].includes(scene.dataset.phase)) return;
      const intro = document.getElementById("viewer-intro").getBoundingClientRect();
      scene.style.left = `${Math.max(130, Math.min(innerWidth - 55, intro.right - 55))}px`;
      scene.style.top = `${Math.max(55, Math.min(innerHeight - 120, intro.bottom - 90))}px`;
    }
    position(); window.addEventListener("resize", position);
    later(() => { spider.hidden = false; scene.dataset.phase = "emerging"; }, 1000);
    later(() => { scene.dataset.phase = "closing"; portal.classList.remove("sf-forming"); portal.classList.add("sf-sealed"); }, 2300);
    later(() => { portal.remove(); hideBehindPanel(spider); }, 2900);
    window.addEventListener("pagehide", () => window.removeEventListener("resize", position), { once: true });
  }, 5000);
  window.addEventListener("pagehide", () => { timers.forEach(clearTimeout); animations.forEach(animation => animation.cancel()); scene?.remove(); }, { once: true });
})();
