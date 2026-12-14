import AsyncStorage from '@react-native-async-storage/async-storage';

export const ONBOARDING_STORAGE_KEY = '@ps1_gorev_karti/onboarding_v1';

export interface OnboardingPersistedState {
  completed: boolean;
  devForceShow: boolean;
}

export const DEFAULT_ONBOARDING_STATE: OnboardingPersistedState = {
  completed: false,
  devForceShow: false,
};

/**
 * Geliştirici onboarding araçlarının yalnızca geliştirme veya localhost ortamında
 * etkin olmasını sağlar; üretim derlemelerinde ve canlı web dağıtımlarında false döner.
 */
export function isOnboardingDevToolsEnabled(): boolean {
  if (typeof __DEV__ !== 'undefined' && __DEV__) {
    return true;
  }

  if (typeof window !== 'undefined' && window.location) {
    const host = window.location.hostname;
    if (host === 'localhost' || host === '127.0.0.1') {
      return true;
    }
  }

  return false;
}

/**
 * Uygulama açılışında onboarding hikayesinin otomatik gösterilip gösterilmeyeceğini belirler.
 * `devForceShow` yalnızca `isDevToolsEnabled === true` iken etkilidir.
 */
export function shouldShowOnboardingOnBoot(
  state: OnboardingPersistedState,
  isDevToolsEnabled: boolean
): boolean {
  if (isDevToolsEnabled && state.devForceShow) {
    return true;
  }
  return !state.completed;
}

export async function loadOnboardingState(): Promise<OnboardingPersistedState> {
  try {
    const raw = await AsyncStorage.getItem(ONBOARDING_STORAGE_KEY);
    if (!raw) {
      return { ...DEFAULT_ONBOARDING_STATE };
    }
    const parsed = JSON.parse(raw) as Partial<OnboardingPersistedState>;
    return {
      completed: parsed.completed === true,
      devForceShow: parsed.devForceShow === true,
    };
  } catch {
    return { ...DEFAULT_ONBOARDING_STATE };
  }
}

export async function saveOnboardingState(state: OnboardingPersistedState): Promise<void> {
  try {
    const payload: OnboardingPersistedState = {
      completed: Boolean(state.completed),
      devForceShow: Boolean(state.devForceShow),
    };
    await AsyncStorage.setItem(ONBOARDING_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Depolama hatasında uygulama akışını kesme
  }
}

export async function resetOnboardingState(): Promise<void> {
  try {
    await AsyncStorage.removeItem(ONBOARDING_STORAGE_KEY);
  } catch {
    // Depolama hatasında uygulama akışını kesme
  }
}
