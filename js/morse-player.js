const FREQUENCY = 650;
const VOLUME = 0.18;
const FADE = 0.004; // 音の切り替わりで「プツッ」と鳴るのを防ぐ

export function createMorsePlayer({
  timeline,
  onMark,
  onEnd,
  createContext = () => new AudioContext(),
}) {
  let context = null;
  let tone = null;
  let timers = [];
  let playing = false;

  // 音が使えない環境でも遊べるよう、失敗したらランプと記号だけで続ける
  function startTone() {
    try {
      context ??= createContext();
      context.resume().catch(() => {});
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.frequency.value = FREQUENCY;
      gain.gain.value = 0;
      oscillator.connect(gain).connect(context.destination);
      oscillator.start();
      return { oscillator, gain };
    } catch {
      return null;
    }
  }

  const setVolume = (volume) => tone?.gain.gain.setTargetAtTime(volume, context.currentTime, FADE);

  function turnOff() {
    setVolume(0);
    onMark(null);
  }

  function stop() {
    if (!playing) return;
    playing = false;
    timers.forEach(clearTimeout);
    timers = [];
    turnOff();
    tone?.oscillator.stop(context.currentTime + FADE * 5);
    tone = null;
    onEnd();
  }

  function play() {
    if (playing) return;
    playing = true;
    tone = startTone();
    for (const mark of timeline.marks) {
      timers.push(
        setTimeout(() => { setVolume(VOLUME); onMark(mark); }, mark.start),
        setTimeout(turnOff, mark.start + mark.duration),
      );
    }
    timers.push(setTimeout(stop, timeline.total));
  }

  return { get playing() { return playing; }, play, stop };
}
