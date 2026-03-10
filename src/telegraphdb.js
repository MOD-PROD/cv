/**
 * TelegraphDB SDK v2
 * Backend universel sans serveur — Telegraph + Cloudflare KV
 */

// ============================================================
// CRYPTO
// ============================================================
export const Crypto = {
  async generateKey(password, salt = 'telegraphdb-v2') {
    const enc = new TextEncoder()
    const km = await crypto.subtle.importKey('raw', enc.encode(password), { name: 'PBKDF2' }, false, ['deriveKey'])
    return crypto.subtle.deriveKey(
      { name: 'PBKDF2', salt: enc.encode(salt), iterations: 150000, hash: 'SHA-256' },
      km, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']
    )
  },

  async encrypt(text, password) {
    const key = await this.generateKey(password)
    const iv = crypto.getRandomValues(new Uint8Array(12))
    const enc = new TextEncoder()
    const encrypted = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(text))
    const out = new Uint8Array(12 + encrypted.byteLength)
    out.set(iv); out.set(new Uint8Array(encrypted), 12)
    return btoa(String.fromCharCode(...out))
  },

  async decrypt(b64, password) {
    const key = await this.generateKey(password)
    const buf = new Uint8Array(atob(b64).split('').map(c => c.charCodeAt(0)))
    const decrypted = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: buf.slice(0, 12) }, key, buf.slice(12))
    return new TextDecoder().decode(decrypted)
  },

  async deriveRecoveryKey(email) {
    const enc = new TextEncoder()
    const km = await crypto.subtle.importKey('raw', enc.encode(email.toLowerCase()), { name: 'PBKDF2' }, false, ['deriveKey'])
    const key = await crypto.subtle.deriveKey(
      { name: 'PBKDF2', salt: enc.encode('telegraphdb-recovery-v2'), iterations: 150000, hash: 'SHA-256' },
      km, { name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']
    )
    const raw = await crypto.subtle.exportKey('raw', key)
    return btoa(String.fromCharCode(...new Uint8Array(raw)))
  }
}

// ============================================================
// TELEGRAPH API
// ============================================================
const TG = 'https://api.telegra.ph'

