import { createContext, useContext, useState, useEffect, useCallback } from 'react'

const WORKER_URL = 'https://telegraphdb-worker.gonzo-artistik.workers.dev'
const APP_ID     = 'cv-editor'
const SESSION_KEY = 'ghosting-session'

// ─── Helpers Telegraph ───────────────────────────────────────────────────────

async function telegraphStore(token, content) {
  const r = await fetch('https://api.telegra.ph/createPage', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      access_token: token,
      title: `cv-editor-save-${Date.now()}`,
      content: [{ tag: 'p', children: [JSON.stringify(content)] }],
      return_content: false,
    }),
  })
  const d = await r.json()
  if (!d.ok) throw new Error(d.error || 'Telegraph store failed')
  return d.result.path // e.g. "cv-editor-save-123456"
}

async function telegraphFetch(path) {
  const r = await fetch(`https://api.telegra.ph/getPage/${path}?return_content=true`)
  const d = await r.json()
  if (!d.ok) throw new Error(d.error || 'Telegraph fetch failed')
  const text = d.result.content?.[0]?.children?.[0] ?? ''
  return JSON.parse(text)
}

async function telegraphEdit(token, path, content) {
  const r = await fetch('https://api.telegra.ph/editPage/' + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      access_token: token,
      title: `cv-editor-save-${Date.now()}`,
      content: [{ tag: 'p', children: [JSON.stringify(content)] }],
      return_content: false,
    }),
  })
  const d = await r.json()
  if (!d.ok) throw new Error(d.error || 'Telegraph edit failed')
}

// ─── Index node : liste des sauvegardes ──────────────────────────────────────
// On stocke l'index comme 1er noeud Telegraph de l'utilisateur

async function loadIndex(token, indexPath) {
  if (!indexPath) return []
  try {
    const data = await telegraphFetch(indexPath)
    return Array.isArray(data) ? data : []
  } catch {
    return []
  }
}

async function saveIndex(token, indexPath, list) {
  if (indexPath) {
    await telegraphEdit(token, indexPath, list)
    return indexPath
  } else {
    return await telegraphStore(token, list)
  }
}

// ─── Worker auth ─────────────────────────────────────────────────────────────

async function sendMagicLink(email) {
  const r = await fetch(`${WORKER_URL}/auth/magic/send`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, appId: APP_ID }),
  })
  const d = await r.json()
  if (!r.ok) throw new Error(d.error || 'Envoi du lien échoué')
  return d
}

async function recoverSession(email) {
  const r = await fetch(`${WORKER_URL}/auth/recover/request`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, appId: APP_ID }),
  })
  const d = await r.json()
  if (!r.ok) throw new Error(d.error || 'Récupération échouée')
  return d
}

// ─── Context ──────────────────────────────────────────────────────────────────

const GhostingCtx = createContext(null)

