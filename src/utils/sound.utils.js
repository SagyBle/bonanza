import cachingSound from "../assets/sounds/caching.mp3";
import sheepSound from "../assets/sounds/sheep.mp3";
import policeSound from "../assets/sounds/police.mp3";
import kissesSound from "../assets/sounds/kisses.mp3";
import ringSound from "../assets/sounds/ring.mp3";
import clockTickingSound from "../assets/sounds/clockticking.mp3";
import vineBoomSound from "../assets/sounds/vine-boom.mp3";
import fahSound from "../assets/sounds/fah.mp3";

const SOUND_SRC = {
  caching: cachingSound,
  sheep: sheepSound,
  police: policeSound,
  kisses: kissesSound,
  ring: ringSound,
  ticking: clockTickingSound,
  vineBoom: vineBoomSound,
  fah: fahSound,
};

const audioByName = {};
let soundEnabled = true;

function getAudio(name) {
  if (!SOUND_SRC[name]) {
    console.warn("Unknown sound:", name);
    return null;
  }

  if (!audioByName[name]) {
    const audio = new Audio(SOUND_SRC[name]);
    audio.preload = "auto";
    audioByName[name] = audio;
  }

  return audioByName[name];
}

export function preloadSounds() {
  Object.keys(SOUND_SRC).forEach((name) => {
    getAudio(name);
  });
}

export function setSoundEnabled(enabled) {
  soundEnabled = Boolean(enabled);
  if (!soundEnabled) {
    stopAllSounds();
  }
}

export function isSoundEnabled() {
  return soundEnabled;
}

export function playSound(name, { loop = false } = {}) {
  if (!soundEnabled) return Promise.resolve();

  const audio = getAudio(name);
  if (!audio) return Promise.resolve();

  audio.loop = loop;
  audio.currentTime = 0;

  return audio.play().catch((error) => {
    console.warn("Sound play failed:", name, error);
  });
}

export function stopSound(name) {
  const audio = audioByName[name];
  if (!audio) return;

  audio.pause();
  audio.currentTime = 0;
  audio.loop = false;
}

export function stopAllSounds() {
  Object.keys(audioByName).forEach(stopSound);
}

export function playEntrySound(entries) {
  if (entries < 4) {
    return playSound("caching");
  }
  if (entries === 4) {
    return playSound("sheep");
  }
  if (entries >= 6) {
    return playSound("fah");
  }
  return playSound("police");
}
