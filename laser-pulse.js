(() => {
  function fire(layer, from, to, { color = "red", duration = 320, className = "" } = {}) {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const distance = Math.hypot(dx, dy);
    const moving = !matchMedia("(prefers-reduced-motion: reduce)").matches;
    const length = moving ? Math.min(105, distance * .38) : distance;
    const ray = document.createElement("div");
    ray.className = `hk-laser-ray ${className}`.trim();
    ray.dataset.color = color;
    ray.setAttribute("aria-hidden", "true");
    Object.assign(ray.style, { left: `${from.x}px`, top: `${from.y}px`, rotate: `${Math.atan2(dy, dx)}rad` });

    const packet = document.createElement("span");
    packet.className = "hk-laser-packet";
    packet.style.width = `${length}px`;
    ray.append(packet);
    layer.append(ray);

    const frames = moving ? [
      { transform: "translateX(0) scaleX(.12)" },
      { transform: "translateX(0) scaleX(1)", offset: .16 },
      { transform: `translateX(${distance - length}px) scaleX(1)` },
    ] : [{ opacity: 1 }, { opacity: 1 }];
    packet.animate(frames, { duration, easing: "linear", fill: "both" }).finished.then(() => {
      if (!ray.isConnected) return;
      const impact = document.createElement("span");
      impact.className = "hk-laser-impact";
      impact.style.left = `${distance}px`;
      ray.replaceChildren(impact);
      impact.addEventListener("animationend", () => ray.remove(), { once: true });
    });
  }

  window.HackuleanLaserPulse = Object.freeze({ fire });
})();
