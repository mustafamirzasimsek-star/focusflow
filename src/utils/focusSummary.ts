/** Sum a fixed window of local calendar dates, not every entry still on disk. */
export function sumRecentFocusMinutes(history: Readonly<Record<string, { minutes: number }>>, now: Date, days = 14): number {
  const day = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12);
  let minutes = 0;
  for (let i = 0; i < days; i++) {
    const key = [day.getFullYear(), String(day.getMonth() + 1).padStart(2, '0'), String(day.getDate()).padStart(2, '0')].join('-');
    const value = history[key]?.minutes;
    if (Number.isFinite(value) && value > 0) minutes += Math.round(value);
    day.setDate(day.getDate() - 1);
  }
  return minutes;
}
