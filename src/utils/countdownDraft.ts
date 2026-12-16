import { COUNTDOWN_KINDS, type CountdownEvent, type CountdownKind, type ClockFields } from './countdown.ts';

export const COUNTDOWN_EDITOR_KEY = '@butino/countdown_editor_v1';
export type CountdownDraft = { id?: string; title: string; kind: CountdownKind; clock: ClockFields };
export type CountdownEditorState = {
  draft: CountdownDraft | null;
  is12h: boolean;
  period: 'AM' | 'PM';
  pending?: CountdownEvent;
};

const blank: CountdownEditorState = { draft: null, is12h: false, period: 'AM' };

export function restoreCountdownEditor(raw: string | null, saved: readonly CountdownEvent[]): CountdownEditorState {
  if (raw === null) return blank;
  try {
    const value = JSON.parse(raw) as CountdownEditorState;
    if (!value || typeof value.is12h !== 'boolean' || (value.period !== 'AM' && value.period !== 'PM')) return blank;
    const { draft, is12h, period, pending } = value;
    if (!draft || typeof draft.title !== 'string' || draft.title.length > 64 || !COUNTDOWN_KINDS.includes(draft.kind)) {
      return { draft: null, is12h, period };
    }
    if (draft.id !== undefined && typeof draft.id !== 'string') return { draft: null, is12h, period };
    if (!draft.clock || !(['year','month','day','hour','minute','second'] as const).every((key) => {
      const field = draft.clock[key];
      return typeof field === 'string' && (key === 'year' ? /^\d{0,4}$/ : /^\d{0,2}$/).test(field);
    })) return { draft: null, is12h, period };
    // A crash between saving the event and closing the editor must not revive a saved draft.
    const committed = pending && saved.some((event) =>
      event.id === pending.id && event.title === pending.title &&
      event.kind === pending.kind && event.targetMs === pending.targetMs);
    if (committed) return { draft: null, is12h, period };
    if (draft.id && !saved.some((event) => event.id === draft.id)) {
      const { title, kind, clock } = draft;
      return { draft: { title, kind, clock }, is12h, period };
    }
    return { draft, is12h, period };
  } catch {
    return blank;
  }
}

export function createCountdownEditorWriter(write: (snapshot: string) => Promise<void>) {
  let tail = Promise.resolve();
  let lastSaved: string | undefined;
  return (state: CountdownEditorState) => {
    const snapshot = JSON.stringify(state);
    const task = tail.then(async () => {
      if (snapshot === lastSaved) return;
      await write(snapshot);
      lastSaved = snapshot;
    });
    // An I/O failure keeps future writes possible; the caller still sees the failure.
    tail = task.catch(() => {});
    return task;
  };
}
