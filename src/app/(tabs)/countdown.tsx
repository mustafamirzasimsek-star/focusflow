import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AppState, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChronoHourglassIcon, EditPixelIcon, PlusPixelIcon, TrashPixelIcon } from '@/components/icons/RetroIcons';
import { CountdownCalendar } from '@/components/countdown/CountdownCalendar';
import { BevelButton } from '@/components/ui/BevelBox';
import { MotionReveal } from '@/components/ui/MotionReveal';
import { useI18n } from '@/i18n/useI18n';
import { useAppTheme } from '@/theme/ThemeContext';
import { FONTS, NUMERIC_TEXT_STYLE, THEME_SHADOWS, type Palette } from '@/theme/tokens';
import {
  clockFieldsFor, countdownMinuteParts, COUNTDOWN_KINDS, dateShortcut, minuteTargetMs, readCountdowns, sortCountdowns, to24Hour,
  type ClockFields, type CountdownEvent, type CountdownKind,
} from '@/utils/countdown';

const STORAGE_KEY = '@butino/countdowns_v1';
type Draft = { id?: string; title: string; kind: CountdownKind; clock: ClockFields };
type TimeField = 'hour' | 'minute';
const timeOrder: readonly TimeField[] = ['hour', 'minute'];
const kindNames: Record<CountdownKind, [string, string]> = {
  exam: ['Sınav', 'Exam'], deadline: ['Teslim', 'Deadline'], event: ['Etkinlik', 'Event'], other: ['Diğer', 'Other'],
};
const names: Record<TimeField, [string, string]> = { hour: ['Saat', 'Hour'], minute: ['Dakika', 'Minute'] };
function to12(hour: string): string {
  return /^(?:[01]?\d|2[0-3])$/.test(hour) ? String(Number(hour) % 12 || 12).padStart(2, '0') : '';
}
const panel = (p: Palette) => ({ backgroundColor: p.surface, borderColor: p.borderSubtle });

function useDeviceClock(active: boolean) {
  const [now, setNow] = useState(() => Math.floor(Date.now() / 1000) * 1000);
  useEffect(() => {
    if (!active) return;
    const refresh = () => setNow(Math.floor(Date.now() / 1000) * 1000);
    const interval = setInterval(refresh, 250);
    // Use the OS clock again on return from a suspended page or app.
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', refresh);
    }
    return () => {
      clearInterval(interval);
      subscription.remove();
      if (Platform.OS === 'web' && typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', refresh);
      }
    };
  }, [active]);
  // Sample frequently to avoid interval drift, but render only when the second changes.
  return now;
}

function TimerFace({ targetMs, compact, active }: { targetMs: number; compact: boolean; active: boolean }) {
  const now = useDeviceClock(active);
  const { palette: p } = useAppTheme();
  const { t } = useI18n();
  const values = countdownMinuteParts(targetMs, now);
  const units = [
    ['days', t('Gün', 'Days')], ['hours', t('Saat', 'Hours')],
    ['minutes', t('Dakika', 'Minutes')],
  ] as const;
  return (
    <>
      <View style={styles.digits}>
        {units.map(([unit, label]) => {
          const number = String(values[unit]).padStart(2, '0');
          return (
            <View key={unit} style={[styles.digitPad, { backgroundColor: p.bgSecondary, borderColor: p.borderSubtle }]}>
              <Text adjustsFontSizeToFit minimumFontScale={0.38} numberOfLines={1} testID={`countdown-${unit}`}
                style={[styles.number, NUMERIC_TEXT_STYLE, { color: unit === 'days' ? p.brand.primary : p.ink,
                  fontSize: number.length > 4 ? (compact ? 15 : 24) : number.length > 3 ? (compact ? 20 : 30) : (compact ? 27 : 39), fontFamily: FONTS.numericBold }]}>
                {number}
              </Text>
              <Text style={[styles.unit, { color: p.inkMuted }]}>{label}</Text>
            </View>
          );
        })}
      </View>
      {values.ended && <Text testID="countdown-ended" accessibilityLiveRegion="polite" style={[styles.note, { color: p.success }]}>
        {t('Hedef zamana ulaşıldı.', 'Target time reached.')}
      </Text>}
    </>
  );
}

