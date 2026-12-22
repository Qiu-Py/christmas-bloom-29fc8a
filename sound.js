// Silent Night, Franz Xaver Gruber (1818), arranged for synthesized chimes.
const song = [
  ['C', [[0, 67], [1.5, 69], [2, 67]]],
  ['C', [[0, 64]]],
  ['C', [[0, 67], [1.5, 69], [2, 67]]],
  ['C', [[0, 64]]],
  ['G', [[0, 74], [2, 74]]],
  ['G', [[0, 71]]],
  ['C', [[0, 72], [2, 72]]],
  ['C', [[0, 67]]],
  ['F', [[0, 69], [2, 69]]],
  ['F', [[0, 72], [1.5, 71], [2, 69]]],
  ['C', [[0, 67], [1.5, 69], [2, 67]]],
  ['C', [[0, 64]]],
  ['F', [[0, 69], [2, 69]]],
  ['F', [[0, 72], [1.5, 71], [2, 69]]],
  ['C', [[0, 67], [1.5, 69], [2, 67]]],
  ['C', [[0, 64]]],
  ['G', [[0, 74], [2, 74]]],
  ['G', [[0, 77], [1.5, 74], [2, 71]]],
  ['C', [[0, 72]]],
  ['C', [[0, 76]]],
  ['C', [[0, 72], [1, 67], [2, 64]]],
  ['G', [[0, 67], [1.5, 65], [2, 62]]],
  ['C', [[0, 60]]],
  ['C', []],
];

const chords = { C: [48, 55, 64], F: [53, 57, 65], G: [43, 55, 62] };
const beat = .53;
const cues = {
  invitation: [[0, 72, .11, .46], [.12, 76, .10, .45], [.25, 79, .10, .62]],
  meteor: [[0, 84, .04, .22], [.07, 79, .035, .29]],
  fireworks: [[0, 76, .08, .35], [.03, 79, .09, .38], [.09, 84, .09, .46]],
  wish: [[0, 72, .11, .52], [.15, 79, .10, .58], [.31, 84, .10, .73]],
  gift: [[0, 72, .12, .53], [.10, 76, .11, .44], [.20, 79, .11, .49], [.34, 84, .11, .76]],
};

function chime({ context, volume }, note, time, strength, decay) {
  const frequency = 440 * 2 ** ((note - 69) / 12);
  const partials = [[1, 1, decay], [2.01, .19, decay * .5]];

  for (const [ratio, amplitude, duration] of partials) {
    const oscillator = context.createOscillator();
    const envelope = context.createGain();
    oscillator.frequency.value = frequency * ratio;
    envelope.gain.setValueAtTime(.0001, time);
    envelope.gain.exponentialRampToValueAtTime(strength * amplitude, time + .016);
    envelope.gain.exponentialRampToValueAtTime(.0001, time + duration);
    oscillator.connect(envelope);
    envelope.connect(volume);
    oscillator.onended = () => {
      oscillator.disconnect();
      envelope.disconnect();
    };
    oscillator.start(time);
    oscillator.stop(time + duration + .025);
  }
}

export function createSoundscape() {
  let playing = null;

  function schedule(session) {
    if (playing !== session) return;

    while (session.nextBar < session.context.currentTime + .24) {
      const [chord, melody] = song[session.bar];
      const time = Math.max(session.nextBar, session.context.currentTime + .025);
      const [bass, middle, high] = chords[chord];

      if (session.bar !== song.length - 1) {
        chime(session, bass, time, .048, 1.3);
        chime(session, middle, time + beat, .024, .79);
        chime(session, high, time + beat * 2, .019, .74);
      }
      for (const [offset, note] of melody) {
        chime(session, note, time + offset * beat, .11, 1.05);
      }

      session.nextBar = time + beat * 3;
      session.bar = (session.bar + 1) % song.length;
    }

    session.timer = window.setTimeout(() => schedule(session), 100);
  }

  async function start() {
    if (playing) return playing.ready;
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return false;

    let context;
    try {
      context = new Audio();
      const volume = context.createGain();
      volume.gain.value = .32;
      volume.connect(context.destination);
      const session = { context, volume, bar: 0, nextBar: 0, timer: null, lastCue: -Infinity };
      playing = session;
      session.ready = context.resume().then(() => {
        if (playing !== session || context.state !== 'running') return false;
        session.nextBar = context.currentTime + .11;
        schedule(session);
        return true;
      }).catch(() => false).then((ready) => {
        if (!ready && playing === session) stop();
        return ready;
      });
      return session.ready;
    } catch {
      if (playing?.context === context) stop();
      else if (context && context.state !== 'closed') void context.close().catch(() => {});
    }
    return false;
  }

  function stop() {
    const session = playing;
    if (!session) return;
    playing = null;
    window.clearTimeout(session.timer);

    const { context, volume } = session;
    const close = () => {
      if (context.state !== 'closed') void context.close().catch(() => {});
    };
    if (context.state === 'running') {
      const time = context.currentTime;
      volume.gain.setValueAtTime(volume.gain.value, time);
      volume.gain.linearRampToValueAtTime(0, time + .055);
      window.setTimeout(close, 65);
    } else {
      close();
    }
  }

  async function toggleMusic() {
    if (!playing) return start();
    stop();
    return false;
  }

  function cue(name) {
    const session = playing;
    if (!session || session.context.state !== 'running' || !Object.hasOwn(cues, name)) return;
    const time = session.context.currentTime;
    if (time - session.lastCue < .12) return;
    session.lastCue = time;
    for (const [offset, note, strength, decay] of cues[name]) {
      chime(session, note, time + .018 + offset, strength, decay);
    }
  }

  return { start, stop, toggleMusic, cue };
}
