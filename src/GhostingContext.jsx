/**
 * GhostingContext — CV Editor cloud saves
 * Autosave (debounce 2s) + 10 versions rotation
 * Uses GhostingDB SDK v1.1
 */
import { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react'
import { AuthModule, Store } from './ghostingdb.js'
import config from './ghostingdb.config.js'

const KEY_SESSION  = 'gdb-session'
const KEY_INDEX    = 'gdb-index'
const MAX_VERSIONS = 10
const DEBOUNCE_MS  = 2000

const GhostingCtx = createContext(null)

function readSession() { try { return JSON.parse(localStorage.getItem(KEY_SESSION)) } catch { return null } }
function readIndexId() { return localStorage.getItem(KEY_INDEX) || null }

export function GhostingProvider({ children }) {
  const [session,    setSession]    = useState(readSession)
  const [indexId,    setIndexId]    = useState(readIndexId)
  const [saves,      setSaves]      = useState([])
  const [saveStatus, setSaveStatus] = useState('idle') // idle | pending | saving | saved | error
  const [authStep,   setAuthStep]   = useState('idle') // idle | sending | sent | recoverySent | error
  const [authError,  setAuthError]  = useState(null)
  const [autoCred,   setAutoCred]   = useState(null)
  const [loading,    setLoading]    = useState(false)

  const debounceRef = useRef(null)
  const storeRef    = useRef(null)

  const auth = new AuthModule({
    workerUrl: config.workerUrl,
    appId:     config.appId,
    appSecret: config.appSecret,
  })

  // ── Store factory ─────────────────────────────────────────────
  function _store(nodeKey, idxId) {
    const s = new Store({
      nodeKey,
      name:    'saves',
      appId:   config.appId,
      options: { naming: 'id', prefix: 'cv-save', sealed: false, author: '' },
    })
    if (idxId) s._indexId = idxId
    return s
  }

  // ── On mount ─────────────────────────────────────────────────
  useEffect(() => {
    auth.loadCredentials('optional').then(c => { if (c) setAutoCred(c) }).catch(() => {})
    const p = new URLSearchParams(window.location.search)
    if (p.get('magic'))   _confirmMagicLink(p.get('magic'))
    if (p.get('recover')) _confirmRecovery(p.get('recover'))
  }, [])

  // ── Session change → init store + load saves ─────────────────
  useEffect(() => {
    if (session) {
      localStorage.setItem(KEY_SESSION, JSON.stringify(session))
      storeRef.current = _store(session.nodeKey, readIndexId())
      _loadSaves()
    } else {
      localStorage.removeItem(KEY_SESSION)
      storeRef.current = null
      setSaves([])
    }
  }, [session])

  // ── Load saves ────────────────────────────────────────────────
  const _loadSaves = useCallback(async () => {
    if (!session?.nodeKey) return
    setLoading(true)
    try {
      const store   = storeRef.current
      const records = await store.list()
      const loaded  = []
      for (const rec of records) {
        try {
          const { data } = await store.fetch(rec.recordId)
          if (data?.cv) loaded.push({
            recordId: rec.recordId,
            savedAt:  data.savedAt || rec.created || null,
            label:    data.label   || rec.label   || rec.recordId,
          })
        } catch {}
      }
      loaded.sort((a, b) => new Date(b.savedAt) - new Date(a.savedAt))
      setSaves(loaded)
    } catch (e) {
      console.warn('[GhostingDB] load saves failed:', e.message)
    } finally {
      setLoading(false)
    }
  }, [session])

  // ── AUTOSAVE ──────────────────────────────────────────────────
  const autosave = useCallback((cv) => {
    if (!session?.nodeKey) return
    if (debounceRef.current) clearTimeout(debounceRef.current)
    setSaveStatus('pending')
    debounceRef.current = setTimeout(() => _doSave(cv), DEBOUNCE_MS)
  }, [session])

  const _doSave = async (cv) => {
    setSaveStatus('saving')
    try {
      const store = storeRef.current

      // Init index on very first save
      if (!store._indexId) {
        await store.init()
        setIndexId(store._indexId)
        localStorage.setItem(KEY_INDEX, store._indexId)
      }

      const savedAt = new Date().toISOString()
      const label   = `cv-save-${Date.now()}`
      const { recordId } = await store.store({ savedAt, label, cv }, { label })

      setSaves(prev => {
        const next = [{ recordId, savedAt, label }, ...prev]
        // Ghost oldest if over limit
        if (next.length > MAX_VERSIONS) {
          const oldest = next[next.length - 1]
          store.remove(oldest.recordId).catch(() => {})
          return next.slice(0, MAX_VERSIONS)
        }
        return next
      })

      setSaveStatus('saved')
      setTimeout(() => setSaveStatus('idle'), 3000)
    } catch (e) {
      console.warn('[GhostingDB] autosave failed:', e.message)
      setSaveStatus('error')
      setTimeout(() => setSaveStatus('idle'), 4000)
    }
  }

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

  function _openSession(email, nodeKey) {
    setSession({ email, nodeKey })
    setAuthStep('idle')
    setAuthError(null)
  }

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
    setSession(null); setSaves([]); setIndexId(null)
    setAuthStep('idle'); setAuthError(null); setSaveStatus('idle')
    localStorage.removeItem(KEY_INDEX)
  }

  // ── Cloud: restore a version ──────────────────────────────────
  const cloudLoad = async (recordId) => {
    if (!session?.nodeKey) throw new Error('Not connected')
    const { data } = await storeRef.current.fetch(recordId)
    return data?.cv
  }

  // ── Cloud: delete a version ───────────────────────────────────
  const cloudDelete = async (recordId) => {
    if (!session?.nodeKey) throw new Error('Not connected')
    await storeRef.current.remove(recordId)
    setSaves(prev => prev.filter(s => s.recordId !== recordId))
  }

  return (
    <GhostingCtx.Provider value={{
      session, autoCred, authStep, authError, loading, saveStatus,
      sendMagicLink, sendRecovery, loginWithCredential, logout,
      setAuthStep, setAuthError,
      saves, autosave, cloudLoad, cloudDelete,
      refresh: _loadSaves,
    }}>
      {children}
    </GhostingCtx.Provider>
  )
}

export const useGhosting = () => useContext(GhostingCtx)
