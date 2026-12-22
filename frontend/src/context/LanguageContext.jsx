import React, { createContext, useContext, useState, useEffect } from 'react';
import en from '../locales/en.json';
import hi from '../locales/hi.json';
import mr from '../locales/mr.json';
import te from '../locales/te.json';
import kn from '../locales/kn.json';
import ml from '../locales/ml.json';
import bn from '../locales/bn.json';

const translations = {
  en,
  hi,
  mr,
  te,
  kn,
  ml,
  bn
};

export const AVAILABLE_LANGUAGES = [
  { code: 'en', name: 'English', nativeName: 'English', flag: 'EN' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिंदी', flag: 'हिं' },
  { code: 'mr', name: 'Marathi', nativeName: 'मराठी', flag: 'म' },
  { code: 'te', name: 'Telugu', nativeName: 'తెలుగు', flag: 'తె' },
  { code: 'kn', name: 'Kannada', nativeName: 'ಕನ್ನಡ', flag: 'ಕ' },
  { code: 'ml', name: 'Malayalam', nativeName: 'മലയാളം', flag: 'മ' },
  { code: 'bn', name: 'Bengali', nativeName: 'বাংলা', flag: 'বা' }
];

const LanguageContext = createContext();

export function LanguageProvider({ children }) {
  const [currentLanguage, setCurrentLanguage] = useState(() => {
    try {
      return localStorage.getItem('docuintel_language') || 'en';
    } catch (e) {
      return 'en';
    }
  });

  const setLanguage = (langCode) => {
    if (translations[langCode]) {
      setCurrentLanguage(langCode);
      try {
        localStorage.setItem('docuintel_language', langCode);
      } catch (e) {
        console.warn("Could not save language to localStorage:", e);
      }
    }
  };

  const t = (key, fallback = '') => {
    const dict = translations[currentLanguage] || translations.en;
    if (dict && dict[key] !== undefined) {
      return dict[key];
    }
    // Fallback to English
    if (translations.en && translations.en[key] !== undefined) {
      return translations.en[key];
    }
    return fallback || key;
  };

  const activeLangObj = AVAILABLE_LANGUAGES.find((l) => l.code === currentLanguage) || AVAILABLE_LANGUAGES[0];

  return (
    <LanguageContext.Provider
      value={{
        currentLanguage,
        setLanguage,
        t,
        activeLangObj,
        languages: AVAILABLE_LANGUAGES
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useTranslation() {
  const context = useContext(LanguageContext);
  if (!context) {
    // Fallback safe dummy if rendered outside provider
    return {
      currentLanguage: 'en',
      setLanguage: () => {},
      t: (key, fallback) => fallback || key,
      activeLangObj: AVAILABLE_LANGUAGES[0],
      languages: AVAILABLE_LANGUAGES
    };
  }
  return context;
}
