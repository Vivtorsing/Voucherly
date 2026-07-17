//to add a new language
//create xx.json (please make sure the code is valid as we also use this for the calendar (Intl.DateTimeFormat(localeCode)))
//copy and paste en.json and rewrite it in the language you desire
//add the language to the array and will appear in settings under languages

import en from './en.json'
import test from './test.json'

export const availableLocales = [en, test]

export function getLocale(code) {
  return availableLocales.find((l) => l.code === code) || en
}
