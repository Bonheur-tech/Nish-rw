import React, { createContext, useContext, useState, useEffect } from "react";
import { translations, Language } from "@/lib/translations";

type LanguageContextType = {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: keyof typeof translations["en"]) => string;
};

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<Language>("en");

  // Load saved language on mount, but ONLY if it is English or Kinyarwanda
  useEffect(() => {
    const savedLang = localStorage.getItem("nish-lang") as Language;
    if (savedLang && ["en", "rw"].includes(savedLang)) {
      setLanguageState(savedLang);
    } else {
      // If it's an old language (fr/sw), reset it to English
      localStorage.setItem("nish-lang", "en");
      setLanguageState("en");
    }
  }, []);

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    localStorage.setItem("nish-lang", lang);
  };

  const t = (key: keyof typeof translations["en"]) => {
    // Safe lookup: if the language doesn't exist, fallback to English
    const langData = translations[language] || translations["en"];
    return langData[key] || translations["en"][key] || key;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error("useLanguage must be used within LanguageProvider");
  return context;
}