type ActionProps = { label: string; busy?: boolean; pendingWidth?: number; onPress: () => void; primary?: boolean; disabled?: boolean; icon?: 'add' | 'edit' | 'delete' };
function Action({ label, onPress, primary, disabled, icon, busy, pendingWidth }: ActionProps) {
  const { palette: p } = useAppTheme();
  const color = primary ? p.brand.onPrimary : icon === 'delete' ? p.danger : p.ink;
  return (
    <BevelButton accessibilityRole="button" accessibilityState={{ disabled: !!disabled, busy: !!busy }} aria-busy={!!busy} disabled={disabled}
      onPress={onPress} variant={primary ? 'raised' : 'flat'}
      backgroundColor={primary ? p.brand.primary : p.surface}
      pressedBackgroundColor={primary ? p.brand.primaryPressed : p.surfacePressed}
      style={[styles.actionFrame, disabled && styles.actionDisabled, pendingWidth ? { minWidth: pendingWidth } : null]}
      contentStyle={styles.action}>
      {icon === 'add' && <PlusPixelIcon size={15} color={color} />}
      {icon === 'edit' && <EditPixelIcon size={15} color={color} />}
      {icon === 'delete' && <TrashPixelIcon size={15} color={color} />}
      <Text style={[styles.actionText, { color }]}>{label}</Text>
    </BevelButton>
  );
}

