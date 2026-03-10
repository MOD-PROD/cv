/**
 * GhostingContext — intégration TelegraphDB v2 pour CV Editor
 * Auth : magic link via Worker + Google Password Manager
 * Stockage : Collection Telegraph
 */
import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { AuthModule, Collection, Telegraph, Crypto } from './telegraphdb.js'

const WORKER_URL  = 'https://telegraphdb-worker.gonzo-artistik.workers.dev'
const APP_ID      = 'cv-editor'
const APP_SECRET  = ''
const SESSION_KEY = 'tdb-session-cv'
const INDEX_KEY   = 'tdb-index-cv'

const GhostingCtx = createContext(null)

function loadSession()   { try { return JSON.parse(localStorage.getItem(SESSION_KEY)) } catch { return null } }
function loadIndexPath() { return localStorage.getItem(INDEX_KEY) || null }

export function GhostingProvider({ children }) {
  const [session,    setSession]    = useState(loadSession)
  const [indexPath,  setIndexPath]  = useState(loadIndexPath)
  const [cloudSaves, setCloudSaves] = useState([])
  const [loading,    setLoading]    = useState(false)
  const [cloudError, setCloudError] = useState(null)
  const [authStep,   setAuthStep]   = useState('idle')
  const [authError,  setAuthError]  = useState(null)
  const [autoCred,   setAutoCred]   = useState(null)

  const auth = new AuthModule({ workerUrl: WORKER_URL, appId: APP_ID, appSecret: APP_SECRET })

  useEffect(() => {
    auth.loadCredentials('optional').then(c => { if (c) setAutoCred(c) }).catch(() => {})
    const params = new URLSearchParams(window.location.search)
    const magic   = params.get('magic')
    const recover = params.get('recover')
    if (magic)   handleMagicConfirm(magic)
    if (recover) handleRecoverConfirm(recover)
  }, [])

  useEffect(() => {
    if (session) localStorage.setItem(SESSION_KEY, JSON.stringify(session))
    else         localStorage.removeItem(SESSION_KEY)
    if (session?.token) fetchCloudSaves(session.token, indexPath)
  }, [session])

  function getCollection(token, idxPath) {
    const col = new Collection({ token, name: 'saves', appName: APP_ID, options: { naming: 'prefix', prefix: 'cv-save' } })
    if (idxPath) col.indexPath = idxPath
    return col
  }

  const fetchCloudSaves = useCallback(async (token, idxPath) => {
    setLoading(true); setCloudError(null)
    try {
      const col   = getCollection(token, idxPath)
      const pages = await col.getAll()
      const saves = []
      for (const p of pages) {
        try {
          const path   = p.path || Telegraph.urlToPath(p.url)
          const result = await col.get(path)
          if (result.data?.cv) saves.push({ path, name: result.data?.name || path, savedAt: result.data?.savedAt || null })
        } catch {}
      }
      setCloudSaves(saves)
    } catch (e) { setCloudError(e.message) }
    finally { setLoading(false) }
  }, [])

  async function handleMagicConfirm(magicToken) {
    setLoading(true)
    try {
      const r = await fetch(`${WORKER_URL}/auth/magic/confirm?token=${magicToken}`)
      const d = await r.json()
      if (!d.ok) throw new Error(d.error)
      let token
      if (d.isNew) { token = d.token }
      else { const rk = await Crypto.deriveRecoveryKey(d.email); token = await Crypto.decrypt(d.encryptedToken, rk) }
      await Promise.allSettled([auth.register(d.email, token), auth.saveCredentials(d.email, token)])
      window.history.replaceState({}, '', window.location.pathname)
      openSession(d.email, token)
    } catch (e) { setAuthError(e.message || 'Lien invalide'); setAuthStep('error') }
    setLoading(false)
  }

  async function handleRecoverConfirm(recoveryToken) {
    setLoading(true)
    try {
      const r = await fetch(`${WORKER_URL}/auth/recover/confirm?token=${recoveryToken}`)
      const d = await r.json()
      if (!d.ok) throw new Error(d.error)
      const rk    = await Crypto.deriveRecoveryKey(d.email)
      const token = await Crypto.decrypt(d.encryptedToken, rk)
      await auth.saveCredentials(d.email, token)
      window.history.replaceState({}, '', window.location.pathname)
      openSession(d.email, token)
    } catch (e) { setAuthError(e.message || 'Lien invalide'); setAuthStep('error') }
    setLoading(false)
  }

  function openSession(email, token) { setSession({ email, token }); setAuthStep('idle'); setAuthError(null) }

  const sendMagicLink = async (email) => {
    setAuthError(null); setAuthStep('sending')
    try {
      const r = await fetch(`${WORKER_URL}/auth/magic/send`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-App-Id': APP_ID }, body: JSON.stringify({ email, appId: APP_ID, baseUrl: window.location.origin }) })
      const d = await r.json()
      if (!d.ok) throw new Error(d.error)
      setAuthStep('sent')
    } catch (e) { setAuthError(e.message); setAuthStep('error') }
  }

  const sendRecovery = async (email) => {
    setAuthError(null); setAuthStep('sending')
    try {
      const r = await fetch(`${WORKER_URL}/auth/recover/request`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-App-Id': APP_ID }, body: JSON.stringify({ email, appId: APP_ID, baseUrl: window.location.origin }) })
      const d = await r.json()
      if (!d.ok) throw new Error(d.error)
      setAuthStep('recoverySent')
    } catch (e) { setAuthError(e.message); setAuthStep('error') }
  }

  const loginWithCredential = async (cred) => {
    setLoading(true)
    try { await Telegraph.getAccount(cred.token); openSession(cred.email, cred.token) }
    catch { setAuthError('Token invalide.'); setAutoCred(null) }
    setLoading(false)
  }

  const logout = async () => {
    await auth.logout()
    setSession(null); setCloudSaves([]); setIndexPath(null)
    localStorage.removeItem(INDEX_KEY)
    setAuthStep('idle'); setAuthError(null)
  }

  const cloudSave = async (cv) => {
    if (!session?.token) throw new Error('Non connecté')
    setLoading(true); setCloudError(null)
    try {
      const col = getCollection(session.token, indexPath)
      if (!indexPath) {
        await col.init()
        setIndexPath(col.indexPath)
        localStorage.setItem(INDEX_KEY, col.indexPath)
      }
      const name = [cv.prenom, cv.nom].filter(Boolean).join(' ') || 'Sauvegarde'
      const data = { name, savedAt: new Date().toISOString(), cv }
      const res  = await col.add(data, { title: `cv-save-${Date.now()}` })
      setCloudSaves(prev => [...prev, { path: res.path, name, savedAt: data.savedAt }])
    } catch (e) { setCloudError(e.message); throw e }
    finally { setLoading(false) }
  }

  const cloudLoad = async (path) => {
    if (!session?.token) throw new Error('Non connecté')
    setLoading(true); setCloudError(null)
    try { const col = getCollection(session.token, indexPath); const r = await col.get(path); return r.data?.cv }
    catch (e) { setCloudError(e.message); throw e }
    finally { setLoading(false) }
  }

  const cloudDelete = async (path) => {
    if (!session?.token) throw new Error('Non connecté')
    setLoading(true); setCloudError(null)
    try { const col = getCollection(session.token, indexPath); await col.clear(path); setCloudSaves(prev => prev.filter(s => s.path !== path)) }
    catch (e) { setCloudError(e.message); throw e }
    finally { setLoading(false) }
  }

  const refreshCloud = () => { if (session?.token) fetchCloudSaves(session.token, indexPath) }

  return (
    <GhostingCtx.Provider value={{ session, autoCred, authStep, authError, loading, sendMagicLink, sendRecovery, loginWithCredential, logout, setAuthStep, setAuthError, cloudSaves, cloudError, cloudSave, cloudLoad, cloudDelete, refreshCloud }}>
      {children}
    </GhostingCtx.Provider>
  )
}

export function useGhosting() { return useContext(GhostingCtx) }
