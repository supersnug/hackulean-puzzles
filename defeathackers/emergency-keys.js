(() => {
  const KEY = "hackulean_puzzle07_emergency_keys";
  function start({ stage, exterior, red, spiderMarkup, logoMarkup, logoWidth }) {
    if (document.querySelector(".pek-room")) return;
    let saved;
    try { saved = JSON.parse(localStorage.getItem(KEY)); } catch (_) {}
    const variants = window.HackuleanPuzzleVariants;
    const seed = saved ? variants.restoreSeed(saved.seed) : variants.newSeed();
    const puzzle = window.HackuleanAssistantPuzzle.forRun(seed);
    const names = puzzle.names.map(name => name.toUpperCase());
    const answers = names.map((_, i) => ["truth", "lie"].includes(saved?.answers?.[i]) ? saved.answers[i] : "");
    let passed = saved?.phase === "passed", status = "", fightTick = 0, weaveFrame = 0;
    const timers = new Set();
    const room = document.createElement("main"); room.className = "pek-room"; room.hidden = true;
    room.innerHTML = '<header class="pek-header"><p>RESTRICTED RECOVERY // INNER SYSTEM</p><h1>EMERGENCY KEYS SECTION</h1></header><section class="pek-vault"><div class="pek-security"><svg viewBox="0 0 140 150" aria-label="Security robot"><path d="M70 8V23M52 8H88"/><rect x="26" y="23" width="88" height="64" rx="12"/><path class="pek-eye" d="M40 47H60M80 47H100"/><path d="M48 69H92M42 90H98L113 127H27ZM34 99L9 115M106 99L131 115M46 128V145M94 128V145"/></svg><strong>WARDEN // SECURITY</strong></div><div class="pek-keys" aria-label="Emergency keys locked"><span>⚿</span><span>⚿</span><span>⚿</span><small>KEY ACCESS: LOCKED</small></div></section><div class="pek-arena" aria-label="Robot logo and spider fighting"></div><section class="pek-challenge" hidden></section>';
    document.body.append(room);
    room.querySelector(".pek-keys").innerHTML = `${window.HackuleanKeyArt.trio}<small>KEY ACCESS: LOCKED</small>`;
    const arena = room.querySelector(".pek-arena"), challenge = room.querySelector(".pek-challenge");
    room.addEventListener("warden-defeated", () => window.HackuleanWardenCollapse.start({ stage, exterior, red, room }), { once: true });
    function later(fn, ms) { const id = setTimeout(() => { timers.delete(id); fn(); }, ms); timers.add(id); }
    function phase(value) { room.dataset.phase = value; }
    function save() { try { localStorage.setItem(KEY, JSON.stringify({ phase: passed ? "passed" : "challenge", seed, answers, status })); } catch (_) {} }
    function hideExterior() { stage.style.display = "none"; exterior.style.display = "none"; room.classList.add("pek-open"); }
    function showChallenge() {
      phase(passed ? "passed" : "challenge"); hideExterior(); room.hidden = false; arena.hidden = true;
      challenge.hidden = false; challenge.replaceChildren();
      if (passed) {
        window.HackuleanEmergencyMaze.start({ container: challenge, onPhase: phase });
        return;
      }
      const heading = document.createElement("h2"); heading.textContent = passed ? "CHALLENGE 01 — PASSED" : "CHALLENGE 01 — FOUR ASSISTANTS";
      const intro = document.createElement("p"); intro.textContent = passed ? "WARDEN: Your classification is correct. You have passed the first challenge. The emergency keys remain under my protection." : "WARDEN: Each assistant either always tells the truth or always lies. Read their statements about one another, then classify all four. There is one consistent solution. No time limit.";
      challenge.append(heading, intro);
      const cards = document.createElement("div"); cards.className = "pek-assistants";
      puzzle.order.forEach(i => {
        const name = names[i];
        const card = document.createElement("section"); card.className = "pek-assistant";
        const title = document.createElement("h3"); title.textContent = name; card.append(title);
        puzzle.clues[i].forEach(({ text: reply }) => {
          const response = document.createElement("p");
          response.className = "pek-reply"; response.textContent = `“${reply}”`;
          card.append(response);
        });
        const field = document.createElement("fieldset"), legend = document.createElement("legend"); legend.textContent = `${name}'s role`; field.append(legend);
        ["truth", "lie"].forEach(value => {
          const label = document.createElement("label"), input = document.createElement("input");
          input.type = "radio"; input.name = `pek-role-${i}`; input.value = value; input.checked = answers[i] === value; input.disabled = passed;
          input.addEventListener("change", () => { answers[i] = value; save(); });
          label.append(input, value === "truth" ? "Truthful" : "Liar"); field.append(label);
        });
        card.append(field); cards.append(card);
      });
      challenge.append(cards);
      const feedback = document.createElement("p"); feedback.className = "pek-feedback"; feedback.setAttribute("role", "status"); feedback.textContent = passed ? "Checkpoint saved. Keys remain locked." : status;
      if (!passed) {
        const submit = document.createElement("button"); submit.type = "button"; submit.className = "pek-submit"; submit.textContent = "SUBMIT CLASSIFICATION";
        submit.addEventListener("click", () => {
          if (answers.some(answer => !answer)) status = "Classify all four assistants before submitting.";
          else if (answers.every((answer, i) => answer === puzzle.answers[i])) { passed = true; status = ""; save(); showChallenge(); return; }
          else status = "WARDEN: Incorrect classification. Review the statements and try again.";
          feedback.textContent = status; save();
        }); challenge.append(submit);
      }
      challenge.append(feedback); heading.tabIndex = -1; if (passed) heading.focus(); save();
    }
    function fight() {
      phase("fight"); hideExterior();
      const logo = document.createElement("div"); logo.className = "pek-logo"; logo.innerHTML = logoMarkup;
      logo.style.width = `${logoWidth}px`;
      const spider = document.createElement("div"); spider.className = "pek-spider"; spider.innerHTML = spiderMarkup;
      arena.append(logo, spider);
      const positions = [[12,48,70,20],[38,32,48,34],[66,52,24,16],[42,28,54,24],[18,10,65,54],[38,45,48,42]];
      function exchange() {
        if (room.dataset.phase !== "fight") return;
        const p = positions[fightTick++ % positions.length];
        const beam = document.createElement("div"); beam.className = "pek-laser";
        const old = positions[(fightTick + positions.length - 2) % positions.length];
        const guard = room.querySelector(".pek-security svg").getBoundingClientRect(), box = arena.getBoundingClientRect(), base = room.getBoundingClientRect();
        const x = guard.left + guard.width / 2, y = guard.top + guard.height * .35;
        const dx = box.left + box.width * (old[0] + 8) / 100 - x, dy = box.top + box.height * old[1] / 100 + 35 - y;
        Object.assign(beam.style, { left: `${x - base.left}px`, top: `${y - base.top + room.scrollTop}px`, height: `${Math.hypot(dx, dy)}px` });
        beam.style.setProperty("--laser-angle", `${-Math.atan2(dx, dy) * 180 / Math.PI}deg`);
        room.append(beam); later(() => beam.remove(), 700);
        logo.style.left = `${p[0]}%`; logo.style.top = `${p[1]}%`;
        spider.style.left = `${p[2]}%`; spider.style.top = `${p[3]}%`;
        arena.classList.toggle("pek-striking", fightTick % 2 === 0);
        if (fightTick % 2 === 0) later(() => {
          if (room.dataset.phase !== "fight") return;
          const spark = document.createElement("div"); spark.className = "pek-hit";
          spark.style.left = `${p[2]}%`; spark.style.top = `${p[3] + 6}%`;
          arena.append(spark); later(() => spark.remove(), 300);
        }, 500);
        later(exchange, 800);
      }
      exchange();
      later(() => {
        phase("defeat"); arena.classList.remove("pek-striking");
        logo.style.left = "43%"; logo.style.top = "40%"; spider.style.left = "49%"; spider.style.top = "34%";
        later(() => {
          const box = arena.getBoundingClientRect(), source = logo.getBoundingClientRect();
          const portal = document.createElement("div"); portal.className = "sf-portal pek-portal pek-portal-building";
          portal.innerHTML = "<i></i><i></i><i></i><b></b>";
          portal.setAttribute("role", "img"); portal.setAttribute("aria-label", "Escape portal"); arena.append(portal);
          const center = { x: arena.clientWidth * .5, y: arena.clientHeight * .48 };
          for (let i = 0; i < 8; i++) {
            const col = i % 2, row = Math.floor(i / 2), width = source.width / 2, height = 144 / 4;
            const shard = document.createElement("div"); shard.className = "pek-logo-shard";
            const image = logo.firstElementChild.cloneNode(true);
            Object.assign(image.style, { position: "absolute", width: `${source.width}px`, left: `${-col * width}px`, top: `${-row * height}px`, animation: "none" });
            shard.append(image);
            const x = source.left - box.left + col * width, y = source.top - box.top + row * height;
            const angle = i * Math.PI / 4;
            Object.assign(shard.style, { left: `${x}px`, top: `${y}px`, width: `${width}px`, height: `${height}px` });
            shard.style.setProperty("--scatter-x", `${(col ? 1 : -1) * (25 + row * 5)}px`);
            shard.style.setProperty("--scatter-y", `${(row - 1.5) * 18}px`);
            shard.style.setProperty("--ring-x", `${center.x + Math.cos(angle) * 47 - x - width / 2}px`);
            shard.style.setProperty("--ring-y", `${center.y + Math.sin(angle) * 47 - y - height / 2}px`);
            shard.style.setProperty("--ring-turn", `${i * 45 + 90}deg`);
            shard.style.setProperty("--ring-color", i % 2 ? "#51d1ff" : "#a78bfa");
            arena.append(shard);
          }
          logo.remove(); phase("forming"); spider.classList.add("pek-weaving");
          spider.style.left = "64%"; spider.style.top = "36%";
          const threads = document.createElementNS("http://www.w3.org/2000/svg", "svg");
          threads.classList.add("pek-weave-threads"); threads.setAttribute("aria-hidden", "true"); arena.append(threads);
          const links = [...arena.querySelectorAll(".pek-logo-shard")].map(shard => {
            const line = document.createElementNS("http://www.w3.org/2000/svg", "line"); threads.append(line); return { shard, line };
          });
          function pullThreads() {
            const bounds = arena.getBoundingClientRect(), hand = spider.getBoundingClientRect();
            links.forEach(({ shard, line }) => {
              const piece = shard.getBoundingClientRect();
              line.setAttribute("x1", hand.left - bounds.left + 10); line.setAttribute("y1", hand.top - bounds.top + 32);
              line.setAttribute("x2", piece.left - bounds.left + piece.width / 2); line.setAttribute("y2", piece.top - bounds.top + piece.height / 2);
            });
            weaveFrame = requestAnimationFrame(pullThreads);
          }
          later(pullThreads, 650);
          later(() => {
            cancelAnimationFrame(weaveFrame); threads.remove();
            phase("portal"); portal.classList.remove("pek-portal-building"); portal.classList.add("pek-portal-open");
            arena.querySelectorAll(".pek-logo-shard").forEach(shard => shard.classList.add("pek-shard-merged"));
            spider.classList.remove("pek-weaving");
          }, 3000);
          later(() => { spider.classList.add("pek-escaping"); }, 4100);
          later(() => { spider.remove(); portal.classList.add("pek-portal-closed"); }, 5100);
          later(() => { arena.replaceChildren(); showChallenge(); }, 6000);
        }, 450);
      }, 10000);
    }
    function enter() {
      phase("suction"); room.hidden = false;
      const r = red.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
      [stage, exterior].forEach(node => {
        node.style.transformOrigin = `${x}px ${y}px`;
        node.style.setProperty("--camera-x", `${innerWidth / 2 - x}px`);
        node.style.setProperty("--camera-y", `${innerHeight / 2 - y}px`);
        node.style.setProperty("--camera-scale", String(Math.max(innerWidth / r.width, innerHeight / r.height) * 1.3));
        node.classList.add("pek-suction");
      });
      later(fight, 1600);
    }
    window.addEventListener("pagehide", () => { timers.forEach(clearTimeout); cancelAnimationFrame(weaveFrame); }, { once: true });
    if (window.HackuleanWardenCollapse.complete()) { window.HackuleanWardenCollapse.start({ stage, exterior, red, room, restored: true }); }
    else if (saved?.phase === "challenge" || passed) { status = typeof saved?.status === "string" ? saved.status : ""; showChallenge(); }
    else { phase("waiting"); later(enter, 2000); }
  }
  window.HackuleanEmergencyKeys = Object.freeze({ start });
})();
