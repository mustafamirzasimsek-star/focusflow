export const MASCOT_OPTIONS = [
  { id: 'buti', name: { tr: 'Buti', en: 'Buti' }, description: { tr: 'Orijinal robot', en: 'The original robot' } },
  { id: 'luma', name: { tr: 'Luma', en: 'Luma' }, description: { tr: 'Işık tilkisi', en: 'A little fox' } },
  { id: 'miso', name: { tr: 'Miso', en: 'Miso' }, description: { tr: 'Minik filiz', en: 'A tiny sprout' } },
  { id: 'orbit', name: { tr: 'Orbit', en: 'Orbit' }, description: { tr: 'Cep gezegeni', en: 'A pocket planet' } },
] as const;

export type MascotId = typeof MASCOT_OPTIONS[number]['id'];
export const MASCOT_STORAGE_KEY = '@butino/mascot_v1';

export function parseMascotId(value: unknown): MascotId | null {
  return MASCOT_OPTIONS.find(option => option.id === value)?.id ?? null;
}

export function needsFirstMascot(completedOnboarding: boolean, mascot: MascotId | null): boolean {
  return !completedOnboarding && mascot === null;
}
