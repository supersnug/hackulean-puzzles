(() => {
  const logInterval = 320;
  const quietPeriod = 5000;
  const sceneDuration = 60000;
  const svgNamespace = "http://www.w3.org/2000/svg";
  const random = (min, max) => min + Math.random() * (max - min);

  function createScene() {
    const layer = document.createElement("div");
    layer.className = "p2-overflow";
    layer.dataset.phase = "active";
    layer.setAttribute("aria-hidden", "true");
    const cracks = document.createElementNS(svgNamespace, "svg");
    cracks.classList.add("p2-overflow-cracks");
    const spill = document.createElement("div");
    spill.className = "p2-overflow-spill";
    layer.append(cracks, spill);
    document.body.append(layer);

    const anchor = document.querySelector(".p2-corruption-anchor");
    const log = document.getElementById("management-log-entries");
    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const commands = Array.from(document.querySelectorAll("#management-command-list .command-button"), node => ({
      node,
      duplicateAt: random(600, 4600),
      dropAt: random(19000, 55000),
      dropped: false,
    }));
    const fragments = [];
    const fractures = [
      [4000, ".management-status-box .management-label"],
      [12000, "#monitoring-state"],
      [21000, ".management-commands-box .management-label"],
      [35000, ".management-title"],
      [46000, ".management-log-box .management-label"],
    ].map(([at, selector]) => ({ at, target: document.querySelector(selector), path: null }));
    let nextFracture = 0;

    function center(node) {
      const rect = node.getBoundingClientRect();
      return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    }

    function positionFracture({ path, target, bend }) {
      const origin = center(anchor);
      const end = center(target);
      const dx = end.x - origin.x;
      const dy = end.y - origin.y;
      const points = [
        [origin.x, origin.y],
        [origin.x + dx * .24 - bend, origin.y + dy * .24 + 8],
        [origin.x + dx * .48 + bend * .7, origin.y + dy * .48 - 6],
        [origin.x + dx * .71 - bend * .35, origin.y + dy * .71 + 10],
        [end.x, end.y],
      ];
      const joint = points[2];
      path.setAttribute("d", `M${points.map(point => point.join(",")).join(" L")} M${joint} l${bend * 1.25},${dy < 0 ? 16 : -16} l${bend * .8},-4`);
    }

    function drawFracture(fracture) {
      const path = document.createElementNS(svgNamespace, "path");
      path.setAttribute("pathLength", "1");
      fracture.path = path;
      fracture.bend = random(10, 24) * (Math.random() < .5 ? -1 : 1);
      positionFracture(fracture);
      cracks.append(path);
      if (reducedMotion) {
        fracture.target.classList.add("p2-overflow-red");
      } else {
        path.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], {
          duration: 1450, easing: "ease-out", fill: "both",
        }).finished.then(() => fracture.target.classList.add("p2-overflow-red"));
      }
    }
    window.addEventListener("resize", () => fractures.filter(fracture => fracture.path).forEach(positionFracture));

    function copyCommand(command, dx = 0, dy = 0) {
      const rect = command.node.getBoundingClientRect();
      const copy = document.createElement("div");
      copy.className = "command-button p2-overflow-command";
      copy.textContent = command.node.textContent.trim();
      Object.assign(copy.style, {
        left: `${rect.left + dx}px`, top: `${rect.top + dy}px`,
        width: `${rect.width}px`, height: `${rect.height}px`,
      });
      layer.append(copy);
      return copy;
    }

    function fall(copy) {
      if (reducedMotion) {
        copy.remove();
        return;
      }
      const rect = copy.getBoundingClientRect();
      const distance = innerHeight - rect.top + rect.width + rect.height;
      copy.animate([
        { transform: "none" },
        { transform: `translate(${random(-95, 95)}px, ${distance}px) rotate(${random(-13, 13)}deg)` },
      ], { duration: random(1000, 1700), easing: "cubic-bezier(.55,0,.9,.42)", fill: "forwards" })
        .finished.then(() => copy.remove());
    }

    function updateCommands(elapsed) {
      for (const command of commands) {
        if (command.dropped) continue;
        if (elapsed >= command.dropAt) {
          fall(copyCommand(command));
          command.node.style.visibility = "hidden";
          command.dropped = true;
        } else if (elapsed >= command.duplicateAt && elapsed < 49000) {
          if (!reducedMotion) {
            command.node.animate([
              { transform: "translateX(-3px)", filter: "hue-rotate(95deg)" },
              { transform: "translateX(4px)", filter: "saturate(2)" },
              { transform: "none", filter: "none" },
            ], { duration: 460, easing: "steps(3, end)" });
          }
          const copy = copyCommand(command, random(-22, 22), random(-15, 15));
          copy.classList.add("p2-overflow-duplicate");
          fragments.push({ copy, dropAt: elapsed + random(1000, 4700) });
          command.duplicateAt = elapsed + random(2500, 6500);
        }
      }
      for (let i = fragments.length - 1; i >= 0; i--) {
        if (elapsed < fragments[i].dropAt) continue;
        fall(fragments[i].copy);
        fragments.splice(i, 1);
      }
    }

    function spillError(message, progress) {
      const line = document.createElement("span");
      line.className = "p2-overflow-error";
      line.textContent = message;
      spill.append(line);
      const x = random(8, Math.max(8, innerWidth - line.offsetWidth - 8));
      const y = random(8, Math.max(8, innerHeight - line.offsetHeight - 8));
      line.style.left = `${x}px`;
      line.style.top = `${y}px`;
      if (!reducedMotion) {
        const source = log.getBoundingClientRect();
        const fromX = Math.min(innerWidth - 20, source.left);
        const fromY = Math.min(innerHeight - 18, source.bottom - line.offsetHeight);
        line.animate([
          { transform: `translate(${fromX - x}px, ${fromY - y}px)` },
          { transform: "none" },
        ], { duration: random(650, 1400), easing: "cubic-bezier(.25,.5,.45,1)" });
      }
      const limit = 24 + Math.floor(86 * progress);
      while (spill.childElementCount > limit) spill.firstElementChild.remove();
    }

    return {
      update(elapsed, message) {
        updateCommands(elapsed);
        while (fractures[nextFracture] && elapsed >= fractures[nextFracture].at) {
          drawFracture(fractures[nextFracture++]);
        }
        if (elapsed >= 17000 && elapsed < 58500) spillError(message, elapsed / sceneDuration);
      },
      finish() {
        layer.dataset.phase = "settled";
        for (const command of commands) command.node.style.visibility = "hidden";
        fragments.forEach(({ copy }) => copy.remove());
        fragments.length = 0;
        return layer;
      },
    };
  }

  function start(appendError, onComplete) {
    const startsAt = performance.now() + quietPeriod;
    let scene;
    function tick() {
      const elapsed = performance.now() - startsAt;
      const message = appendError();
      let delay = logInterval;
      if (elapsed < 0) {
        delay = Math.min(logInterval, -elapsed);
      } else if (elapsed < sceneDuration) {
        scene ??= createScene();
        scene.update(elapsed, message);
        const progress = elapsed / sceneDuration;
        delay = Math.min(sceneDuration - elapsed, logInterval - 282 * progress ** 1.35);
      } else {
        onComplete(scene?.finish());
        return;
      }
      setTimeout(tick, delay);
    }
    setTimeout(tick, logInterval);
  }

  window.HackuleanCorruptionOverflow = Object.freeze({ start });
})();
