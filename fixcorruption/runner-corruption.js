(() => {
  const popupMessage = "TO UNCORRUPT, PLEASE ENTER YOUR SOCIAL SECURITY NUMBER.";

  function showPopup(resume) {
    const popup = document.createElement("dialog");
    popup.className = "runner-corruption-popup";
    popup.setAttribute("aria-labelledby", "runner-corruption-message");
    popup.innerHTML = `
      <header class="runner-popup-heading" data-reveal="150" hidden>RECOVERY VERIFICATION</header>
      <button type="button" class="runner-popup-close" aria-label="Close" data-reveal="420" hidden>×</button>
      <dl class="runner-popup-status">
        <div data-reveal="760" hidden><dt>SESSION</dt><dd>READ ONLY</dd></div>
        <div data-reveal="1220" hidden><dt>INTEGRITY</dt><dd>CORRUPTED</dd></div>
      </dl>
      <p id="runner-corruption-message" data-reveal="1630" hidden>${popupMessage}</p>
      <label class="runner-popup-field" data-reveal="2240" hidden>
        <input type="text" aria-label="Social security number" readonly autocomplete="off" />
      </label>
      <small class="runner-popup-note" data-reveal="3000" hidden>LOCAL INPUT CHANNEL // LOCKED</small>`;
    document.body.append(popup);
    popup.showModal();
    popup.addEventListener("cancel", event => event.preventDefault());
    popup.querySelector(".runner-popup-close").addEventListener("click", () => {
      popup.close();
      popup.remove();
      resume();
    }, { once: true });
    popup.querySelectorAll("[data-reveal]").forEach(element => {
      window.setTimeout(() => { element.hidden = false; }, Number(element.dataset.reveal));
    });
  }

  function start(recolor, resume) {
    [0, 1000, 3400, 6100, 8200].forEach((at, stage) => {
      if (at === 0) recolor(stage);
      else window.setTimeout(() => recolor(stage), at);
    });
    window.setTimeout(() => showPopup(resume), 10000);
  }

  window.HackuleanRunnerCorruption = Object.freeze({ start });
})();
