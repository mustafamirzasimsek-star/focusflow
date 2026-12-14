import { useCallback } from 'react';
import { useAppTheme } from '@/theme/ThemeContext';
import { translateText, type AppLanguage } from './core';

export function useI18n() {
  const { settings, setLanguage, toggleLanguage } = useAppTheme();
  const lang: AppLanguage = settings.language;

  const t = useCallback((tr: string, en: string) => translateText(lang, tr, en), [lang]);

  return {
    lang,
    isEn: lang === 'en',
    setLanguage,
    toggleLanguage,
    t,
  };
}
