(() => {
  const connect = document.getElementById("enable-network");
  const recovery = window.HackuleanRecoveryState;
  const prompt = document.getElementById("node-prompt");
  const network = document.getElementById("node-network");
  const mode = document.getElementById("node-mode");
  let enteringChamber = false;
  let networkEnabled = recovery.isRecoveryNetworkEnabled();
  const messages = [
    "[NET] Initializing recovery connection",
    "[OK] Node 1AE connection enabled",
    "[OK] Recovery channel ready",
    "Waiting for recovery clients...",
  ];

  function updateInterface() {
    const inRecovery = recovery.secretRootPhase() === "log";
    network.hidden = !inRecovery;
    prompt.textContent = inRecovery
      ? "Awaiting recovery instructions."
      : "All systems stable.";
    mode.textContent = inRecovery && networkEnabled ? "Network enabled" : "Standby";
  }

  async function playMusic() {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;

    const audio = new AudioContext();
    const activation = new AbortController();
    await new Promise(resolve => {
      const resume = () => audio.resume().then(resolve, () => {});
      const options = { signal: activation.signal, capture: true };
      window.addEventListener("click", resume, options);
      window.addEventListener("keydown", resume, options);
      resume();
    });
    activation.abort();
    const volume = audio.createGain();
    volume.gain.value = 0.055;
    volume.connect(audio.destination);

    const notes = [130.81, 196, 261.63, 293.66, 110, 164.81, 220, 261.63];
    const scores = {
      repair: { root: 130.81, intervals: [0, 7, 12, 16, 12, 7, 14, 7], subdivision: .2 },
      breach: { root: 110, intervals: [0, 7, 13, 3, 0, 6, 15, 3], subdivision: .2 },
      combat: { root: 98, intervals: [0, 0, 12, 7, 0, 3, 10, 7], subdivision: .1 },
      boss: { root: 82.41, intervals: [0, 7, 0, 13, 3, 6, 7, 15], subdivision: .1 },
      escape: { root: 110, intervals: [0, 6, 7, 13, 16, 19, 24, 25], subdivision: .1 },
      clear: { root: 130.81, intervals: [0, 7, 12, 16], subdivision: .4 },
    };
    const accentPatterns = [
      [[0, 65.41], [1.5, 392], [2, 55], [3.5, 440]],
      [[0, 65.41], [0.75, 523.25], [2.5, 55], [3, 329.63], [3.75, 440]],
      [[0.5, 65.41], [1, 392], [1.75, 523.25], [2, 55], [3, 349.23]],
    ];
    const barsPerPattern = 4;
    let connectedBars = 0;

    function playTone(frequency, at, duration, level) {
      const tone = audio.createOscillator();
      const envelope = audio.createGain();
      tone.type = "triangle";
      tone.frequency.value = frequency;
      envelope.gain.setValueAtTime(0, at);
      envelope.gain.linearRampToValueAtTime(level, at + 0.04);
      envelope.gain.exponentialRampToValueAtTime(0.001, at + duration - 0.02);
      tone.connect(envelope).connect(volume);
      tone.start(at);
      tone.stop(at + duration);
    }

    function playPhrase() {
      const start = audio.currentTime + 0.035;
      const name = document.body.dataset.score;
      const score = scores[name];
      if (score) {
        score.intervals.forEach((interval, index) => {
          const frequency = score.root * 2 ** (interval / 12);
          playTone(frequency, start + index * score.subdivision, score.subdivision < .2 ? .22 : .5, .8);
          if (score.subdivision === .1) playTone(frequency, start + .8 + index * .1, .18, .62);
        });
        if (name !== "clear") {
          const beats = name === "boss" ? [0, 1.5, 2, 3.25, 3.75] : name === "breach" ? [0, 1.5, 3] : [0, 2];
          for (const beat of beats) playTone(score.root / 2, start + beat * .4, .3, .54);
        }
        return;
      }
      notes.forEach((frequency, index) => {
        playTone(frequency, start + index * 0.2, 0.6, 1);
      });
      if (recovery.isRecoveryClientFound()) {
        const pattern = accentPatterns[Math.floor(connectedBars / barsPerPattern)];
        for (const [beat, frequency] of pattern) {
          playTone(frequency, start + beat * 0.4, 0.42, 0.55);
        }
        connectedBars = (connectedBars + 1) % (barsPerPattern * accentPatterns.length);
      }
    }

    playPhrase();
    window.setInterval(playPhrase, 1600);
  }

  function showEnabled(animateLog) {
    connect.remove();
    document.getElementById("recovery-log").hidden = false;

    const entries = document.getElementById("log-entries");
    function appendLine(message) {
      const line = document.createElement("p");
      line.textContent = message;
      entries.append(line);
    }

    function showClientFound() {
      if (entries.children.length === messages.length && recovery.isRecoveryClientFound()) {
        appendLine("Recovery client found");
        if (!enteringChamber) {
          enteringChamber = true;
          if (window.HackuleanRecoveryRun.read()) window.HackuleanRecoveryChamber.start();
          else window.setTimeout(window.HackuleanRecoveryChamber.start, 850);
        }
      }
    }
    recovery.onRecoveryClientChange(showClientFound);

    messages.forEach((message, index) => {
      const showLine = () => {
        appendLine(message);
        if (index === messages.length - 1) showClientFound();
      };
      if (animateLog) window.setTimeout(showLine, index * 140);
      else showLine();
    });
  }

  if (networkEnabled) {
    showEnabled(false);
    playMusic().catch(() => {});
  } else {
    connect.addEventListener("click", () => {
      if (network.hidden || networkEnabled) return;
      recovery.enableRecoveryNetwork();
      networkEnabled = true;
      showEnabled(true);
      updateInterface();
      playMusic().catch(() => {});
    });
  }

  recovery.onSecretRootPhaseChange(updateInterface);
  updateInterface();
})();
