/**
 * BB-Terminal — Language Store
 * Persists the user's language choice (en / ar) across sessions.
 * On change, syncs the module-level translator and updates <html> attributes.
 */

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { type Lang, setModuleLang } from "@/lib/i18n";

interface LangState {
  lang: Lang;
  setLang: (lang: Lang) => void;
  toggleLang: () => void;
}

function applyToDOM(lang: Lang) {
  const dir = lang === "ar" ? "rtl" : "ltr";
  document.documentElement.setAttribute("lang", lang);
  document.documentElement.setAttribute("dir", dir);
  // Font class: Arabic needs a different font stack
  document.documentElement.classList.toggle("lang-ar", lang === "ar");
  document.documentElement.classList.toggle("lang-en", lang === "en");
}

export const useLang = create<LangState>()(
  persist(
    (set, get) => ({
      lang: "en",

      setLang: (lang) => {
        setModuleLang(lang);
        applyToDOM(lang);
        set({ lang });
      },

      toggleLang: () => {
        const next: Lang = get().lang === "en" ? "ar" : "en";
        get().setLang(next);
      },
    }),
    {
      name: "bbterminal-lang",
      onRehydrateStorage: () => (state) => {
        // After persisted state is loaded, sync module + DOM
        if (state?.lang) {
          setModuleLang(state.lang);
          applyToDOM(state.lang);
        }
      },
    }
  )
);

/** Non-hook accessor — safe to call anywhere. */
export const getLang = () => useLang.getState().lang;