export default function CountdownScreen({ isActive = true }: { isActive?: boolean }) {
  const { palette: p } = useAppTheme();
  const { lang, t } = useI18n();
  const { width } = useWindowDimensions();
  const [events, setEvents] = useState<CountdownEvent[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [reload, setReload] = useState(0);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<'saved' | 'deleted' | null>(null);
  const titleField = useRef<React.ComponentRef<typeof TextInput>>(null);
  const busy = useRef(false);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [is12h, setIs12h] = useState(false);
  const [period, setPeriod] = useState<'AM' | 'PM'>('AM');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [error, setError] = useState<'title' | 'date' | 'past' | 'storage' | null>(null);
  const [sortTime, setSortTime] = useState(Date.now);

  useEffect(() => {
    let alive = true;
    void AsyncStorage.getItem(STORAGE_KEY).then((raw) => {
      const decoded = readCountdowns(raw);
      if (alive) { setEvents(decoded); setLoaded(true); setLoadError(false); }
    }).catch(() => {
      if (alive) { setLoaded(true); setLoadError(true); }
    });
    return () => { alive = false; };
  }, [reload]);
  useEffect(() => {
    const next = events.reduce((earliest, item) => item.targetMs > sortTime ? Math.min(earliest, item.targetMs) : earliest, Infinity);
    if (!Number.isFinite(next)) return;
    const timeout = setTimeout(() => setSortTime(Date.now()), Math.min(60000, Math.max(60, next - Date.now())));
    const appState = AppState.addEventListener('change', (state) => {
      if (state === 'active') setSortTime(Date.now());
    });
    const resume = () => { if (!document.hidden) setSortTime(Date.now()); };
    if (Platform.OS === 'web' && typeof document !== 'undefined') document.addEventListener('visibilitychange', resume);
    return () => {
      clearTimeout(timeout);
      appState.remove();
      if (Platform.OS === 'web' && typeof document !== 'undefined') document.removeEventListener('visibilitychange', resume);
    };
  }, [events, sortTime]);

  const ordered = useMemo(() => sortCountdowns(events, sortTime), [events, sortTime]);
  const active = events.find((item) => item.id === selectedId) ?? ordered[0];
  const fmt = (ms: number) => new Intl.DateTimeFormat(lang === 'tr' ? 'tr-TR' : 'en-GB', {
    day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: is12h,
  }).format(ms);

  const openNew = () => {
    setFeedback(null);
    setError(null);
    setDeleteId(null);
    setPeriod('AM');
    setDraft({ title: '', kind: 'exam', clock: { ...dateShortcut(Date.now(), 1), hour: '09', minute: '00', second: '00' } });
  };
  const openEdit = (item: CountdownEvent) => {
    setFeedback(null);
    setError(null);
    setDeleteId(null);
    const clock = clockFieldsFor(item.targetMs);
    setPeriod(Number(clock.hour) >= 12 ? 'PM' : 'AM');
    setDraft({ id: item.id, title: item.title, kind: item.kind, clock: is12h ? { ...clock, hour: to12(clock.hour) } : clock });
  };
  const cancel = () => { setDraft(null); setError(null); };
  const changeFormat = (use12h: boolean) => {
    if (use12h === is12h || !draft) return;
    if (use12h) setPeriod(Number(draft.clock.hour) >= 12 ? 'PM' : 'AM');
    const hour = use12h ? to12(draft.clock.hour) : to24Hour(draft.clock.hour, period) ?? '';
    setError(null);
    setDraft({ ...draft, clock: { ...draft.clock, hour } });
    setIs12h(use12h);
  };

  const persist = async (next: CountdownEvent[], after: () => void) => {
    if (busy.current || loadError) return;
    busy.current = true;
    setSaving(true);
    setError(null);
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      setEvents(next);
      setSortTime(Date.now());
      after();
    } catch {
      setError('storage');
    } finally {
      busy.current = false;
      setSaving(false);
    }
  };
  const save = () => {
    if (!draft) return;
    const title = draft.title.trim();
    if (!title) { setError('title'); titleField.current?.focus(); return; }
    const before = events.find((it) => it.id === draft.id)?.targetMs;
    const hour = is12h ? to24Hour(draft.clock.hour, period) : draft.clock.hour;
    const targetMs = hour === null ? null : minuteTargetMs({ ...draft.clock, hour }, before);
    if (targetMs === null) { setError('date'); return; }
    if (targetMs <= Date.now() && before !== targetMs) { setError('past'); return; }
    const id = draft.id ?? globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const item: CountdownEvent = { id, title, kind: draft.kind, targetMs };
    void persist([...events.filter((it) => it.id !== id), item], () => { setSelectedId(id); setDraft(null); setFeedback('saved'); });
  };
  const showError = error === 'title' ? t('Önce geri sayımına bir ad ver.', 'Give your countdown a name first.')
    : error === 'date' ? t('Geçerli bir tarih ve saat gir.', 'Enter a valid date and time.')
    : error === 'past' ? t('Gelecekte bir tarih ve saat seç.', 'Choose a date and time in the future.')
    : error === 'storage' ? t('Değişiklik kaydedilemedi. Tekrar dene.', 'The change could not be saved. Please try again.') : null;
  const toggleChip = (label: string, chosen: boolean, onPress: () => void) => (
    <Pressable key={label} accessibilityRole="button" accessibilityState={{ selected: chosen }} aria-pressed={chosen}
      disabled={saving} onPress={onPress}
      style={({ pressed }) => [styles.formatChip, {
        borderColor: chosen ? p.brand.primaryBorder : p.borderSubtle,
        backgroundColor: chosen ? p.brand.primarySoft : pressed ? p.surfacePressed : p.surface,
      }]}>
      <Text style={[styles.actionText, { color: chosen ? p.brand.primary : p.ink }]}>{label}</Text>
    </Pressable>
  );
  const renderFields = (order: readonly TimeField[]) => (
    <View style={styles.fields}>
      {order.map((key) => (
        <View key={key} style={styles.field}>
          <Text style={[styles.fieldLabel, { color: p.inkMuted }]}>{t(...names[key])}</Text>
          <TextInput testID={`countdown-input-${key}`} accessibilityLabel={t(...names[key])}
            value={draft?.clock[key] ?? ''} maxLength={2}
            editable={!saving} inputMode="numeric" keyboardType="number-pad" selectTextOnFocus
            onChangeText={(value) => { setError(null); setDraft((old) => old && ({ ...old, clock: { ...old.clock, [key]: value.replace(/\D/g, '') } })); }}
            placeholder={key === 'hour' ? '09' : '00'} placeholderTextColor={p.inkMuted}
            style={[styles.input, styles.timeInput, NUMERIC_TEXT_STYLE, { color: p.ink, fontFamily: FONTS.numericBold, ...panel(p) }]} />
        </View>
      ))}
    </View>
  );

  return (
    <SafeAreaView edges={['top']} style={[styles.safe, { backgroundColor: p.bg }]}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.scroll}>
        <View style={[styles.top, { borderBottomColor: p.borderSubtle }]}>
          {draft ? <Pressable accessibilityRole="button" accessibilityLabel={t('Düzenleyiciyi kapat', 'Close editor')}
            onPress={cancel} disabled={saving}
            style={({ pressed }) => [styles.back, panel(p), pressed && { backgroundColor: p.surfaceInteractive }]}>
            <Text style={[styles.backText, { color: p.ink }]}>‹</Text>
          </Pressable> : <View style={[styles.back, panel(p)]}>
            <ChronoHourglassIcon size={21} primaryColor={p.brand.primary} accentColor={p.brand.primary} running={false} />
          </View>}
          <Text style={[styles.kicker, { color: p.inkMuted, flex: 1 }]}>BUTINO / {width <= 350 ? t('ZAMAN', 'TIME') : t('ZAMAN MODÜLÜ', 'TIME MODULE')}</Text>
          <View style={[styles.status, { backgroundColor: p.success }]} />
          <Text style={[styles.small, { color: p.inkMuted }]}>{t('Çevrimdışı', 'Offline')}</Text>
        </View>

        <View style={styles.titleBlock}>
          <View style={styles.titleCopy}>
            <Text accessibilityRole="header" style={[styles.title, { color: p.ink }, width <= 350 && { fontSize: 30, lineHeight: 37 }]}>{draft ? t(draft.id ? 'Geri sayımı düzenle' : 'Yeni geri sayım', draft.id ? 'Edit countdown' : 'New countdown') : t('Geri Sayım', 'Countdowns')}</Text>
            <Text style={[styles.note, { color: p.inkMuted }]}>{draft ? t('Tarih ve saat, cihazının yerel saatine göre kaydedilir.', 'Date and time use your device’s local time zone.') : t('Sınav, teslim ya da beklediğin herhangi bir an.', 'An exam, a deadline, or any moment you’re looking forward to.')}</Text>
          </View>
          {!draft && loaded && !loadError && active && <Action label={t('Yeni ekle', 'Add new')} icon="add" primary onPress={openNew} />}
        </View>

        {feedback && !draft && <MotionReveal duration={155} travel={4} style={[styles.feedback, { backgroundColor: p.successSoft, borderColor: p.borderSubtle }]}>
          <Text accessibilityRole="status" accessibilityLiveRegion="polite" style={[styles.actionText, { color: p.success }]}>
            {feedback === 'saved' ? t('Geri sayım kaydedildi.', 'Countdown saved.') : t('Geri sayım silindi.', 'Countdown deleted.')}
          </Text>
        </MotionReveal>}
        {!loaded ? <Text style={[styles.note, { color: p.inkMuted }]}>{t('Geri sayımlar açılıyor…', 'Loading countdowns…')}</Text>
          : loadError ? <View style={styles.state}>
            <Text accessibilityRole="alert" style={[styles.note, { color: p.danger }]}>{t('Kayıtlar açılamadı. Var olan verilerine dokunulmadı.', 'Could not open countdowns. Your existing data was not changed.')}</Text>
            <Action label={t('Tekrar dene', 'Try again')} onPress={() => setReload((n) => n + 1)} />
          </View> : draft ? (
            <MotionReveal key={draft.id ?? 'new'} style={[styles.form, panel(p)]}>
              <Text style={[styles.fieldLabel, { color: p.inkMuted }]}>{t('Etkinliğin adı', 'Event name')}</Text>
              <TextInput ref={titleField} aria-invalid={error === 'title'} testID="countdown-input-title" accessibilityLabel={t('Etkinliğin adı', 'Event name')}
                value={draft.title} maxLength={64} editable={!saving}
                placeholder={t('Örn. Matematik finali', 'E.g. Maths final')} placeholderTextColor={p.inkMuted}
                onChangeText={(title) => { setError(null); setDraft((old) => old && ({ ...old, title })); }}
                style={[styles.input, panel(p), { color: p.ink, fontFamily: FONTS.ui }]} />
              {error === 'title' && <Text accessibilityRole="alert" style={[styles.note, { color: p.danger }]}>{showError}</Text>}
              <Text style={[styles.fieldLabel, { color: p.inkMuted }]}>{t('Etkinlik türü', 'Event type')}</Text>
              <View style={styles.wrap}>
                {COUNTDOWN_KINDS.map((kind) => {
                  const chosen = kind === draft.kind;
                  return <Pressable key={kind} accessibilityRole="button" accessibilityState={{ selected: chosen }} aria-pressed={chosen} disabled={saving}
                    style={[styles.chip, { backgroundColor: chosen ? p.brand.primarySoft : p.surface, borderColor: chosen ? p.brand.primaryBorder : p.borderSubtle }]}
                    onPress={() => setDraft((old) => old && ({ ...old, kind }))}>
                    <Text style={[styles.actionText, { color: chosen ? p.brand.primary : p.ink }]}>{t(...kindNames[kind])}</Text>
                  </Pressable>;
                })}
              </View>
              <View style={[styles.rule, { backgroundColor: p.divider }]} />
              <Text style={[styles.fieldLabel, { color: p.ink }]}>{t('Hedef tarih', 'Target date')}</Text>
              <CountdownCalendar selected={draft.clock} disabled={saving}
                onSelect={(date) => { setError(null); setDraft((old) => old && ({ ...old, clock: { ...old.clock, ...date } })); }} />
              <View style={styles.timeHeader}>
                <Text style={[styles.fieldLabel, { color: p.ink }]}>{t('Hedef saat', 'Target time')}</Text>
                <View style={styles.wrap}>
                  {toggleChip(t('24 saat', '24 hour'), !is12h, () => changeFormat(false))}
                  {toggleChip('AM/PM', is12h, () => changeFormat(true))}
                </View>
              </View>
              {renderFields(timeOrder)}
              {is12h && <View style={styles.wrap}>{(['AM', 'PM'] as const).map((value) =>
                toggleChip(value, period === value, () => { setPeriod(value); setError(null); }))}</View>}
              {showError && error !== 'title' && <Text accessibilityRole="alert" style={[styles.note, { color: p.danger }]}>{showError}</Text>}
              <View style={styles.wrap}>
                <Action label={t('Vazgeç', 'Cancel')} onPress={cancel} disabled={saving} />
                <Action label={saving ? t('Kaydediliyor…', 'Saving…') : t('Kaydet', 'Save')} primary busy={saving} pendingWidth={138} onPress={save} disabled={saving} />
              </View>
            </MotionReveal>
          ) : active ? (
            <>
              <MotionReveal key={active.id} style={[styles.hero, panel(p), THEME_SHADOWS[p.mode].card]}>
                <View style={[styles.heroRail, { backgroundColor: p.brand.primary }]} />
                <View style={styles.wrap}>
                  <View style={[styles.kindBadge, { backgroundColor: p.brand.primarySoft }]}>
                    <ChronoHourglassIcon size={15} primaryColor={p.brand.primary} accentColor={p.brand.primary} running={false} />
                    <Text style={[styles.kicker, { color: p.brand.primary }]}>{t(...kindNames[active.kind]).toLocaleUpperCase(lang === 'tr' ? 'tr-TR' : 'en-GB')}</Text>
                  </View>
                  <Text style={[styles.small, { color: p.inkMuted }]}>{fmt(active.targetMs)}</Text>
                </View>
                <Text accessibilityRole="header" style={[styles.eventTitle, { color: p.ink }]}>{active.title}</Text>
                <TimerFace targetMs={active.targetMs} compact={width < 400} active={isActive} />
                <View style={styles.wrap}>
                  <Action label={t('Düzenle', 'Edit')} icon="edit" onPress={() => openEdit(active)} disabled={saving} />
                  <Action label={t('Sil', 'Delete')} icon="delete" onPress={() => { setFeedback(null); setError(null); setDeleteId(active.id); }} disabled={saving} />
                </View>
                {deleteId === active.id && <MotionReveal duration={155} travel={5} style={[styles.confirm, { borderColor: p.borderSubtle }]}>
                  <Text style={[styles.note, { color: p.ink }]}>{t('Bu geri sayımı silmek istiyor musun?', 'Delete this countdown?')}</Text>
                  <View style={styles.wrap}>
                    <Action label={t('Vazgeç', 'Cancel')} onPress={() => { setDeleteId(null); setError(null); }} disabled={saving} />
                    <Action label={saving ? t('Siliniyor…', 'Deleting…') : t('Geri sayımı sil', 'Delete countdown')} icon="delete" disabled={saving} busy={saving} pendingWidth={156}
                      onPress={() => void persist(events.filter((it) => it.id !== deleteId), () => { setDeleteId(null); setSelectedId(null); setFeedback('deleted'); })} />
                  </View>
                  {showError && <Text accessibilityRole="alert" style={[styles.note, { color: p.danger }]}>{showError}</Text>}
                </MotionReveal>}
              </MotionReveal>
              {ordered.length > 1 && <View style={styles.state}>
                <Text style={[styles.kicker, { color: p.inkMuted }]}>{t('DİĞER GERİ SAYIMLAR', 'OTHER COUNTDOWNS')}</Text>
                {ordered.filter((item) => item.id !== active.id).map((item) => (
                  <Pressable key={item.id} accessibilityRole="button" accessibilityLabel={item.title}
                    disabled={saving} onPress={() => { setFeedback(null); setSelectedId(item.id); setDeleteId(null); setError(null); }}
                    style={({ pressed }) => [styles.row, panel(p), pressed && { backgroundColor: p.surfaceInteractive }]}>
                    <View style={[styles.rowIcon, { backgroundColor: p.bgSecondary }]}><ChronoHourglassIcon size={19} primaryColor={p.brand.primary} accentColor={p.brand.primary} running={false} /></View>
                    <View style={styles.titleCopy}>
                      <Text numberOfLines={2} style={[styles.actionText, { color: p.ink }]}>{item.title}</Text>
                      <Text style={[styles.small, { color: p.inkMuted }]}>{fmt(item.targetMs)}</Text>
                    </View>
                    <Text style={[styles.small, { color: p.inkMuted }]}>{item.targetMs <= sortTime ? t('Bitti', 'Ended') : t(...kindNames[item.kind])}</Text>
                  </Pressable>
                ))}
              </View>}
            </>
          ) : (
            <MotionReveal style={[styles.empty, panel(p)]}>
              <View style={[styles.emptyIcon, { backgroundColor: p.brand.primarySoft, borderColor: p.brand.primaryBorder }]}>
                <ChronoHourglassIcon size={33} primaryColor={p.brand.primary} accentColor={p.brand.primary} running={false} />
              </View>
              <Text style={[styles.eventTitle, { color: p.ink, textAlign: 'center' }]}>{t('Sırada ne var?', 'What’s coming up?')}</Text>
              <Text style={[styles.note, { color: p.inkMuted, textAlign: 'center', maxWidth: 300 }]}>{t('Bir ad ve hedef zaman seç. Kalan gün, saat ve dakikayı gör.', 'Give it a name and pick a time. See the days, hours, and minutes left.')}</Text>
              <Action label={t('İlk geri sayımı ekle', 'Add your first countdown')} icon="add" primary onPress={openNew} />
            </MotionReveal>
          )}
        <Text style={[styles.footer, { color: p.inkMuted }]}>{t('Cihaz saatiyle çalışır · Yalnızca bu cihazda saklanır', 'Uses your device clock · Saved only on this device')}</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { width: '100%', maxWidth: 720, alignSelf: 'center', gap: 18, paddingHorizontal: 14, paddingBottom: 28 },
  top: { minHeight: 62, flexDirection: 'row', alignItems: 'center', gap: 9, borderBottomWidth: 1 },
  back: { width: 44, height: 44, borderWidth: 1, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  backText: { fontSize: 29, fontFamily: FONTS.ui, lineHeight: 34 },
  status: { width: 6, height: 6, borderRadius: 3 },
  titleBlock: { gap: 10, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end' },
  titleCopy: { flex: 1, minWidth: 0, gap: 4 },
  title: { fontFamily: FONTS.displayBold, fontSize: 37, lineHeight: 44 },
  kicker: { fontFamily: FONTS.monoSemiBold, fontSize: 11, letterSpacing: 0.8 },
  small: { fontFamily: FONTS.ui, fontSize: 13, lineHeight: 18 },
  note: { fontFamily: FONTS.ui, fontSize: 14, lineHeight: 20 },
  eventTitle: { fontFamily: FONTS.uiBold, fontWeight: '700', fontSize: 26, lineHeight: 31 },
  hero: { borderWidth: 1, borderRadius: 15, overflow: 'hidden', padding: 12, paddingTop: 17, gap: 14 },
  heroRail: { position: 'absolute', top: 0, left: 0, right: 0, height: 3 },
  kindBadge: { borderRadius: 6, paddingHorizontal: 8, paddingVertical: 6, flexDirection: 'row', alignItems: 'center', gap: 5 },
  digits: { flexDirection: 'row', gap: 5 },
  digitPad: { flex: 1, minWidth: 0, paddingVertical: 12, paddingHorizontal: 2, minHeight: 76, borderWidth: 1, borderRadius: 8, alignItems: 'center', justifyContent: 'center', gap: 5 },
  number: { width: '100%', textAlign: 'center' },
  unit: { fontFamily: FONTS.ui, fontSize: 12, textAlign: 'center' },
  state: { gap: 10 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  actionFrame: { alignSelf: 'flex-start', borderRadius: 8 },
  actionDisabled: { opacity: 0.58 },
  action: { minHeight: 44, paddingHorizontal: 11, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  feedback: { borderWidth: 1, borderRadius: 8, paddingHorizontal: 11, paddingVertical: 8 },
  actionText: { fontFamily: FONTS.uiSemiBold, fontWeight: '600', fontSize: 14, flexShrink: 1 },
  form: { borderWidth: 1, borderRadius: 15, padding: 13, gap: 11 },
  fieldLabel: { fontFamily: FONTS.uiSemiBold, fontWeight: '600', fontSize: 14 },
  field: { flex: 1, minWidth: 0, gap: 5 },
  fields: { flexDirection: 'row', gap: 7 },
  timeHeader: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center', justifyContent: 'space-between' },
  timeInput: { fontSize: 22, minHeight: 48 },
  formatChip: { minHeight: 44, minWidth: 46, justifyContent: 'center', alignItems: 'center', borderRadius: 8, borderWidth: 1, paddingHorizontal: 9 },
  input: { minHeight: 46, borderRadius: 8, borderWidth: 1, paddingHorizontal: 9, fontSize: 16 },
  chip: { minHeight: 44, borderWidth: 1, borderRadius: 8, paddingHorizontal: 8, justifyContent: 'center' },
  rule: { height: 1 },
  confirm: { borderTopWidth: 1, paddingTop: 10, gap: 8 },
  row: { minHeight: 58, padding: 8, gap: 9, borderWidth: 1, borderRadius: 10, flexDirection: 'row', alignItems: 'center' },
  rowIcon: { width: 36, height: 36, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  empty: { minHeight: 255, borderWidth: 1, borderRadius: 15, padding: 20, alignItems: 'center', justifyContent: 'center', gap: 12 },
  emptyIcon: { width: 63, height: 63, alignItems: 'center', justifyContent: 'center', borderRadius: 13, borderWidth: 1 },
  footer: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.ui, textAlign: 'center' },
});
