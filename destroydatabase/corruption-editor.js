(() => {
  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
  const random = (min, max) => min + Math.random() * (max - min);
  const clamp = (value, min, max) => Math.max(min, Math.min(value, max));
  const linkText = "BACK TO PUZZLE ROOT";
  const linkAddress = "root://";
  const options = ["Cut", "Copy", "Paste", "Delete", "Duplicate", "Set Color ›", "Add Element ›", "Properties"];
  const colors = ["Red", "Green", "Blue", "Amber", "White", "Default"];
  const elements = ["Text", "Icon", "Badge", "Link", "Divider", "Panel"];

  function center(node) {
    const rect = node.getBoundingClientRect();
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  }

  function place(node, point) {
    node.style.left = `${point.x}px`;
    node.style.top = `${point.y}px`;
  }

  function createCursor(layer) {
    const pointer = document.createElement("div");
    pointer.className = "p2-system-pointer";
    pointer.innerHTML = '<svg viewBox="0 0 26 32" aria-hidden="true"><path d="M2 1.5 24 19l-10 .5 4.5 9.2-4.7 2.2-4.6-9.2L2 28Z"/></svg><span class="p2-system-pointer-label">SYSTEM</span>';
    layer.append(pointer);
    let position = { x: -32, y: innerHeight * .32 };
    place(pointer, position);
    const animate = !matchMedia("(prefers-reduced-motion: reduce)").matches;

    async function move(point, duration = random(460, 780)) {
      const dx = point.x - position.x, dy = point.y - position.y;
      const bend = random(-.13, .13);
      const distance = Math.hypot(dx, dy);
      const drift = distance > 24 ? random(-4, 4) : 0;
      if (animate) {
        await pointer.animate([
          { transform: "none" },
          { transform: `translate(${dx * .54 - dy * bend}px, ${dy * .54 + dx * bend}px)`, offset: .52 },
          { transform: `translate(${dx * .94 + drift}px, ${dy * .94 - drift}px)`, offset: .85 },
          { transform: `translate(${dx}px, ${dy}px)` },
        ], { duration, easing: "cubic-bezier(.35,.04,.35,1)" }).finished;
      }
      place(pointer, point);
      position = point;
    }

    async function click(point, duration) {
      await move(point, duration);
      const pulse = document.createElement("span");
      pulse.className = "p2-system-click";
      place(pulse, point);
      layer.append(pulse);
      pulse.addEventListener("animationend", () => pulse.remove(), { once: true });
      await wait(115);
    }

    return { move, click };
  }

  function selection(layer, target) {
    const outline = document.createElement("div");
    outline.className = "p2-system-selection";
    layer.append(outline);
    const events = new AbortController();
    const update = () => {
      const rect = target.getBoundingClientRect();
      place(outline, { x: rect.left - 4, y: rect.top - 4 });
      outline.style.width = `${rect.width + 8}px`;
      outline.style.height = `${rect.height + 8}px`;
    };
    const size = new ResizeObserver(update);
    size.observe(target);
    window.addEventListener("resize", update, { signal: events.signal });
    window.addEventListener("scroll", update, { signal: events.signal, passive: true });
    update();
    return () => {
      size.disconnect();
      events.abort();
      outline.remove();
    };
  }

  function menu(layer, entries, point, parentRow) {
    const box = document.createElement("div");
    box.className = "p2-system-menu";
    const rows = new Map();
    for (const label of entries) {
      const row = document.createElement("div");
      row.className = "p2-system-option";
      row.textContent = label;
      box.append(row);
      rows.set(label, row);
    }
    layer.append(box);
    const { width, height } = box.getBoundingClientRect();
    let { x, y } = point ?? center(parentRow);
    if (parentRow) {
      const parent = parentRow.getBoundingClientRect();
      x = parent.right + 3 + width <= innerWidth - 8 ? parent.right + 3 : parent.left - width - 3;
      y = parent.top;
    }
    place(box, { x: clamp(x, 8, innerWidth - width - 8), y: clamp(y, 8, innerHeight - height - 8) });
    return {
      remove: () => box.remove(),
      async visit(label, cursor, click = false) {
        const row = rows.get(label);
        const point = center(row);
        await cursor.move(point);
        row.classList.add("p2-system-active-option");
        if (click) {
          await wait(random(110, 210));
          await cursor.click(point, 0);
        }
        return row;
      },
    };
  }

  async function typeInto(node, text, erase = false) {
    if (erase) {
      while (node.textContent.length) {
        node.textContent = node.textContent.slice(0, -1);
        await wait(random(48, 115));
      }
      await wait(310);
    }
    for (const character of text) {
      node.textContent += character;
      await wait(character === " " ? random(135, 255) : random(58, 139));
    }
  }

  function titleLink() {
    const title = document.querySelector(".management-title");
    const button = document.createElement("button");
    button.type = "button";
    button.className = "p2-system-root-link";
    button.dataset.address = linkAddress;
    button.textContent = linkText;
    button.addEventListener("click", () => {
      const recovery = window.HackuleanRecoveryState;
      if (!recovery.secretRootPhase()) recovery.saveSecretRootPhase("hub");
      location.assign(new URL("../", location.href));
    }, { once: true });
    title.replaceChildren(button);
  }

  async function start(swarm, save) {
    await wait(10000);
    if (!swarm.isConnected) return;
    const heading = document.querySelector(".management-title");
    if (heading.getBoundingClientRect().top < 0) window.scrollTo({ top: 0, behavior: "instant" });
    const layer = document.createElement("div");
    layer.className = "p2-system-editor";
    layer.setAttribute("aria-hidden", "true");
    document.body.append(layer);
    const cursor = createCursor(layer);

    const spiders = [...swarm.querySelectorAll(".p2-spawned-spider")];
    const outlines = [];
    for (const spider of spiders) {
      await cursor.click(center(spider), random(540, 880));
      outlines.push(selection(layer, spider));
      await wait(random(165, 310));
    }
    await wait(660);
    const last = center(spiders.at(-1));
    await cursor.click({ x: last.x + 12, y: last.y + 9 }, 260);
    const groupMenu = menu(layer, options, { x: last.x + 12, y: last.y + 9 });
    await wait(340);
    await groupMenu.visit("Delete", cursor, true);
    groupMenu.remove();
    outlines.forEach(remove => remove());
    swarm.remove();

    const text = document.createElement("span");
    text.className = "p2-system-title-text";
    text.textContent = heading.textContent;
    heading.style.minBlockSize = `${heading.getBoundingClientRect().height}px`;
    heading.replaceChildren(text);
    await cursor.click(center(text), 810);
    const deselect = selection(layer, text);
    const caret = document.createElement("i");
    caret.className = "p2-system-caret";
    caret.setAttribute("aria-hidden", "true");
    const editable = document.createTextNode(text.textContent);
    text.replaceChildren(editable, caret);
    await wait(410);
    await typeInto(editable, linkText, true);
    caret.remove();

    async function openTitleMenu() {
      const rect = text.getBoundingClientRect();
      const corner = { x: rect.left + Math.min(80, rect.width / 2), y: rect.bottom + 5 };
      await cursor.click(corner, 410);
      return menu(layer, options, corner);
    }

    const colorMenu = await openTitleMenu();
    const colorRow = await colorMenu.visit("Set Color ›", cursor);
    await wait(260);
    const swatches = menu(layer, colors, null, colorRow);
    await swatches.visit("Blue", cursor, true);
    swatches.remove();
    colorMenu.remove();
    text.classList.add("p2-system-blue-title");
    await wait(470);

    const addMenu = await openTitleMenu();
    const addRow = await addMenu.visit("Add Element ›", cursor);
    await wait(260);
    const submenu = menu(layer, elements, null, addRow);
    await submenu.visit("Link", cursor, true);
    submenu.remove();
    addMenu.remove();

    const dialog = document.createElement("div");
    dialog.className = "p2-system-dialog";
    dialog.innerHTML = '<strong>Add Link</strong><p>Destination</p><div class="p2-system-address"><span></span><i class="p2-system-caret"></i></div><div class="p2-system-dialog-actions"><span>Cancel</span><span class="p2-system-ok">OK</span></div>';
    layer.append(dialog);
    await cursor.click(center(dialog.querySelector(".p2-system-address")));
    await typeInto(dialog.querySelector(".p2-system-address span"), linkAddress);
    const ok = dialog.querySelector(".p2-system-ok");
    await cursor.move(center(ok));
    ok.classList.add("p2-system-active-option");
    await cursor.click(center(ok), 0);
    dialog.remove();

    await cursor.click({ x: Math.max(12, heading.getBoundingClientRect().left - 28), y: center(heading).y + 30 });
    deselect();
    heading.style.removeProperty("min-block-size");
    titleLink();
    save("root-link");
    await cursor.move({ x: innerWidth + 36, y: Math.max(40, innerHeight * .19) }, 1240);
    layer.remove();
  }

  window.HackuleanPuzzleTwoEditor = Object.freeze({ start, titleLink });
})();
