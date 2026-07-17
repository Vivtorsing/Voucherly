import { createContext, useContext, useMemo, useCallback, useEffect } from 'react'
import { getLocale } from '../locales'
import { useBusiness } from './BusinessContext'

const I18nContext = createContext(null)
const LAST_LANGUAGE_KEY = 'voucherly-last-language'

export function I18nProvider({ children }) {
  const { settings } = useBusiness()

  //we can check local storage to see what was the last language used for the business select page
  useEffect(() => {
    if(settings?.language) localStorage.setItem(LAST_LANGUAGE_KEY, settings.language)
  }, [settings?.language])

  const language = settings?.language || localStorage.getItem(LAST_LANGUAGE_KEY) || 'en'
  const locale = useMemo(() => getLocale(language), [language])

  const t = useCallback(
    (key, fallbackOrParams, maybeParams) => {
      let fallback
      let params
      if(typeof fallbackOrParams === 'string') {
        fallback = fallbackOrParams
        params = maybeParams
      } else {
        params = fallbackOrParams
      }

      let str = locale.strings[key] ?? fallback ?? key
      if(params) {
        for(const [k, v] of Object.entries(params)) {
          str = str.replaceAll(`{${k}}`, v)
        }
      }
      return str
    },
    [locale]
  )

  return <I18nContext.Provider value={{ t, locale }}>{children}</I18nContext.Provider>
}

export function useI18n() {
  const ctx = useContext(I18nContext)
  if(!ctx) throw new Error('useI18n must be used within I18nProvider')
  return ctx
}
