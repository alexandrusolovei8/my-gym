/**
 * End-of-rest feedback. Browsers only allow audio after a user gesture, so
 * `primeAudio` must be called from a tap (e.g. completing a set).
 * iOS Safari does not support the Vibration API; there only the beep plays.
 */
let audioContext: AudioContext | undefined;

export function primeAudio(): void {
  if (typeof AudioContext === 'undefined') return;
  audioContext ??= new AudioContext();
  if (audioContext.state === 'suspended') {
    void audioContext.resume();
  }
}

export function playBeep(): void {
  if (!audioContext) return;
  // Some browsers suspend the context while the app is in the background.
  if (audioContext.state === 'suspended') void audioContext.resume();
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  oscillator.type = 'sine';
  oscillator.frequency.value = 880;
  gain.gain.setValueAtTime(0.25, audioContext.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + 0.6);
  oscillator.connect(gain).connect(audioContext.destination);
  oscillator.start();
  oscillator.stop(audioContext.currentTime + 0.6);
}

export function vibrate(): void {
  if (typeof navigator.vibrate === 'function') {
    navigator.vibrate([200, 100, 200]);
  }
}