export const Telegraph = {
  async createAccount(shortName = 'TelegraphDB') {
    const r = await fetch(`${TG}/createAccount?short_name=${encodeURIComponent(shortName)}&author_name=${encodeURIComponent(shortName)}&author_url=`)
    const d = await r.json()
    if (d.ok) return d.result.access_token
    throw new Error('Impossible de créer le compte Telegraph')
  },

  async getAccount(token) {
    const r = await fetch(`${TG}/getAccountInfo?access_token=${token}&fields=["short_name","author_name","page_count"]`)
    const d = await r.json()
    if (d.ok) return d.result
    throw new Error('Token Telegraph invalide')
  },

  async createPage(token, { title, content, authorName = '', authorUrl = '' }) {
    const body = new URLSearchParams({
      access_token: token, title,
      author_name: authorName, author_url: authorUrl,
      content: JSON.stringify(content), return_content: 'false'
    })
    const r = await fetch(`${TG}/createPage`, { method: 'POST', body })
    const d = await r.json()
    if (d.ok) return d.result
    throw new Error(d.error || 'Erreur createPage')
  },

  async editPage(token, path, { title, content, authorName = '', authorUrl = '' }) {
    const body = new URLSearchParams({
      access_token: token, path, title,
      author_name: authorName, author_url: authorUrl,
      content: JSON.stringify(content), return_content: 'false'
    })
    const r = await fetch(`${TG}/editPage`, { method: 'POST', body })
    const d = await r.json()
    if (d.ok) return d.result
    throw new Error(d.error || 'Erreur editPage')
  },

  async getPage(path) {
    const r = await fetch(`${TG}/getPage/${path}?return_content=true`)
    const d = await r.json()
    if (d.ok) return d.result
    throw new Error('Page introuvable')
  },

  async getPageList(token, { limit = 50, offset = 0 } = {}) {
    const r = await fetch(`${TG}/getPageList?access_token=${token}&limit=${limit}&offset=${offset}`)
    const d = await r.json()
    if (d.ok) return d.result
    throw new Error(d.error || 'Erreur getPageList')
  },

  urlToPath: (url) => url.replace(/https?:\/\/telegra\.ph\//, '')
}

// ============================================================
// CONTENT HELPERS
// ============================================================
export const Content = {
  serialize(data, { encrypted = false, type = 'json' } = {}) {
    const meta = { telegraphdb: true, type, encrypted, createdAt: new Date().toISOString(), version: '2.0' }
    return [
      { tag: 'p', children: [`[TelegraphDB v2] type:${type} encrypted:${encrypted}`] },
      { tag: 'code', children: [JSON.stringify(meta)] },
      { tag: 'p', children: [''] },
      { tag: 'blockquote', children: [typeof data === 'string' ? data : JSON.stringify(data)] }
    ]
  },

  deserialize(nodes) {
    let meta = null, payload = null
    for (const node of (nodes || [])) {
      if (node.tag === 'code' && node.children?.[0]) { try { meta = JSON.parse(node.children[0]) } catch {} }
      if (node.tag === 'blockquote' && node.children?.[0]) { payload = node.children[0] }
    }
    return { meta, payload }
  },

  serializeIndex(colMeta) {
    return [
      { tag: 'h3', children: [`📚 ${colMeta.name}`] },
      { tag: 'code', children: [JSON.stringify({ ...colMeta, telegraphdbIndex: true })] },
      { tag: 'p', children: [''] },
      { tag: 'blockquote', children: [JSON.stringify(colMeta.pages || [])] }
    ]
  },

  deserializeIndex(nodes) {
    let meta = null, pages = []
    for (const node of (nodes || [])) {
      if (node.tag === 'code' && node.children?.[0]) { try { meta = JSON.parse(node.children[0]) } catch {} }
      if (node.tag === 'blockquote' && node.children?.[0]) { try { pages = JSON.parse(node.children[0]) } catch {} }
    }
    return { meta, pages }
  }
}

// ============================================================
// COLLECTION
// ============================================================
export class Collection {
  constructor({ token, name, appName, options = {} }) {
    this.token = token
    this.name = name
    this.appName = appName
    this.options = { encrypted: false, password: null, naming: 'auto', prefix: name, authorName: '', authorUrl: '', ...options }
    this.indexPath = null
  }

  generateTitle(custom = null) {
    const date = new Date().toISOString().split('T')[0]
    switch (this.options.naming) {
      case 'date':   return `${this.options.prefix}-${date}`
      case 'prefix': return `${this.options.prefix}-${Date.now()}`
      default:       return custom || `${this.options.prefix}-${Date.now()}`
    }
  }

  async init(indexPath = null) {
    if (indexPath) { this.indexPath = indexPath; return this }
    const p = await Telegraph.createPage(this.token, {
      title: `INDEX-${this.appName}-${this.name}`,
      content: Content.serializeIndex({ name: this.name, appName: this.appName, options: this.options, createdAt: new Date().toISOString(), pages: [] }),
      authorName: this.options.authorName
    })
    this.indexPath = Telegraph.urlToPath(p.url)
    return this
  }

  async add(data, { title = null, encrypted = null, password = null } = {}) {
    const isEncrypted = encrypted ?? this.options.encrypted
    const pass = password ?? this.options.password
    const pageTitle = this.generateTitle(title)
    let payload = typeof data === 'string' ? data : JSON.stringify(data)
    if (isEncrypted && pass) payload = await Crypto.encrypt(payload, pass)
    const content = Content.serialize(payload, { encrypted: isEncrypted, type: typeof data === 'string' ? 'text' : 'json' })
    const page = await Telegraph.createPage(this.token, { title: pageTitle, content, authorName: this.options.authorName })
    if (this.indexPath) await this._updateIndex({ url: page.url, title: pageTitle, createdAt: new Date().toISOString(), encrypted: isEncrypted })
    return { url: page.url, path: Telegraph.urlToPath(page.url), title: pageTitle }
  }

  async get(path, { password = null } = {}) {
    const page = await Telegraph.getPage(path)
    const { meta, payload } = Content.deserialize(page.content)
    if (!payload) throw new Error('Contenu introuvable')
    const pass = password ?? this.options.password
    if (meta?.encrypted && pass) {
      const dec = await Crypto.decrypt(payload, pass)
      try { return { meta, data: JSON.parse(dec), raw: dec, title: page.title } } catch { return { meta, data: dec, raw: dec, title: page.title } }
    }
    try { return { meta, data: JSON.parse(payload), raw: payload, title: page.title } } catch { return { meta, data: payload, raw: payload, title: page.title } }
  }

  async update(path, data, { title = null, password = null, encrypted = null } = {}) {
    const isEncrypted = encrypted ?? this.options.encrypted
    const pass = password ?? this.options.password
    let payload = typeof data === 'string' ? data : JSON.stringify(data)
    if (isEncrypted && pass) payload = await Crypto.encrypt(payload, pass)
    const content = Content.serialize(payload, { encrypted: isEncrypted, type: typeof data === 'string' ? 'text' : 'json' })
    const pageTitle = title || path.split('/').pop()
    const page = await Telegraph.editPage(this.token, path, { title: pageTitle, content, authorName: this.options.authorName })
    return { url: page.url, path }
  }

  // Vider une page (Telegraph ne supporte pas la suppression)
  async clear(path) {
    const page = await Telegraph.getPage(path)
    await Telegraph.editPage(this.token, path, {
      title: page.title,
      content: [{ tag: 'p', children: ['[supprimé]'] }],
      authorName: this.options.authorName
    })
    // Retirer de l'index
    if (this.indexPath) await this._removeFromIndex(path)
    return true
  }

  // Vider toutes les pages de la collection
  async clearAll() {
    const pages = await this.getAll()
    const results = []
    for (const p of pages) {
      try {
        const path = Telegraph.urlToPath(p.url || `https://telegra.ph/${p.path}`)
        await this.clear(path)
        results.push({ path, ok: true })
      } catch (e) { results.push({ path: p.url, ok: false, error: e.message }) }
    }
    return results
  }

  async getAll() {
    if (!this.indexPath) {
      const result = await Telegraph.getPageList(this.token)
      return (result.pages || []).filter(p => p.title.startsWith(this.options.prefix))
    }
    const indexPage = await Telegraph.getPage(this.indexPath)
    const { pages } = Content.deserializeIndex(indexPage.content)
    return pages
  }

  async link(pathA, pathB, { label = '→ Lien' } = {}) {
    const pageA = await Telegraph.getPage(pathA)
    const linkNode = { tag: 'p', children: [{ tag: 'a', attrs: { href: `https://telegra.ph/${pathB}` }, children: [label] }] }
    await Telegraph.editPage(this.token, pathA, { title: pageA.title, content: [...pageA.content, linkNode], authorName: this.options.authorName })
    return true
  }

  async _updateIndex(pageInfo) {
    try {
      const indexPage = await Telegraph.getPage(this.indexPath)
      const { meta, pages } = Content.deserializeIndex(indexPage.content)
      pages.push(pageInfo)
      await Telegraph.editPage(this.token, this.indexPath, {
        title: `INDEX-${this.appName}-${this.name}`,
        content: Content.serializeIndex({ ...meta, pages }),
        authorName: this.options.authorName
      })
    } catch (e) { console.warn('Index update failed:', e) }
  }

  async _removeFromIndex(path) {
    try {
      const indexPage = await Telegraph.getPage(this.indexPath)
      const { meta, pages } = Content.deserializeIndex(indexPage.content)
      const filtered = pages.filter(p => !p.url?.includes(path))
      await Telegraph.editPage(this.token, this.indexPath, {
        title: `INDEX-${this.appName}-${this.name}`,
        content: Content.serializeIndex({ ...meta, pages: filtered }),
        authorName: this.options.authorName
      })
    } catch (e) { console.warn('Index remove failed:', e) }
  }
}

// ============================================================
// AUTH MODULE
// ============================================================
export class AuthModule {
  constructor({ workerUrl, appId, appSecret }) {
    this.workerUrl = workerUrl
    this.appId = appId
    this.appSecret = appSecret
  }

  headers() {
    return {
      'Content-Type': 'application/json',
      'X-App-Id': this.appId || '',
      'X-App-Secret': this.appSecret || ''
    }
  }

  // Envoyer code de vérification email (création de compte)
  async sendVerificationCode(email) {
    const r = await fetch(`${this.workerUrl}/auth/verify/send`, {
      method: 'POST', headers: this.headers(),
      body: JSON.stringify({ email, appId: this.appId })
    })
    const d = await r.json()
    if (!d.ok) throw new Error(d.error || 'Erreur envoi code')
    return true
  }

  // Confirmer le code → crée le compte Telegraph + retourne le token
  async confirmVerificationCode(email, code) {
    const r = await fetch(`${this.workerUrl}/auth/verify/confirm`, {
      method: 'POST', headers: this.headers(),
      body: JSON.stringify({ email, code, appId: this.appId })
    })
    const d = await r.json()
    if (!d.ok) throw new Error(d.error || 'Code invalide')
    return d.token // token Telegraph en clair
  }

  // Sauvegarder token chiffré dans KV
  async register(email, token) {
    const recoveryKey = await Crypto.deriveRecoveryKey(email)
    const encryptedToken = await Crypto.encrypt(token, recoveryKey)
    const r = await fetch(`${this.workerUrl}/auth/register`, {
      method: 'POST', headers: this.headers(),
      body: JSON.stringify({ email, encryptedToken, appId: this.appId })
    })
    const d = await r.json()
    if (!d.ok) throw new Error(d.error || 'Erreur register')
    return true
  }

  // Demander récupération de compte par email
  async recoverRequest(email, baseUrl) {
    const r = await fetch(`${this.workerUrl}/auth/recover/request`, {
      method: 'POST', headers: this.headers(),
      body: JSON.stringify({ email, appId: this.appId, baseUrl })
    })
    const d = await r.json()
    if (!d.ok) throw new Error(d.error || 'Compte introuvable')
    return true
  }

  // Confirmer récupération via token URL
  async recoverConfirm(recoveryToken) {
    const r = await fetch(`${this.workerUrl}/auth/recover/confirm?token=${recoveryToken}`)
    const d = await r.json()
    if (!d.ok) throw new Error(d.error || 'Lien invalide ou expiré')
    const recoveryKey = await Crypto.deriveRecoveryKey(d.email)
    const token = await Crypto.decrypt(d.encryptedToken, recoveryKey)
    return { email: d.email, token }
  }

  // Google Password Manager
  async saveCredentials(email, token) {
    if (!window.PasswordCredential) return false
    try {
      await navigator.credentials.store(new PasswordCredential({ id: email, password: token, name: email }))
      return true
    } catch { return false }
  }

  async loadCredentials(mediation = 'optional') {
    if (!window.PasswordCredential) return null
    try {
      const c = await navigator.credentials.get({ password: true, mediation })
      return c?.type === 'password' ? { email: c.id, token: c.password } : null
    } catch { return null }
  }

  async logout() { try { await navigator.credentials.preventSilentAccess() } catch {} }
}

// ============================================================
// MAIN CLASS
// ============================================================
export default class TelegraphDB {
  constructor({ token, workerUrl, appId = 'default', appSecret = '' }) {
    this.token = token
    this.workerUrl = workerUrl
    this.appId = appId
    this.appSecret = appSecret
    this._collections = {}
    this.auth = new AuthModule({ workerUrl, appId, appSecret })
  }

  collection(name, options = {}) {
    if (!this._collections[name]) {
      this._collections[name] = new Collection({ token: this.token, name, appName: this.appId, options })
    }
    return this._collections[name]
  }

  async initCollection(name, options = {}, indexPath = null) {
    const col = this.collection(name, options)
    await col.init(indexPath)
    return col
  }

  async getAccountInfo() { return Telegraph.getAccount(this.token) }
  async getAllPages(opts = {}) { return Telegraph.getPageList(this.token, opts) }
  async encrypt(data, password) { return Crypto.encrypt(typeof data === 'string' ? data : JSON.stringify(data), password) }
  async decrypt(b64, password) { const r = await Crypto.decrypt(b64, password); try { return JSON.parse(r) } catch { return r } }
}
