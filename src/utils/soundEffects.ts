import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';

export type SoundEffectKey = 'click' | 'complete' | 'pomodoroDone';

const SOUND_SOURCES: Record<SoundEffectKey, number> = {
  click: require('../../assets/sounds/click.wav'),
  complete: require('../../assets/sounds/complete.wav'),
  pomodoroDone: require('../../assets/sounds/pomodoro_done.wav'),
};

const playerPool: Partial<Record<SoundEffectKey, AudioPlayer>> = {};
let audioConfigured = false;

async function ensureAudioConfigured() {
  if (audioConfigured) return;
  audioConfigured = true;
  try {
    await setAudioModeAsync({
      playsInSilentMode: false,
      interruptionMode: 'mixWithOthers',
    });
  } catch {
    // Web veya ses modu desteklemeyen ortamlarda sessizce devam et
  }
}

function getOrCreatePlayer(key: SoundEffectKey): AudioPlayer | null {
  try {
    const existing = playerPool[key];
    if (existing) return existing;
    const created = createAudioPlayer(SOUND_SOURCES[key]);
    playerPool[key] = created;
    return created;
  } catch {
    return null;
  }
}

/**
 * Ayar açıksa seçilen retro ses efektini sıfırdan çalar; web/cihaz hatalarında akışı kesmez.
 */
export async function playSoundEffect(key: SoundEffectKey, enabled: boolean): Promise<void> {
  if (!enabled) return;
  try {
    await ensureAudioConfigured();
    const player = getOrCreatePlayer(key);
    if (!player) return;
    await player.seekTo(0);
    player.play();
  } catch {
    // Tarayıcı autoplay kısıtı veya cihaz ses hatasında sessizce geç
  }
}

export function releaseSoundEffects(): void {
  for (const key of Object.keys(playerPool) as SoundEffectKey[]) {
    try {
      playerPool[key]?.release();
    } catch {
      // Yoksay
    }
    delete playerPool[key];
  }
}
