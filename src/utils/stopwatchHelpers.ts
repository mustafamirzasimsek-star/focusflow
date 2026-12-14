export interface StopwatchLap {
  id: number;
  totalMs: number;
  splitMs: number;
}

const MIN_FOCUS_SAVE_MS = 10_000;
const MS_PER_MINUTE = 60_000;

/**
 * Milisaniye cinsinden kronometre süresini sabit genişlikli "MM:SS.cc"
 * (1 saat ve üzerinde "H:MM:SS.cc") biçimine dönüştürür.
 */
export function formatStopwatchMs(ms: number): string {
  const safeMs = Number.isFinite(ms) ? Math.max(0, Math.floor(ms)) : 0;
  const centiseconds = Math.floor((safeMs % 1000) / 10);
  const totalSeconds = Math.floor(safeMs / 1000);
  const seconds = totalSeconds % 60;
  const totalMinutes = Math.floor(totalSeconds / 60);

  const cc = centiseconds.toString().padStart(2, '0');
  const ss = seconds.toString().padStart(2, '0');

  if (totalMinutes >= 60) {
    const hours = Math.floor(totalMinutes / 60);
    const mm = (totalMinutes % 60).toString().padStart(2, '0');
    return `${hours}:${mm}:${ss}.${cc}`;
  }

  const mm = totalMinutes.toString().padStart(2, '0');
  return `${mm}:${ss}.${cc}`;
}

/**
 * Geçen kronometre süresini odak istatistiğine kaydedilecek dakika değerine çevirir.
 * 10 saniyeden kısa oturumlar kaydedilmez (0); 10–59 sn arası 1 dk olarak kaydedilir.
 */
export function elapsedMsToFocusMinutes(ms: number): number {
  if (!Number.isFinite(ms) || ms < MIN_FOCUS_SAVE_MS) {
    return 0;
  }
  if (ms < MS_PER_MINUTE) {
    return 1;
  }
  return Math.max(1, Math.round(ms / MS_PER_MINUTE));
}

/**
 * En az 2 tur varsa en hızlı (minimum splitMs) ve en yavaş (maksimum splitMs)
 * tur kimliklerini döndürür. Tüm turlar eşitse null döner.
 */
export function findExtremeLapIds(laps: StopwatchLap[]): {
  fastestId: number | null;
  slowestId: number | null;
} {
  if (laps.length < 2) {
    return { fastestId: null, slowestId: null };
  }

  let fastest = laps[0];
  let slowest = laps[0];

  for (let i = 1; i < laps.length; i += 1) {
    const lap = laps[i];
    if (lap.splitMs < fastest.splitMs) {
      fastest = lap;
    }
    if (lap.splitMs > slowest.splitMs) {
      slowest = lap;
    }
  }

  if (fastest.splitMs === slowest.splitMs) {
    return { fastestId: null, slowestId: null };
  }

  return {
    fastestId: fastest.id,
    slowestId: slowest.id,
  };
}
