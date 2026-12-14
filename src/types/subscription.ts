/**
 * Sunum ve demo sürümünde abonelik/ödeme arayüzlerini gizler, tüm özellikleri açık tutar.
 * Mağaza yayını aşamasında `true` yapılarak Butino Pro tek satırda yeniden etkinleştirilir.
 */
export const SHOW_SUBSCRIPTIONS = false;

export type SubscriptionPlanId = 'monthly' | 'yearly' | 'lifetime';

export type SubscriptionTier = 'free' | SubscriptionPlanId;

export type PaywallTriggerSource =
  | 'profile'
  | 'stopwatch'
  | 'themes'
  | 'analytics'
  | 'settings';

export interface SubscriptionPlanSpec {
  id: SubscriptionPlanId;
  title: string;
  priceLabel: string;
  cadenceLabel: string;
  perMonthHint?: string;
  badge?: string;
  subtitle: string;
  highlight?: boolean;
}

export const PRO_PLANS: SubscriptionPlanSpec[] = [
  {
    id: 'lifetime',
    title: 'Ömür Boyu',
    priceLabel: '₺899,90',
    cadenceLabel: 'Tek Seferlik',
    badge: 'EN AVANTAJLI',
    subtitle: 'Bir kez öde, gelecek tüm Pro güncellemeleri dahil sonsuza kadar kullan.',
    highlight: true,
  },
  {
    id: 'yearly',
    title: 'Yıllık',
    priceLabel: '₺399,90',
    cadenceLabel: '/ Yıl',
    perMonthHint: '₺33,30/ay',
    badge: '%44 TASARRUF',
    subtitle: 'Yıllık faturalandırma, istediğin zaman iptal et.',
  },
  {
    id: 'monthly',
    title: 'Aylık',
    priceLabel: '₺59,90',
    cadenceLabel: '/ Ay',
    subtitle: 'Esnek aylık erişim, istediğin zaman iptal et.',
  },
];
