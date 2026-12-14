export type OnboardingSceneId =
  | 'welcome'
  | 'tasks'
  | 'focus'
  | 'breaks'
  | 'progress'
  | 'finish';

export interface OnboardingScene {
  id: OnboardingSceneId;
  eyebrow: string;
  title: string;
  description: string;
  primaryLabel: string;
  mascotAccessibilityLabel: string;
}

export const ONBOARDING_SCENES: OnboardingScene[] = [
  {
    id: 'welcome',
    eyebrow: 'BUTINO',
    title: 'Merhaba! Birlikte başlayalım.',
    description:
      'Planlarını düzenlemek ve hedeflerine odaklanmak için ihtiyacın olan her şey burada.',
    primaryLabel: 'Başlayalım',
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
    primaryLabel: 'Uygulamaya geç',
    mascotAccessibilityLabel: 'Buti maskotu başlamaya hazır olduğunu gösteriyor',
  },
];
