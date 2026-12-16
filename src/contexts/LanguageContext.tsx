import { createContext, useContext, useState, useEffect, useMemo, ReactNode } from 'react';
import { applyOverrides, Device, deviceForScreen, deviceKey, fetchOverrides, readCachedOverrides, SiteOverrides } from '../lib/site-content';
import { Language, translations, defaultLanguage, Translations } from '../translations';

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: Translations;
  /** Image URL for a slot, falling back to the default in code. */
  img: (key: string, fallback: string) => string;
  refreshOverrides: () => Promise<void>;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

const LANGUAGE_STORAGE_KEY = 'd-park-language';

function applyLangAttr(lang: Language) {
  document.documentElement.setAttribute('lang', lang);
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem(LANGUAGE_STORAGE_KEY);
      if (saved && saved in translations) {
        return saved as Language;
      }
    }
    return defaultLanguage;
  });

  const [overrides, setOverrides] = useState<SiteOverrides>(() => (typeof window !== 'undefined' ? readCachedOverrides() : { content: {}, images: {} }));
  const refreshOverrides = async () => { const next = await fetchOverrides(); if (next) setOverrides(next); };
  useEffect(() => { void refreshOverrides(); }, []);
  const t = useMemo(() => applyOverrides(translations[language], overrides.content[language]), [language, overrides]);
  const [device, setDevice] = useState<Device>(() => (typeof window !== 'undefined' ? deviceForScreen(window.innerWidth, window.innerHeight) : 'pc'));
  useEffect(() => { const onResize = () => setDevice(deviceForScreen(window.innerWidth, window.innerHeight)); window.addEventListener('resize', onResize); return () => window.removeEventListener('resize', onResize); }, []);
  // Device-specific image first, then the PC image, then the default shipped with the site.
  const img = (key: string, fallback: string) => overrides.images[deviceKey(key, device)]?.url || overrides.images[key]?.url || fallback;

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    if (typeof window !== 'undefined') {
      localStorage.setItem(LANGUAGE_STORAGE_KEY, lang);
      applyLangAttr(lang);
    }
  };

  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
      applyLangAttr(language);
    }
  }, [language]);

  const value: LanguageContextType = {
    language,
    setLanguage,
    t,
    img,
    refreshOverrides,
  };

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextType {
  const context = useContext(LanguageContext);
  if (context === undefined) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}