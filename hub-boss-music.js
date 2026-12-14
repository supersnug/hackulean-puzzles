const bass = [38, 38, 39, 38, 34, 43, 39, 44];
const riff = [0, 0, null, 7, 0, null, 1, 0, 0, null, 12, 0, 6, null, 1, 0];
const phrase = [0, 7, 6, 1, 0, 12, 10, 6];
const sixteenth = 60 / 152 / 4;
const mixes = {
  rest: [.14, .31, .04, 0],
  puzzle: [.23, .4, .15, .06],
  combat: [.68, .3, .54, .73],
  finale: [.79, .44, .72, .88],
  victory: [.08, .34, 0, 0],
};

export function createBattleMusic() {
  let audio;
  let voices;
  let noise;
  let timer;
  let next;
  let beat = 0;
  let mode = "rest";
  let pressure = 1;

  function mix() {
    voices?.forEach((voice, index) => {
      voice.gain.setTargetAtTime(mixes[mode][index] * pressure, audio.currentTime, .48);
    });
  }

  function tone(time, note, length, volume, waveform, voice, fall = false) {
    const oscillator = audio.createOscillator();
    const envelope = audio.createGain();
    oscillator.type = waveform;
    const frequency = 440 * 2 ** ((note - 69) / 12);
    oscillator.frequency.setValueAtTime(frequency, time);
    if (fall) oscillator.frequency.exponentialRampToValueAtTime(frequency / 3, time + length);
    envelope.gain.setValueAtTime(.0001, time);
    envelope.gain.exponentialRampToValueAtTime(volume, time + .012);
    envelope.gain.exponentialRampToValueAtTime(.0001, time + length);
    oscillator.connect(envelope).connect(voices[voice]);
    oscillator.start(time);
    oscillator.stop(time + length + .01);
  }

  function drumNoise(time, length, volume, cutoff) {
    const source = audio.createBufferSource();
    const filter = audio.createBiquadFilter();
    const envelope = audio.createGain();
    source.buffer = noise;
    filter.type = "highpass";
    filter.frequency.value = cutoff;
    envelope.gain.setValueAtTime(volume, time);
    envelope.gain.exponentialRampToValueAtTime(.0001, time + length);
    source.connect(filter).connect(envelope).connect(voices[3]);
    source.start(time);
    source.stop(time + length);
  }

  function schedule() {
    if (audio.state !== "running" || document.hidden) {
      next = audio.currentTime + .05;
      return;
    }
    next = Math.max(next, audio.currentTime + .01);
    while (next < audio.currentTime + .17) {
      const bar = Math.floor(beat / 16) % bass.length;
      const step = beat % 16;
      const root = bass[bar];
      const battle = mode === "combat" || mode === "finale";
      if (step === 0) {
        for (const interval of [12, 19, bar % 2 ? 25 : 24]) tone(next, root + interval, 1.5, .045, "triangle", 1);
      }
      if (battle) {
        const offset = riff[step];
        if (offset !== null) {
          tone(next, root + offset - 12, .14, .20, "triangle", 0);
          tone(next, root + offset, .086, step % 4 ? .085 : .14, "sawtooth", 0);
        }
        if ([0, 3, 6, 8, 10, 14].includes(step)) tone(next, 52, .15, .27, "sine", 3, true);
        if (step === 4 || step === 12 || (mode === "finale" && bar % 4 === 3 && step >= 13)) {
          drumNoise(next, .16, .21, 1250);
          tone(next, 53, .09, .09, "triangle", 3, true);
        } else if (step % 2 || mode === "finale") {
          drumNoise(next, step % 4 === 2 ? .08 : .035, .12, 6800);
        }
        if ([0, 5, 9, 11, 14].includes(step)) {
          const note = root + 24 + phrase[(bar + Math.floor(step / 3)) % phrase.length];
          tone(next, note, .13, .08, "square", 2);
          if (mode === "finale") tone(next, note + (bar % 2 ? 6 : 7), .21, .057, "sawtooth", 2);
        }
      } else {
        if (step % (mode === "puzzle" ? 4 : 8) === 0) tone(next, root, .24, .12, "triangle", 0);
        if (step === 6 || step === 14) tone(next, root + 24 + phrase[bar], .2, .044, "triangle", 2);
        if (mode === "puzzle" && step === 12) drumNoise(next, .05, .1, 6800);
      }
      beat++;
      next += sixteenth;
    }
  }

  return {
    start() {
      try {
        if (!audio) {
          audio = new AudioContext();
          const master = audio.createGain();
          const limiter = audio.createDynamicsCompressor();
          limiter.threshold.value = -16;
          limiter.ratio.value = 4;
          master.gain.value = .56;
          master.connect(limiter).connect(audio.destination);
          noise = audio.createBuffer(1, Math.ceil(audio.sampleRate * .2), audio.sampleRate);
          const samples = noise.getChannelData(0);
          for (let index = 0; index < samples.length; index++) samples[index] = Math.random() * 2 - 1;
          voices = Array.from({ length: 4 }, () => {
            const node = audio.createGain();
            node.gain.value = 0;
            node.connect(master);
            return node;
          });
          next = audio.currentTime + .05;
          timer = window.setInterval(schedule, 45);
          mix();
        }
        void audio.resume().catch(() => {});
      } catch (_) {}
    },
    setMode(value) {
      mode = value;
      pressure = 1;
      mix();
    },
    setPressure(value) {
      pressure = value;
      mix();
    },
    stop() {
      window.clearInterval(timer);
      if (audio && audio.state !== "closed") void audio.close().catch(() => {});
    },
  };
}
