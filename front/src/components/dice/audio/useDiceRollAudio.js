import { useCallback, useEffect, useRef, useState } from "react";
import { createDiceRollAudio } from "./diceRollAudio.js";

export const DICE_SOUND_STORAGE_KEY = "storyforge:dice-sound-enabled";

function readPreference() {
  try {
    return localStorage.getItem(DICE_SOUND_STORAGE_KEY) !== "false";
  } catch {
    return true;
  }
}

export function useDiceRollAudio({ isOpen, campaignId }) {
  const [soundEnabled, setSoundEnabled] = useState(readPreference);
  const audioRef = useRef(null);

  useEffect(() => {
    const audio = createDiceRollAudio();
    audioRef.current = audio;
    return () => {
      audio.dispose();
      audioRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (isOpen && soundEnabled) void audioRef.current?.prepare();
    else audioRef.current?.stop();
    return () => audioRef.current?.stop();
  }, [isOpen, soundEnabled, campaignId]);

  const startSound = useCallback((durationMs) => {
    if (isOpen && soundEnabled) void audioRef.current?.play(durationMs);
  }, [isOpen, soundEnabled]);

  const stopSound = useCallback(() => audioRef.current?.stop(), []);

  const toggleSound = useCallback(() => {
    const next = !soundEnabled;
    if (!next) audioRef.current?.stop();
    setSoundEnabled(next);
    try {
      localStorage.setItem(DICE_SOUND_STORAGE_KEY, String(next));
    } catch {
      // The toggle still works when browser storage is unavailable/full.
    }
  }, [soundEnabled]);

  return { soundEnabled, startSound, stopSound, toggleSound };
}
