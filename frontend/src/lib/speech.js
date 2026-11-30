// Browser speech synthesis (TTS), recognition (STT), and a confirmation chime.

export const LANG_CODES = {
  Tamil: "ta-IN",
  English: "en-IN",
  Hindi: "hi-IN",
  Malayalam: "ml-IN",
};

export function langCode(label) {
  if (!label) return "en-IN";
  if (label.toLowerCase().includes("tamil")) return "ta-IN";
  if (label.toLowerCase().includes("hindi")) return "hi-IN";
  if (label.toLowerCase().includes("malayalam")) return "ml-IN";
  return "en-IN";
}

let voicesCache = [];
function loadVoices() {
  if (typeof window === "undefined" || !window.speechSynthesis) return [];
  voicesCache = window.speechSynthesis.getVoices() || [];
  return voicesCache;
}
if (typeof window !== "undefined" && window.speechSynthesis) {
  loadVoices();
  window.speechSynthesis.onvoiceschanged = loadVoices;
}

function pickVoice(code) {
  const voices = voicesCache.length ? voicesCache : loadVoices();
  const base = code.split("-")[0];
  return (
    voices.find((v) => v.lang === code) ||
    voices.find((v) => v.lang && v.lang.startsWith(base)) ||
    null
  );
}

export function ttsSupported() {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

export function sttSupported() {
  return (
    typeof window !== "undefined" &&
    ("webkitSpeechRecognition" in window || "SpeechRecognition" in window)
  );
}

export function speak(text, code = "ta-IN", { onStart, onEnd } = {}) {
  if (!ttsSupported() || !text) {
    onEnd && onEnd();
    return () => {};
  }
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = code;
  const v = pickVoice(code);
  if (v) utter.voice = v;
  utter.rate = code.startsWith("ta") ? 0.9 : 0.98;
  utter.pitch = 1;
  utter.onstart = () => onStart && onStart();
  utter.onend = () => onEnd && onEnd();
  utter.onerror = () => onEnd && onEnd();
  window.speechSynthesis.speak(utter);
  return () => window.speechSynthesis.cancel();
}

export function stopSpeaking() {
  if (ttsSupported()) window.speechSynthesis.cancel();
}

// Short pleasant confirmation chime via WebAudio.
export function playChime() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const notes = [660, 880, 1046];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      const t = ctx.currentTime + i * 0.12;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.25, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.3);
    });
    setTimeout(() => ctx.close(), 1200);
  } catch (e) {
    /* ignore */
  }
}

export function createRecognition(code = "ta-IN") {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) return null;
  const rec = new SR();
  rec.lang = code;
  rec.interimResults = false;
  rec.maxAlternatives = 1;
  rec.continuous = false;
  return rec;
}
