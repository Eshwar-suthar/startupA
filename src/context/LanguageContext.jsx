import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { strings } from '../i18n/strings.js';

const LanguageContext = createContext(null);
const STORAGE_KEY = 'rozwork_lang';

function readLang() {
  try {
    const v = localStorage.getItem(STORAGE_KEY);
    if (v === 'hi' || v === 'en') return v;
  } catch {
    /* ignore */
  }
  return 'en';
}

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(readLang);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      /* ignore */
    }
    // also set html lang attribute for accessibility
    document.documentElement.lang = lang === 'hi' ? 'hi' : 'en';
  }, [lang]);

  const value = useMemo(() => {
    const t = (key) => strings[lang]?.[key] ?? strings.en[key] ?? key;
    const toggleLang = () => setLang((l) => (l === 'en' ? 'hi' : 'en'));
    return { lang, setLang, toggleLang, t };
  }, [lang]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used within LanguageProvider');
  return ctx;
}
