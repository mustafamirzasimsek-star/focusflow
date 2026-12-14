import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  isOnboardingDevToolsEnabled,
  loadOnboardingState,
  saveOnboardingState,
  shouldShowOnboardingOnBoot,
} from '@/storage/onboardingStorage';

export interface OnboardingContextValue {
  isHydrated: boolean;
  isVisible: boolean;
  isPreviewMode: boolean;
  completed: boolean;
  devForceShow: boolean;
  isDevToolsEnabled: boolean;
  previewNonce: number;
  initialSceneIndex: number;
  completeOnboarding: () => void;
  skipOnboarding: () => void;
  openPreview: (startIndex?: number) => void;
  restartPreview: () => void;
  closePreview: () => void;
  resetCompletion: () => void;
  toggleDevForceShow: () => void;
}

const OnboardingContext = createContext<OnboardingContextValue | null>(null);

export function OnboardingProvider({ children }: { children: React.ReactNode }) {
  const isDevToolsEnabled = useMemo(() => isOnboardingDevToolsEnabled(), []);

  const [isHydrated, setIsHydrated] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const [isPreviewMode, setIsPreviewMode] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [devForceShow, setDevForceShow] = useState(false);
  const [previewNonce, setPreviewNonce] = useState(0);
  const [initialSceneIndex, setInitialSceneIndex] = useState(0);

  const stateRef = useRef({
    completed: false,
    devForceShow: false,
    isPreviewMode: false,
  });

  useEffect(() => {
    stateRef.current = { completed, devForceShow, isPreviewMode };
  }, [completed, devForceShow, isPreviewMode]);

  useEffect(() => {
    let active = true;
    void loadOnboardingState().then((persisted) => {
      if (!active) return;
      stateRef.current = {
        completed: persisted.completed,
        devForceShow: persisted.devForceShow,
        isPreviewMode: false,
      };
      setCompleted(persisted.completed);
      setDevForceShow(persisted.devForceShow);
      setIsHydrated(true);

      if (shouldShowOnboardingOnBoot(persisted, isDevToolsEnabled)) {
        setInitialSceneIndex(0);
        setIsPreviewMode(false);
        setIsVisible(true);
      }
    });

    return () => {
      active = false;
    };
  }, [isDevToolsEnabled]);

  const markCompletedAndClose = useCallback(() => {
    if (stateRef.current.isPreviewMode) {
      setIsVisible(false);
      setIsPreviewMode(false);
      return;
    }

    const nextState = {
      completed: true,
      devForceShow: stateRef.current.devForceShow,
    };
    stateRef.current.completed = true;
    setCompleted(true);
    setIsVisible(false);
    setIsPreviewMode(false);
    void saveOnboardingState(nextState);
  }, []);

  const completeOnboarding = useCallback(() => {
    markCompletedAndClose();
  }, [markCompletedAndClose]);

  const skipOnboarding = useCallback(() => {
    markCompletedAndClose();
  }, [markCompletedAndClose]);

  const openPreview = useCallback((startIndex = 0) => {
    const safeIndex = Number.isFinite(startIndex) ? Math.max(0, Math.floor(startIndex)) : 0;
    stateRef.current.isPreviewMode = true;
    setInitialSceneIndex(safeIndex);
    setIsPreviewMode(true);
    setPreviewNonce((prev) => prev + 1);
    setIsVisible(true);
  }, []);

  const restartPreview = useCallback(() => {
    stateRef.current.isPreviewMode = true;
    setInitialSceneIndex(0);
    setIsPreviewMode(true);
    setPreviewNonce((prev) => prev + 1);
    setIsVisible(true);
  }, []);

  const closePreview = useCallback(() => {
    stateRef.current.isPreviewMode = false;
    setIsVisible(false);
    setIsPreviewMode(false);
  }, []);

  const resetCompletion = useCallback(() => {
    const nextState = {
      completed: false,
      devForceShow: stateRef.current.devForceShow,
    };
    stateRef.current.completed = false;
    setCompleted(false);
    void saveOnboardingState(nextState);
  }, []);

  const toggleDevForceShow = useCallback(() => {
    const nextForceShow = !stateRef.current.devForceShow;
    const nextState = {
      completed: stateRef.current.completed,
      devForceShow: nextForceShow,
    };
    stateRef.current.devForceShow = nextForceShow;
    setDevForceShow(nextForceShow);
    void saveOnboardingState(nextState);
  }, []);

  const value = useMemo<OnboardingContextValue>(
    () => ({
      isHydrated,
      isVisible,
      isPreviewMode,
      completed,
      devForceShow,
      isDevToolsEnabled,
      previewNonce,
      initialSceneIndex,
      completeOnboarding,
      skipOnboarding,
      openPreview,
      restartPreview,
      closePreview,
      resetCompletion,
      toggleDevForceShow,
    }),
    [
      isHydrated,
      isVisible,
      isPreviewMode,
      completed,
      devForceShow,
      isDevToolsEnabled,
      previewNonce,
      initialSceneIndex,
      completeOnboarding,
      skipOnboarding,
      openPreview,
      restartPreview,
      closePreview,
      resetCompletion,
      toggleDevForceShow,
    ]
  );

  return <OnboardingContext.Provider value={value}>{children}</OnboardingContext.Provider>;
}

export function useOnboarding(): OnboardingContextValue {
  const ctx = useContext(OnboardingContext);
  if (!ctx) {
    throw new Error('useOnboarding must be used inside OnboardingProvider');
  }
  return ctx;
}
