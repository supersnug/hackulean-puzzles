(() => {
  function wait(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  async function typePanelMessage(element, message, charDelay = 38) {
    element.textContent = "";
    element.classList.remove("hidden");
    for (const character of message) {
      element.textContent += character;
      await wait(charDelay);
    }
  }

  async function showSystemMessage(panel, result) {
    panel.classList.add("boot-screen-hidden");
    await wait(3000);
    panel.classList.remove("boot-screen-hidden");
    result.className = "result ok";
    result.textContent = "SYSTEM MESSAGE";
    for (let i = 0; i < 3; i++) {
      result.classList.add("flicker");
      await wait(150);
      result.classList.remove("flicker");
      await wait(110);
    }
    await wait(220);
  }

  async function showLoginCountdown(result) {
    const message = "Password brute-forced successfully. Hacking into system in ";
    await typePanelMessage(result, `${message}3...`, 34);
    for (let count = 2; count >= 0; count--) {
      await wait(760);
      result.textContent = `${message}${count}...`;
    }
    await wait(500);
    result.classList.add("fading-out");
    await wait(460);
    result.classList.remove("fading-out");
  }

  window.HackPretendBoot = Object.freeze({ wait, typePanelMessage, showSystemMessage, showLoginCountdown });
})();
