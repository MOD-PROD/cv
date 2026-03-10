/**
 * GhostingContext — CV Editor
 * - Cache local (10 snapshots) même sans connexion
 * - Autosave cloud (debounce 2s) si connecté
 * - Sync cache → cloud à la connexion
 * - Templates store (GhostingDB)
 */
import { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react'
import { AuthModule, Store } from './ghostingdb.js'
import config from './ghostingdb.config.js'

const KEY_SESSION    = 'gdb-session'
const KEY_INDEX      = 'gdb-index'
const KEY_LOCAL_SNAP = 'cv-local-snapshots'
const MAX_VERSIONS   = 10
const DEBOUNCE_MS    = 2000

const GhostingCtx = createContext(null)

function readSession()       { try { return JSON.parse(localStorage.getItem(KEY_SESSION)) }       catch { return null } }
function readIndexId()       { return localStorage.getItem(KEY_INDEX) || null }
function readLocalSnaps()    { try { return JSON.parse(localStorage.getItem(KEY_LOCAL_SNAP)) || [] } catch { return [] } }
function writeLocalSnaps(s)  { localStorage.setItem(KEY_LOCAL_SNAP, JSON.stringify(s)) }

export function GhostingProvider({ children }) {
  const [session,      setSession]      = useState(readSession)
  const [indexId,      setIndexId]      = useState(readIndexId)
  const [cloudSaves,   setCloudSaves]   = useState([])
  const [localSnaps,   setLocalSnaps]   = useState(readLocalSnaps)   // always available
  const [saveStatus,   setSaveStatus]   = useState('idle')
  const [authStep,     setAuthStep]     = useState('idle')
  const [authError,    setAuthError]    = useState(null)
  const [autoCred,     setAutoCred]     = useState(null)
  const [loading,      setLoading]      = useState(false)
  const [templates,    setTemplates]    = useState([])

  const debounceRef    = useRef(null)
  const storeRef       = useRef(null)
  const templateStoreRef = useRef(null)

  const auth = new AuthModule({ workerUrl: config.workerUrl, appId: config.appId, appSecret: config.appSecret })

  // ── Store factories ───────────────────────────────────────────
  function _savesStore(nodeKey, idxId) {
    const s = new Store({ nodeKey, name: 'saves', appId: config.appId, options: { naming: 'id', prefix: 'cv-save', sealed: false, author: '' } })
    if (idxId) s._indexId = idxId
    return s
  }
  function _templatesStore(nodeKey) {
    return new Store({ nodeKey, name: 'templates', appId: config.appId, options: { naming: 'id', prefix: 'cv-tpl', sealed: false, author: '' } })
  }

  // ── On mount ─────────────────────────────────────────────────
  useEffect(() => {
    auth.loadCredentials('optional').then(c => { if (c) setAutoCred(c) }).catch(() => {})
    const p = new URLSearchParams(window.location.search)
    if (p.get('magic'))   _confirmMagicLink(p.get('magic'))
    if (p.get('recover')) _confirmRecovery(p.get('recover'))
  }, [])

  // ── Session → init stores + sync ─────────────────────────────
  useEffect(() => {
    if (session) {
      localStorage.setItem(KEY_SESSION, JSON.stringify(session))
      const idxId = readIndexId()
      storeRef.current       = _savesStore(session.nodeKey, idxId)
      templateStoreRef.current = _templatesStore(session.nodeKey)
      _loadCloudSaves()
      _loadTemplates()
      _syncLocalToCloud()
    } else {
      localStorage.removeItem(KEY_SESSION)
      storeRef.current = null
      templateStoreRef.current = null
      setCloudSaves([])
      setTemplates([])
    }
  }, [session])

  // ── LOCAL SNAPSHOT (always, with or without account) ─────────
  const _saveLocalSnap = useCallback((cv) => {
    const snap = { savedAt: new Date().toISOString(), cv, local: true, id: `local-${Date.now()}` }
    setLocalSnaps(prev => {
      const next = [snap, ...prev].slice(0, MAX_VERSIONS)
      writeLocalSnaps(next)
      return next
    })
  }, [])

  // ── AUTOSAVE (debounce — local always, cloud if connected) ────
  const autosave = useCallback((cv) => {
    if (debounceRef.current) clearTimeout(debounceRef.current)
    setSaveStatus('pending')
    debounceRef.current = setTimeout(() => _doSave(cv), DEBOUNCE_MS)
  }, [session])

  const _doSave = async (cv) => {
    setSaveStatus('saving')
    // Always save locally
    _saveLocalSnap(cv)
    // Cloud save if connected
    if (session?.nodeKey && storeRef.current) {
      try {
        const store = storeRef.current
        if (!store._indexId) {
          await store.init()
          setIndexId(store._indexId)
          localStorage.setItem(KEY_INDEX, store._indexId)
        }
        const savedAt = new Date().toISOString()
        const label   = `cv-save-${Date.now()}`
        const { recordId } = await store.store({ savedAt, label, cv }, { label })
        setCloudSaves(prev => {
          const next = [{ recordId, savedAt, label }, ...prev]
          if (next.length > MAX_VERSIONS) {
            const oldest = next[next.length - 1]
            store.remove(oldest.recordId).catch(() => {})
            return next.slice(0, MAX_VERSIONS)
          }
          return next
        })
      } catch (e) {
        console.warn('[GhostingDB] cloud save failed:', e.message)
      }
    }
    setSaveStatus('saved')
    setTimeout(() => setSaveStatus('idle'), 3000)
  }

  // ── Sync local → cloud on login ──────────────────────────────
  const _syncLocalToCloud = useCallback(async () => {
    const snaps = readLocalSnaps()
    if (!snaps.length || !storeRef.current) return
    const store = storeRef.current
    try {
      if (!store._indexId) { await store.init(); setIndexId(store._indexId); localStorage.setItem(KEY_INDEX, store._indexId) }
      for (const snap of snaps.slice(0, 3)) { // sync last 3 local snaps
        const savedAt = snap.savedAt
        const label   = `cv-sync-${Date.now()}`
        await store.store({ savedAt, label, cv: snap.cv }, { label })
      }
    } catch (e) { console.warn('[GhostingDB] sync failed:', e.message) }
    _loadCloudSaves()
  }, [])

  // ── Load cloud saves ──────────────────────────────────────────
  const _loadCloudSaves = useCallback(async () => {
    if (!session?.nodeKey || !storeRef.current) return
    setLoading(true)
    try {
      const records = await storeRef.current.list()
      const loaded  = []
      for (const rec of records) {
        try {
          const { data } = await storeRef.current.fetch(rec.recordId)
          if (data?.cv) loaded.push({ recordId: rec.recordId, savedAt: data.savedAt || null, label: data.label || rec.recordId })
        } catch {}
      }
      loaded.sort((a, b) => new Date(b.savedAt) - new Date(a.savedAt))
      setCloudSaves(loaded)
    } catch (e) { console.warn('[GhostingDB] load saves failed:', e.message) }
    finally     { setLoading(false) }
  }, [session])

  // ── Load templates ────────────────────────────────────────────
  const _loadTemplates = useCallback(async () => {
    if (!session?.nodeKey || !templateStoreRef.current) return
    try {
      const store   = templateStoreRef.current
      await store.init()
      const records = await store.list()
      const loaded  = []
      for (const rec of records) {
        try {
          const { data } = await store.fetch(rec.recordId)
          if (data?.cv) loaded.push({ recordId: rec.recordId, name: data.name || 'Template', cv: data.cv, createdAt: data.createdAt || null })
        } catch {}
      }
      setTemplates(loaded)
    } catch (e) { console.warn('[GhostingDB] load templates failed:', e.message) }
  }, [session])

  // ── Auth ──────────────────────────────────────────────────────
  async function _confirmMagicLink(token) {
    setLoading(true)
    try {
      const { email, nodeKey } = await auth.confirmMagicLink(token)
      await Promise.allSettled([auth.register(email, nodeKey), auth.saveCredentials(email, nodeKey)])
      window.history.replaceState({}, '', window.location.pathname)
      _openSession(email, nodeKey)
    } catch (e) { setAuthError(e.message || 'Invalid link'); setAuthStep('error') }
    finally     { setLoading(false) }
  }
  async function _confirmRecovery(token) {
    setLoading(true)
    try {
      const { email, nodeKey } = await auth.confirmRecovery(token)
      await auth.saveCredentials(email, nodeKey)
      window.history.replaceState({}, '', window.location.pathname)
      _openSession(email, nodeKey)
    } catch (e) { setAuthError(e.message || 'Invalid recovery link'); setAuthStep('error') }
    finally     { setLoading(false) }
  }
  function _openSession(email, nodeKey) { setSession({ email, nodeKey }); setAuthStep('idle'); setAuthError(null) }

  const sendMagicLink = async (email) => {
    setAuthError(null); setAuthStep('sending')
    try   { await auth.sendMagicLink(email, window.location.origin); setAuthStep('sent') }
    catch (e) { setAuthError(e.message); setAuthStep('error') }
  }
  const sendRecovery = async (email) => {
    setAuthError(null); setAuthStep('sending')
    try   { await auth.requestRecovery(email, window.location.origin); setAuthStep('recoverySent') }
    catch (e) { setAuthError(e.message); setAuthStep('error') }
  }
  const loginWithCredential = async (cred) => {
    setLoading(true)
    try {
      const r = await fetch(`https://api.telegra.ph/getAccountInfo?access_token=${cred.nodeKey}&fields=["short_name"]`).then(x => x.json())
      if (!r.ok) throw new Error('Session expired')
      _openSession(cred.email, cred.nodeKey)
    } catch { setAuthError('Session expired. Please log in again.'); setAutoCred(null) }
    finally  { setLoading(false) }
  }
  const logout = async () => {
    if (debounceRef.current) clearTimeout(debounceRef.current)
    await auth.clearCredentials()
    setSession(null); setCloudSaves([]); setIndexId(null); setTemplates([])
    setAuthStep('idle'); setAuthError(null); setSaveStatus('idle')
    localStorage.removeItem(KEY_INDEX)
  }

  // ── Restore ───────────────────────────────────────────────────
  const cloudLoad = async (recordId) => {
    if (!storeRef.current) throw new Error('Not connected')
    const { data } = await storeRef.current.fetch(recordId)
    return data?.cv
  }
  const localLoad = (id) => {
    const snap = localSnaps.find(s => s.id === id)
    return snap?.cv || null
  }

  // ── Delete ────────────────────────────────────────────────────
  const cloudDelete = async (recordId) => {
    if (!storeRef.current) return
    await storeRef.current.remove(recordId)
    setCloudSaves(prev => prev.filter(s => s.recordId !== recordId))
  }
  const localDelete = (id) => {
    setLocalSnaps(prev => { const next = prev.filter(s => s.id !== id); writeLocalSnaps(next); return next })
  }

  // ── Combined saves (cloud first, then local-only if no cloud) ─
  const saves = session ? cloudSaves : localSnaps

  return (
    <GhostingCtx.Provider value={{
      session, autoCred, authStep, authError, loading, saveStatus,
      sendMagicLink, sendRecovery, loginWithCredential, logout,
      setAuthStep, setAuthError,
      saves, localSnaps, cloudSaves, autosave,
      cloudLoad, localLoad, cloudDelete, localDelete,
      templates, refresh: _loadCloudSaves,
    }}>
      {children}
    </GhostingCtx.Provider>
  )
}

export const useGhosting = () => useContext(GhostingCtx)