export function GhostingProvider({ children }) {
  const [session, setSession]   = useState(() => {
    try { return JSON.parse(localStorage.getItem(SESSION_KEY)) } catch { return null }
  })
  const [cloudSaves, setCloudSaves] = useState([])
  const [indexPath,  setIndexPath]  = useState(null)
  const [loading,    setLoading]    = useState(false)
  const [authStep,   setAuthStep]   = useState('idle') // idle | sending | sent | error
  const [authError,  setAuthError]  = useState(null)
  const [cloudError, setCloudError] = useState(null)

  // Persist session
  useEffect(() => {
    if (session) localStorage.setItem(SESSION_KEY, JSON.stringify(session))
    else localStorage.removeItem(SESSION_KEY)
  }, [session])

  // Handle magic link callback (?token=...&email=...)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const token  = params.get('token')
    const email  = params.get('email')
    if (token && email) {
      // Confirm magic link via worker to get Telegraph token
      fetch(`${WORKER_URL}/auth/magic/confirm?token=${token}&email=${encodeURIComponent(email)}&appId=${APP_ID}`)
        .then(r => r.json())
        .then(d => {
          if (d.telegraphToken) {
            const s = { email, telegraphToken: d.telegraphToken, indexPath: d.indexPath || null }
            setSession(s)
            setIndexPath(d.indexPath || null)
          }
          // Clean URL
          window.history.replaceState({}, '', window.location.pathname)
        })
        .catch(() => {})
    }
  }, [])

  // Load cloud saves when session is ready
  useEffect(() => {
    if (!session?.telegraphToken) return
    setIndexPath(session.indexPath || null)
    fetchCloudSaves(session.telegraphToken, session.indexPath || null)
  }, [session])

  const fetchCloudSaves = useCallback(async (token, idxPath) => {
    setLoading(true)
    setCloudError(null)
    try {
      const list = await loadIndex(token, idxPath)
      setCloudSaves(list)
    } catch (e) {
      setCloudError(e.message)
    } finally {
      setLoading(false)
    }
  }, [])

  // ── Auth actions ────────────────────────────────────────────────────────────

  const requestMagicLink = async (email) => {
    setAuthError(null)
    setAuthStep('sending')
    try {
      await sendMagicLink(email)
      setAuthStep('sent')
    } catch (e) {
      setAuthError(e.message)
      setAuthStep('error')
    }
  }

  const requestRecovery = async (email) => {
    setAuthError(null)
    setAuthStep('sending')
    try {
      await recoverSession(email)
      setAuthStep('sent')
    } catch (e) {
      setAuthError(e.message)
      setAuthStep('error')
    }
  }

  const logout = () => {
    setSession(null)
    setCloudSaves([])
    setIndexPath(null)
    setAuthStep('idle')
  }

  // ── CRUD sauvegardes cloud ──────────────────────────────────────────────────

  const cloudSave = async (cv, name) => {
    if (!session?.telegraphToken) throw new Error('Non connecté')
    setLoading(true)
    setCloudError(null)
    try {
      const label    = name || [cv.prenom, cv.nom].filter(Boolean).join(' ') || 'Sauvegarde'
      const record   = { name: label, savedAt: new Date().toISOString(), cv }
      const path     = await telegraphStore(session.telegraphToken, record)
      const newList  = [...cloudSaves, { path, name: label, savedAt: record.savedAt }]
      const newIdx   = await saveIndex(session.telegraphToken, indexPath, newList)
      if (!indexPath) {
        setIndexPath(newIdx)
        setSession(s => ({ ...s, indexPath: newIdx }))
      }
      setCloudSaves(newList)
    } catch (e) {
      setCloudError(e.message)
      throw e
    } finally {
      setLoading(false)
    }
  }

  const cloudLoad = async (path) => {
    setLoading(true)
    setCloudError(null)
    try {
      const record = await telegraphFetch(path)
      return record.cv
    } catch (e) {
      setCloudError(e.message)
      throw e
    } finally {
      setLoading(false)
    }
  }

  const cloudDelete = async (path) => {
    if (!session?.telegraphToken) throw new Error('Non connecté')
    setLoading(true)
    setCloudError(null)
    try {
      // On "ghost" le contenu du noeud (remplace par objet vide)
      await telegraphEdit(session.telegraphToken, path, { deleted: true })
      const newList = cloudSaves.filter(s => s.path !== path)
      await saveIndex(session.telegraphToken, indexPath, newList)
      setCloudSaves(newList)
    } catch (e) {
      setCloudError(e.message)
      throw e
    } finally {
      setLoading(false)
    }
  }

  const refreshCloud = () => {
    if (session?.telegraphToken) fetchCloudSaves(session.telegraphToken, indexPath)
  }

  return (
    <GhostingCtx.Provider value={{
      session, authStep, authError, cloudError, loading, cloudSaves,
      requestMagicLink, requestRecovery, logout,
      cloudSave, cloudLoad, cloudDelete, refreshCloud,
      setAuthStep, setAuthError,
    }}>
      {children}
    </GhostingCtx.Provider>
  )
}

export function useGhosting() {
  return useContext(GhostingCtx)
}
