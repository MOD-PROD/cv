import { createContext, useContext, useState, useEffect } from 'react'
import { C } from './data.js'
import { STORAGE_KEY_THEME } from './storageKeys.js'

const ThemeCtx = createContext(null)

export function ThemeProvider({ children }) {
  const [dark, setDark] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_THEME)
      if (saved !== null) return saved === 'true'
    } catch {}
    try {
      return window.matchMedia('(prefers-color-scheme: dark)').matches
    } catch {}
    return false
  })

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_THEME, dark)
    } catch {}
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light')
  }, [dark])

  // Theme tokens
  const t = dark ? {
    // Backgrounds
    bg:          '#0f1117',
    bgPanel:     '#1a1d27',
    bgCard:      '#21253a',
    bgInput:     '#2a2d3e',
    bgHover:     '#2e3246',
    bgNav:       '#161826',
    // Borders
    border:      '#2e3246',
    borderFocus: C.teal,
    // Text
    text:        '#e8eaf0',
    textSub:     '#8b90a8',
    textLabel:   C.teal,
    // Accents
    teal:        C.teal,
    orange:      C.orangeDark,
    // Shadows
    shadow:      '0 2px 16px rgba(0,0,0,0.5)',
    shadowCard:  '0 4px 24px rgba(0,0,0,0.6)',
  } : {
    bg:          '#eaf7f5',
    bgPanel:     '#f4fbfa',
    bgCard:      '#ffffff',
    bgInput:     '#f8fffe',
    bgHover:     `${C.teal}12`,
    bgNav:       '#ffffff',
    border:      '#d0e8e5',
    borderFocus: C.teal,
    text:        '#1a1a1a',
    textSub:     '#666',
    textLabel:   C.teal,
    teal:        C.teal,
    orange:      C.orangeDark,
    shadow:      '0 2px 16px rgba(72,182,168,0.1)',
    shadowCard:  '0 4px 20px rgba(0,0,0,0.08)',
  }

  return (
    <ThemeCtx.Provider value={{ dark, setDark, t }}>
      {children}
    </ThemeCtx.Provider>
  )
}

export const useTheme = () => useContext(ThemeCtx)
