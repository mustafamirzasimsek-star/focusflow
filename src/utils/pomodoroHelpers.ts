import type { PomodoroPhase, PomodoroPreset } from '../types/todo';

export const POMODORO_CYCLE_LENGTH = 4;
export const MIN_CUSTOM_MINUTES = 1;
export const MAX_CUSTOM_MINUTES = 180;

/**
 * Kullanıcının girdiği özel süreyi (1–180 dk tam sayı) doğrular ve üst sınıra sabitler.
 * Boş, sayısal olmayan veya 1'den küçük girdiler için null döndürür.
 */
export function clampCustomMinutes(raw: number | string): number | null {
  if (typeof raw === 'number') {
    if (!Number.isFinite(raw)) return null;
    const rounded = Math.round(raw);
    if (rounded < MIN_CUSTOM_MINUTES) return null;
    return Math.min(MAX_CUSTOM_MINUTES, rounded);
  }

  const trimmed = raw.trim();
  if (!trimmed || !/^\d+$/.test(trimmed)) return null;
  const parsed = Number.parseInt(trimmed, 10);
  if (!Number.isFinite(parsed) || parsed < MIN_CUSTOM_MINUTES) return null;
  return Math.min(MAX_CUSTOM_MINUTES, parsed);
}

/**
 * Saniyeyi sabit genişlikli "MM:SS" dijital saat biçimine çevirir.
 */
export function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
}

/**
 * Bitiş zaman damgasına göre kalan saniyeyi kayma olmadan hesaplar.
 */
export function computeRemainingSeconds(endTimestamp: number, now: number = Date.now()): number {
  if (endTimestamp <= now) return 0;
  return Math.ceil((endTimestamp - now) / 1000);
}

/**
 * Seçili faz, önayar ve varsa özel dakikaya göre toplam saniye süresini döndürür.
 */
export function getPhaseDurationSeconds(
  phase: PomodoroPhase,
  preset: PomodoroPreset,
  customMinutes?: number | null
): number {
  if (customMinutes != null) {
    const clamped = clampCustomMinutes(customMinutes);
    if (clamped !== null) return clamped * 60;
  }
  if (phase === 'odak') return preset.focusMinutes * 60;
  if (phase === 'kisa_mola') return preset.shortBreakMinutes * 60;
  return preset.longBreakMinutes * 60;
}

/**
 * 15 bloklu PS1 ilerleme çubuğunda kaç bloğun dolduğunu hesaplar.
 */
export function computePhaseProgressBlocks(
  remainingSeconds: number,
  totalSeconds: number,
  blockCount: number = 15
): number {
  if (totalSeconds <= 0) return 0;
  const elapsed = Math.max(0, totalSeconds - remainingSeconds);
  const ratio = Math.min(1, elapsed / totalSeconds);
  return Math.round(ratio * blockCount);
}

/**
 * 4 odak oturumu sonrası otomatik Uzun Mola'ya geçecek şekilde bir sonraki fazı belirler.
 */
export function getNextPomodoroPhase(
  currentPhase: PomodoroPhase,
  completedInCycle: number
): { nextPhase: PomodoroPhase; nextCycleCount: number } {
  if (currentPhase === 'odak') {
    const nextCount = completedInCycle + 1;
    if (nextCount >= POMODORO_CYCLE_LENGTH) {
      return { nextPhase: 'uzun_mola', nextCycleCount: POMODORO_CYCLE_LENGTH };
    }
    return { nextPhase: 'kisa_mola', nextCycleCount: nextCount };
  }

  if (currentPhase === 'uzun_mola') {
    return { nextPhase: 'odak', nextCycleCount: 0 };
  }

  return { nextPhase: 'odak', nextCycleCount: completedInCycle };
}

/**
 * Yerel takvim günü anahtarını (YYYY-MM-DD) üretir.
 */
export function getLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = (date.getMonth() + 1).toString().padStart(2, '0');
  const d = date.getDate().toString().padStart(2, '0');
  return `${y}-${m}-${d}`;
}
