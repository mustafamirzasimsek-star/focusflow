import AsyncStorage from '@react-native-async-storage/async-storage';
import type { SubscriptionTier } from '@/types/subscription';

export const SUBSCRIPTION_STORAGE_KEY = '@ps1_gorev_karti/subscription_v1';

export interface PersistedSubscription {
  tier: SubscriptionTier;
  activatedAt: number | null;
  billingMode: 'sandbox';
}

export const DEFAULT_SUBSCRIPTION_STATE: PersistedSubscription = {
  tier: 'free',
  activatedAt: null,
  billingMode: 'sandbox',
};

const VALID_TIERS: readonly SubscriptionTier[] = ['free', 'monthly', 'yearly', 'lifetime'];

export function isSubscriptionActive(state: PersistedSubscription | SubscriptionTier): boolean {
  const tier = typeof state === 'string' ? state : state.tier;
  return tier === 'monthly' || tier === 'yearly' || tier === 'lifetime';
}

export function getPlanLabel(tier: SubscriptionTier): string {
  if (tier === 'lifetime') return 'Ömür Boyu';
  if (tier === 'yearly') return 'Yıllık';
  if (tier === 'monthly') return 'Aylık';
  return 'Ücretsiz';
}

export async function loadSubscriptionState(): Promise<PersistedSubscription> {
  try {
    const raw = await AsyncStorage.getItem(SUBSCRIPTION_STORAGE_KEY);
    if (!raw) {
      return { ...DEFAULT_SUBSCRIPTION_STATE };
    }
    const parsed = JSON.parse(raw) as Partial<PersistedSubscription>;
    const tier: SubscriptionTier =
      parsed.tier && VALID_TIERS.includes(parsed.tier) ? parsed.tier : 'free';
    return {
      tier,
      activatedAt: typeof parsed.activatedAt === 'number' ? parsed.activatedAt : null,
      billingMode: 'sandbox',
    };
  } catch {
    return { ...DEFAULT_SUBSCRIPTION_STATE };
  }
}

export async function saveSubscriptionState(state: PersistedSubscription): Promise<void> {
  try {
    const payload: PersistedSubscription = {
      tier: VALID_TIERS.includes(state.tier) ? state.tier : 'free',
      activatedAt: state.tier === 'free' ? null : (state.activatedAt ?? Date.now()),
      billingMode: 'sandbox',
    };
    await AsyncStorage.setItem(SUBSCRIPTION_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Depolama hatasında uygulama akışını kesme
  }
}

export async function resetSubscriptionState(): Promise<void> {
  try {
    await AsyncStorage.removeItem(SUBSCRIPTION_STORAGE_KEY);
  } catch {
    // Depolama hatasında uygulama akışını kesme
  }
}
