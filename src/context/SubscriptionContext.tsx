import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  DEFAULT_SUBSCRIPTION_STATE,
  isSubscriptionActive,
  loadSubscriptionState,
  resetSubscriptionState,
  saveSubscriptionState,
  type PersistedSubscription,
} from '@/storage/subscriptionStorage';
import {
  SHOW_SUBSCRIPTIONS,
  type PaywallTriggerSource,
  type SubscriptionPlanId,
  type SubscriptionTier,
} from '@/types/subscription';

const SANDBOX_PURCHASE_DELAY_MS = 450;

export interface SubscriptionContextValue {
  isHydrated: boolean;
  tier: SubscriptionTier;
  isPro: boolean;
  activatedAt: number | null;
  paywallVisible: boolean;
  paywallSource: PaywallTriggerSource;
  purchasingPlanId: SubscriptionPlanId | null;
  openPaywall: (source?: PaywallTriggerSource) => void;
  closePaywall: () => void;
  purchasePlan: (planId: SubscriptionPlanId) => Promise<boolean>;
  restorePurchases: () => Promise<boolean>;
  setDevTier: (tier: SubscriptionTier) => Promise<void>;
  resetSubscription: () => Promise<void>;
}

const SubscriptionContext = createContext<SubscriptionContextValue | null>(null);

export function SubscriptionProvider({ children }: { children: React.ReactNode }) {
  const [persisted, setPersisted] = useState<PersistedSubscription>(DEFAULT_SUBSCRIPTION_STATE);
  const [isHydrated, setIsHydrated] = useState(false);
  const [paywallVisible, setPaywallVisible] = useState(false);
  const [paywallSource, setPaywallSource] = useState<PaywallTriggerSource>('profile');
  const [purchasingPlanId, setPurchasingPlanId] = useState<SubscriptionPlanId | null>(null);

  useEffect(() => {
    let active = true;
    void loadSubscriptionState().then((loaded) => {
      if (!active) return;
      setPersisted(loaded);
      setIsHydrated(true);
    });
    return () => {
      active = false;
    };
  }, []);

  const openPaywall = useCallback((source: PaywallTriggerSource = 'profile') => {
    if (!SHOW_SUBSCRIPTIONS) return;
    setPaywallSource(source);
    setPaywallVisible(true);
  }, []);

  const closePaywall = useCallback(() => {
    setPaywallVisible(false);
  }, []);

  const purchasePlan = useCallback(async (planId: SubscriptionPlanId): Promise<boolean> => {
    setPurchasingPlanId(planId);
    try {
      await new Promise<void>((resolve) => {
        setTimeout(resolve, SANDBOX_PURCHASE_DELAY_MS);
      });
      const next: PersistedSubscription = {
        tier: planId,
        activatedAt: Date.now(),
        billingMode: 'sandbox',
      };
      setPersisted(next);
      await saveSubscriptionState(next);
      return true;
    } finally {
      setPurchasingPlanId(null);
    }
  }, []);

  const restorePurchases = useCallback(async (): Promise<boolean> => {
    const loaded = await loadSubscriptionState();
    setPersisted(loaded);
    return isSubscriptionActive(loaded);
  }, []);

  const setDevTier = useCallback(async (tier: SubscriptionTier): Promise<void> => {
    if (tier === 'free') {
      setPersisted({ ...DEFAULT_SUBSCRIPTION_STATE });
      await resetSubscriptionState();
      return;
    }
    const next: PersistedSubscription = {
      tier,
      activatedAt: Date.now(),
      billingMode: 'sandbox',
    };
    setPersisted(next);
    await saveSubscriptionState(next);
  }, []);

  const resetSubscription = useCallback(async (): Promise<void> => {
    setPersisted({ ...DEFAULT_SUBSCRIPTION_STATE });
    await resetSubscriptionState();
  }, []);

  const value = useMemo<SubscriptionContextValue>(
    () => ({
      isHydrated,
      tier: persisted.tier,
      isPro: !SHOW_SUBSCRIPTIONS || isSubscriptionActive(persisted),
      activatedAt: persisted.activatedAt,
      paywallVisible: SHOW_SUBSCRIPTIONS && paywallVisible,
      paywallSource,
      purchasingPlanId,
      openPaywall,
      closePaywall,
      purchasePlan,
      restorePurchases,
      setDevTier,
      resetSubscription,
    }),
    [
      isHydrated,
      persisted,
      paywallVisible,
      paywallSource,
      purchasingPlanId,
      openPaywall,
      closePaywall,
      purchasePlan,
      restorePurchases,
      setDevTier,
      resetSubscription,
    ]
  );

  return <SubscriptionContext.Provider value={value}>{children}</SubscriptionContext.Provider>;
}

export function useSubscription(): SubscriptionContextValue {
  const ctx = useContext(SubscriptionContext);
  if (!ctx) {
    throw new Error('useSubscription must be used inside SubscriptionProvider');
  }
  return ctx;
}
