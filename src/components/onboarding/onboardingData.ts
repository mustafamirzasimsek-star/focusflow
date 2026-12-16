import type { AppLanguage } from '@/i18n/core';

export type OnboardingSceneId =
  | 'welcome'
  | 'tasks'
  | 'focus'
  | 'breaks'
  | 'progress'
  | 'finish'
  | 'dates'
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
    id: 'tasks',
    eyebrow: '01 / LİSTE',
    title: 'Merhaba, ben Buti!',
    description: 'Aklındaki işleri Liste’ye ekle. Hazır olduğunda ilk işini seç.',
    primaryLabel: 'Devam et',
    mascotAccessibilityLabel: 'Buti maskotu görev kartını gösteriyor',
  },
  {
    id: 'focus',
    eyebrow: '02 / ODAK',
    title: 'Bir işe zaman ayır.',
    description: 'Bir görev seç ve Pomodoro’yu başlat. Molaya ne zaman geçeceğine sen karar ver.',
    primaryLabel: 'Devam et',
    mascotAccessibilityLabel: 'Buti maskotu odak sayacını gösteriyor',
  },
  {
    id: 'dates',
    eyebrow: '03 / GERİ SAYIM',
    title: 'Önemli tarihleri takip et.',
    description: 'Sınav, teslim veya etkinlik ekle. Kalan süreyi Geri Sayım’da gör.',
    primaryLabel: 'Devam et',
    mascotAccessibilityLabel: 'Buti maskotu geri sayım kartını gösteriyor',
  },
  {
    id: 'launch',
    eyebrow: 'HAZIR',
    title: 'İlk adımını seç.',
    description: 'Liste’ye ilk görevini ekle ya da Odak’ı aç. Hesap oluşturmadan başlayabilirsin.',
    primaryLabel: 'Başlayalım',
    mascotAccessibilityLabel: 'Buti maskotu başlamaya hazır',
  },
];

export const ONBOARDING_SCENES_EN: OnboardingScene[] = [
  {
    id: 'tasks',
    eyebrow: '01 / TASKS',
    title: 'Hi, I’m Buti!',
    description: 'Add what’s on your mind to Tasks. Pick your first task when you’re ready.',
    primaryLabel: 'Continue',
    mascotAccessibilityLabel: 'Buti mascot pointing to a task card',
  },
  {
    id: 'focus',
    eyebrow: '02 / FOCUS',
    title: 'Make time for one thing.',
    description: 'Pick a task and start a Pomodoro. Take your break when you’re ready.',
    primaryLabel: 'Continue',
    mascotAccessibilityLabel: 'Buti mascot showing the focus timer',
  },
  {
    id: 'dates',
    eyebrow: '03 / COUNTDOWNS',
    title: 'Keep important dates in sight.',
    description: 'Add an exam, deadline, or event. See how much time is left in Countdowns.',
    primaryLabel: 'Continue',
    mascotAccessibilityLabel: 'Buti mascot showing the countdown card',
  },
  {
    id: 'launch',
    eyebrow: 'READY',
    title: 'Pick your first step.',
    description: 'Add a task or open Focus. You can start without an account.',
    primaryLabel: "Let's get started",
    mascotAccessibilityLabel: 'Buti mascot ready to begin',
  },
];

export const ONBOARDING_SCENES = ONBOARDING_SCENES_TR;

export function getOnboardingScenes(lang: AppLanguage): OnboardingScene[] {
  return lang === 'en' ? ONBOARDING_SCENES_EN : ONBOARDING_SCENES_TR;
}
