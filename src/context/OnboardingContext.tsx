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
  isReplay: boolean;
  flow: 'story' | 'tour';
  guidedInitialStage: -1 | -2;
  completed: boolean;
  devForceShow: boolean;
  isDevToolsEnabled: boolean;
  previewNonce: number;
  initialSceneIndex: number;
  completeOnboarding: () => void;
  skipOnboarding: () => void;
  openPreview: (startIndex?: number) => void;
  openReplay: () => void;
  openGuidedTour: () => void;
  startGuidedTour: () => void;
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
  const [isReplay, setIsReplay] = useState(false);
  const [flow, setFlow] = useState<'story' | 'tour'>('story');
  const [guidedInitialStage, setGuidedInitialStage] = useState<-1 | -2>(-2);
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

  const completionPending = useRef(false);
  const markCompletedAndClose = useCallback(async () => {
    if (completionPending.current) return;
    if (stateRef.current.isPreviewMode || stateRef.current.completed) {
      setIsVisible(false);
      setIsPreviewMode(false);
      return;
    }

    completionPending.current = true;
    const nextState = {
      completed: true,
      devForceShow: stateRef.current.devForceShow,
    };
    stateRef.current.completed = true;
    setCompleted(true);
    try {
      // Commit completion before removing the guide so an immediate reload
      // after dismissal restores the same first-run state.
      await saveOnboardingState(nextState);
    } finally {
      setIsVisible(false);
      setIsPreviewMode(false);
      completionPending.current = false;
    }
  }, []);

  const completeOnboarding = useCallback(() => {
    void markCompletedAndClose();
  }, [markCompletedAndClose]);

  const skipOnboarding = useCallback(() => {
    void markCompletedAndClose();
  }, [markCompletedAndClose]);

  const openStoryPreview = useCallback((startIndex: number, replay: boolean) => {
    const safeIndex = Number.isFinite(startIndex) ? Math.max(0, Math.floor(startIndex)) : 0;
    stateRef.current.isPreviewMode = true;
    setFlow('story');
    setIsReplay(replay);
    setInitialSceneIndex(safeIndex);
    setIsPreviewMode(true);
    setPreviewNonce((prev) => prev + 1);
    setIsVisible(true);
  }, []);

  const openPreview = useCallback((startIndex = 0) => openStoryPreview(startIndex, false), [openStoryPreview]);
  const openReplay = useCallback(() => openStoryPreview(0, true), [openStoryPreview]);
  const openGuidedTour = useCallback(() => {
    stateRef.current.isPreviewMode = true;
    setIsPreviewMode(true);
    setIsReplay(true);
    setGuidedInitialStage(-2);
    setFlow('tour');
    setPreviewNonce((prev) => prev + 1);
    setIsVisible(true);
  }, []);

  const startGuidedTour = useCallback(async () => {
    if (completionPending.current) return;
    completionPending.current = true;
    try {
      if (!stateRef.current.isPreviewMode && !stateRef.current.completed) {
        const nextState = { completed: true, devForceShow: stateRef.current.devForceShow };
        stateRef.current.completed = true;
        setCompleted(true);
        await saveOnboardingState(nextState);
      }
      setGuidedInitialStage(-1);
      setFlow('tour');
    } finally {
      completionPending.current = false;
    }
  }, []);

  const restartPreview = useCallback(() => openStoryPreview(0, isReplay), [isReplay, openStoryPreview]);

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
      isReplay,
      flow,
      guidedInitialStage,
      completed,
      devForceShow,
      isDevToolsEnabled,
      previewNonce,
      initialSceneIndex,
      completeOnboarding,
      skipOnboarding,
      openPreview,
      openReplay,
      openGuidedTour,
      startGuidedTour,
      restartPreview,
      closePreview,
      resetCompletion,
      toggleDevForceShow,
    }),
    [
      isHydrated,
      isVisible,
      isPreviewMode,
      isReplay,
      flow,
      guidedInitialStage,
      completed,
      devForceShow,
      isDevToolsEnabled,
      previewNonce,
      initialSceneIndex,
      completeOnboarding,
      skipOnboarding,
      openPreview,
      openReplay,
      openGuidedTour,
      startGuidedTour,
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
