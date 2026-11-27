import type { PomodoroPhase, PomodoroPreset } from '../types/todo';

export const POMODORO_CYCLE_LENGTH = 4;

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
 * Seçili faz ve önayara göre toplam saniye süresini döndürür.
 */
export function getPhaseDurationSeconds(phase: PomodoroPhase, preset: PomodoroPreset): number {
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
