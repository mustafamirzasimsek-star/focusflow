import type { AppLanguage } from '@/i18n/core';

export type OnboardingSceneId =
  | 'welcome'
  | 'tasks'
  | 'focus'
  | 'breaks'
  | 'progress'
  | 'finish'
  | 'launch';

export interface OnboardingScene {
  id: OnboardingSceneId;
  eyebrow: string;
  title: string;
  description: string;
  primaryLabel: string;
  mascotAccessibilityLabel: string;
}

export const ONBOARDING_SCENES_TR: OnboardingScene[] = [
  {
    id: 'welcome',
    eyebrow: 'BUTINO',
    title: 'Merhaba! Birlikte başlayalım.',
    description:
      'Planlarını düzenlemek ve hedeflerine odaklanmak için ihtiyacın olan her şey burada.',
    primaryLabel: 'Tanıtıma geç',
    mascotAccessibilityLabel: 'Buti maskotu el sallayarak karşılıyor',
  },
  {
    id: 'tasks',
    eyebrow: 'GÖREVLER',
    title: 'Planlarını düzenle.',
    description:
      'Görevlerini kategorilere ayır, öncelik belirle ve tek kaydırmayla tamamla.',
    primaryLabel: 'Devam et',
    mascotAccessibilityLabel: 'Buti maskotu görev kartını işaret ediyor',
  },
  {
    id: 'focus',
    eyebrow: 'ODAK SAYACI',
    title: 'Şimdi odağını topla.',
    description:
      '15, 25, 50 dk ya da kendi belirlediğin özel süreyle dikkatini işine ver.',
    primaryLabel: 'Devam et',
    mascotAccessibilityLabel: 'Buti maskotu sakin ve odaklanmış ifadeyle bekliyor',
  },
  {
    id: 'breaks',
    eyebrow: 'MOLA RİTMİ',
    title: 'Mola vermeyi unutma.',
    description:
      'Kısa ve uzun molalarla zihnini dinlendir, hazır olduğunda kaldığın yerden devam et.',
    primaryLabel: 'Devam et',
    mascotAccessibilityLabel: 'Buti maskotu gözlerini dinlendirerek mola veriyor',
  },
  {
    id: 'progress',
    eyebrow: 'İLERLEME',
    title: 'Küçük adımlar, büyük ilerlemeler.',
    description:
      'Tamamlanan görevlerini, günlük odak turlarını ve toplam süreni tek ekranda takip et.',
    primaryLabel: 'Devam et',
    mascotAccessibilityLabel: 'Buti maskotu günlük ilerlemeyi gülümseyerek kutluyor',
  },
  {
    id: 'finish',
    eyebrow: 'BAŞLANGIÇ',
    title: 'Hazırsın!',
    description: 'Şimdi kendi düzenini oluşturmaya başlayabilirsin.',
    primaryLabel: 'Devam et',
    mascotAccessibilityLabel: 'Buti maskotu başlamaya hazır olduğunu gösteriyor',
  },
  {
    id: 'launch',
    eyebrow: 'İLK ODAK TURU',
    title: 'İlk odağın seni bekliyor.',
    description: 'Bugün bitirmek istediğin bir şeyi seç. Süreyi Buti tutsun.',
    primaryLabel: 'Başlayalım',
    mascotAccessibilityLabel: 'Buti maskotu ilk odak turuna davet ediyor',
  },
];

export const ONBOARDING_SCENES_EN: OnboardingScene[] = [
  {
    id: 'welcome',
    eyebrow: 'BUTINO',
    title: "Hi! Let's get started.",
    description:
      'Everything you need to organize your plans and stay deeply focused is right here.',
    primaryLabel: 'Take the tour',
    mascotAccessibilityLabel: 'Buti mascot waving hello',
  },
  {
    id: 'tasks',
    eyebrow: 'TASKS',
    title: 'Organize your plans.',
    description:
      'Sort tasks by category, set clear priorities, and complete them with a single swipe.',
    primaryLabel: 'Continue',
    mascotAccessibilityLabel: 'Buti mascot pointing to a task card',
  },
  {
    id: 'focus',
    eyebrow: 'FOCUS TIMER',
    title: 'Find your focus.',
    description:
      'Pick 15, 25, 50 min or enter any custom duration to lock into your work.',
    primaryLabel: 'Continue',
    mascotAccessibilityLabel: 'Buti mascot calmly focused',
  },
  {
    id: 'breaks',
    eyebrow: 'BREAK RHYTHM',
    title: "Don't forget to rest.",
    description:
      'Recharge with short and long breaks, then jump right back in whenever you are ready.',
    primaryLabel: 'Continue',
    mascotAccessibilityLabel: 'Buti mascot resting eyes on a break',
  },
  {
    id: 'progress',
    eyebrow: 'PROGRESS',
    title: 'Small steps, real momentum.',
    description:
      'Track completed tasks, daily focus cycles, and total focus time in one calm view.',
    primaryLabel: 'Continue',
    mascotAccessibilityLabel: 'Buti mascot smiling at daily progress',
  },
  {
    id: 'finish',
    eyebrow: 'READY',
    title: "You're all set!",
    description: 'Start building your own calm, focused rhythm now.',
    primaryLabel: 'Continue',
    mascotAccessibilityLabel: 'Buti mascot ready to begin',
  },
  {
    id: 'launch',
    eyebrow: 'YOUR FIRST FOCUS SESSION',
    title: 'Make time to focus.',
    description: 'Pick one thing you want to finish today. Let Buti keep time.',
    primaryLabel: "Let's get started",
    mascotAccessibilityLabel: 'Buti mascot inviting you to start your first focus session',
  },
];

export const ONBOARDING_SCENES = ONBOARDING_SCENES_TR;

export function getOnboardingScenes(lang: AppLanguage): OnboardingScene[] {
  return lang === 'en' ? ONBOARDING_SCENES_EN : ONBOARDING_SCENES_TR;
}
