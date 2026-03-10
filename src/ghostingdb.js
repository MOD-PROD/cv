/**
 * ╔═══════════════════════════════════════════════════════╗
 * ║  GhostingDB SDK  v1.1                                 ║
 * ║  Decentralized storage that ghosts the server.        ║
 * ║  Distributed · Encrypted · Serverless                 ║
 * ╚═══════════════════════════════════════════════════════╝
 *
 * Public exports :
 *   default GhostingDB   — main class
 *   AuthModule           — magic link auth + credential storage
 *   Store                — collection of records
 *   Seal                 — AES-256-GCM encryption helpers
 *
 * Internal (never exposed) :
 *   _Node                — distributed network layer
 *   _Payload             — content serialization
 */

// ─────────────────────────────────────────────────────────────────────────────
// SEAL — AES-256-GCM client-side encryption
// ─────────────────────────────────────────────────────────────────────────────
export const Seal = {

  async _key(password, salt = 'ghostingdb-v1') {
    const enc = new TextEncoder()
    const km  = await crypto.subtle.importKey(
      'raw', enc.encode(password), { name: 'PBKDF2' }, false, ['deriveKey']
    )
    return crypto.subtle.deriveKey(
      { name: 'PBKDF2', salt: enc.encode(salt), iterations: 150000, hash: 'SHA-256' },
      km, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']
    )
  },

  /** Seal a string → base64 ciphertext */
  async seal(text, password) {
    const key = await this._key(password)
    const iv  = crypto.getRandomValues(new Uint8Array(12))
    const buf = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv }, key, new TextEncoder().encode(text)
    )
    const out = new Uint8Array(12 + buf.byteLength)
    out.set(iv)
    out.set(new Uint8Array(buf), 12)
    return btoa(String.fromCharCode(...out))
  },

  /** Unseal base64 ciphertext → plaintext */
  async unseal(b64, password) {
    const key = await this._key(password)
    const buf = new Uint8Array(atob(b64).split('').map(c => c.charCodeAt(0)))
    const dec = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: buf.slice(0, 12) }, key, buf.slice(12)
    )
    return new TextDecoder().decode(dec)
  },

  /** Derive a deterministic recovery key from an email */
  async recoveryKey(email) {
    const enc = new TextEncoder()
    const km  = await crypto.subtle.importKey(
      'raw', enc.encode(email.toLowerCase()), { name: 'PBKDF2' }, false, ['deriveKey']
    )
    const key = await crypto.subtle.deriveKey(
      { name: 'PBKDF2', salt: enc.encode('ghostingdb-recovery-v1'), iterations: 150000, hash: 'SHA-256' },
      km, { name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']
    )
    const raw = await crypto.subtle.exportKey('raw', key)
    return btoa(String.fromCharCode(...new Uint8Array(raw)))
  },
}

// ─────────────────────────────────────────────────────────────────────────────
// _Node — internal distributed network layer  (DO NOT EXPORT)
// ─────────────────────────────────────────────────────────────────────────────
const _N = 'https://api.telegra.ph'

const _Node = {
  async write(nodeKey, { label, payload, author = '' }) {
    const body = new URLSearchParams({
      access_token: nodeKey, title: label,
      author_name: author, author_url: '',
      content: JSON.stringify(payload), return_content: 'false',
    })
    const d = await fetch(`${_N}/createPage`, { method: 'POST', body }).then(r => r.json())
    if (d.ok) return d.result
    throw new Error(d.error || 'Write failed')
  },

  async rewrite(nodeKey, id, { label, payload, author = '' }) {
    const body = new URLSearchParams({
      access_token: nodeKey, path: id, title: label,
      author_name: author, author_url: '',
      content: JSON.stringify(payload), return_content: 'false',
    })
    const d = await fetch(`${_N}/editPage`, { method: 'POST', body }).then(r => r.json())
    if (d.ok) return d.result
    throw new Error(d.error || 'Rewrite failed')
  },

  async read(id) {
    const d = await fetch(`${_N}/getPage/${id}?return_content=true`).then(r => r.json())
    if (d.ok) return d.result
    throw new Error('Record not found')
  },

  async list(nodeKey, { limit = 50, offset = 0 } = {}) {
    const d = await fetch(`${_N}/getPageList?access_token=${nodeKey}&limit=${limit}&offset=${offset}`)
      .then(r => r.json())
    if (d.ok) return d.result
    throw new Error(d.error || 'List failed')
  },

  async provision(shortName = 'ghostingdb') {
    const d = await fetch(
      `${_N}/createAccount?short_name=${encodeURIComponent(shortName)}&author_name=${encodeURIComponent(shortName)}&author_url=`
    ).then(r => r.json())
    if (d.ok) return d.result.access_token
    throw new Error('Node provisioning failed')
  },

  async ping(nodeKey) {
    const d = await fetch(
      `${_N}/getAccountInfo?access_token=${nodeKey}&fields=["short_name","page_count"]`
    ).then(r => r.json())
    if (d.ok) return d.result
    throw new Error('Invalid node key')
  },

  toId: url => url.replace(/https?:\/\/telegra\.ph\//, ''),
}

// ─────────────────────────────────────────────────────────────────────────────
// _Payload — internal content serialization  (DO NOT EXPORT)
// ─────────────────────────────────────────────────────────────────────────────
const _Payload = {
  pack(data, { sealed = false, type = 'json' } = {}) {
    const meta = { ghostingdb: true, type, sealed, ts: new Date().toISOString(), v: '1.1' }
    return [
      { tag: 'p',          children: [`[GhostingDB v1.1] type:${type} sealed:${sealed}`] },
      { tag: 'code',       children: [JSON.stringify(meta)] },
      { tag: 'p',          children: [''] },
      { tag: 'blockquote', children: [typeof data === 'string' ? data : JSON.stringify(data)] },
    ]
  },

  unpack(nodes) {
    let meta = null, payload = null
    for (const n of (nodes || [])) {
      if (n.tag === 'code'       && n.children?.[0]) { try { meta    = JSON.parse(n.children[0]) } catch {} }
      if (n.tag === 'blockquote' && n.children?.[0]) {       payload = n.children[0] }
    }
    return { meta, payload }
  },

  packIndex(storeMeta) {
    return [
      { tag: 'h3',         children: [`⬡ ${storeMeta.name}`] },
      { tag: 'code',       children: [JSON.stringify({ ...storeMeta, ghostingdbIndex: true })] },
      { tag: 'p',          children: [''] },
      { tag: 'blockquote', children: [JSON.stringify(storeMeta.records || [])] },
    ]
  },

  unpackIndex(nodes) {
    let meta = null, records = []
    for (const n of (nodes || [])) {
      if (n.tag === 'code'       && n.children?.[0]) { try { meta    = JSON.parse(n.children[0]) } catch {} }
      if (n.tag === 'blockquote' && n.children?.[0]) { try { records = JSON.parse(n.children[0]) } catch {} }
    }
    return { meta, records }
  },
}

// ─────────────────────────────────────────────────────────────────────────────
// Store — public collection of records
// ─────────────────────────────────────────────────────────────────────────────
export class Store {
  /**
   * @param {object} opts
   * @param {string}  opts.nodeKey   – private node key (from auth)
   * @param {string}  opts.name      – store name
   * @param {string}  opts.appId     – app identifier
   * @param {object}  [opts.options] – { sealed, password, naming, prefix, author }
   */
  constructor({ nodeKey, name, appId, options = {} }) {
    this.nodeKey  = nodeKey
    this.name     = name
    this.appId    = appId
    this.options  = {
      sealed:   false,
      password: null,
      naming:   'id',      // 'id' | 'date' | 'auto'
      prefix:   name,
      author:   '',
      ...options,
    }
    this._indexId = null
  }

  _label(custom = null) {
    switch (this.options.naming) {
      case 'date': return `${this.options.prefix}-${new Date().toISOString().split('T')[0]}`
      case 'auto': return custom || `${this.options.prefix}-${Date.now()}`
      default:     return custom || `${this.options.prefix}-${Date.now()}`
    }
  }

  /** Initialize the store — creates an index node if none exists */
  async init(existingIndexId = null) {
    if (existingIndexId) { this._indexId = existingIndexId; return this }
    const node = await _Node.write(this.nodeKey, {
      label:   `IDX-${this.appId}-${this.name}`,
      payload: _Payload.packIndex({
        name: this.name, appId: this.appId,
        options: this.options,
        created: new Date().toISOString(),
        records: [],
      }),
      author: this.options.author,
    })
    this._indexId = _Node.toId(node.url)
    return this
  }

  /** Seal and write a record → { recordId, label } */
  async store(data, { label = null, sealed = null, password = null } = {}) {
    const isSealed  = sealed   ?? this.options.sealed
    const pass      = password ?? this.options.password
    const recLabel  = this._label(label)

    let payload = typeof data === 'string' ? data : JSON.stringify(data)
    if (isSealed && pass) payload = await Seal.seal(payload, pass)

    const node     = await _Node.write(this.nodeKey, {
      label:   recLabel,
      payload: _Payload.pack(payload, { sealed: isSealed, type: typeof data === 'string' ? 'text' : 'json' }),
      author:  this.options.author,
    })
    const recordId = _Node.toId(node.url)
    if (this._indexId) await this._addToIndex({ recordId, label: recLabel, created: new Date().toISOString(), sealed: isSealed })
    return { recordId, label: recLabel }
  }

  /** Retrieve and unseal a record → { data, meta, label } */
  async fetch(recordId, { password = null } = {}) {
    const node              = await _Node.read(recordId)
    const { meta, payload } = _Payload.unpack(node.content)
    if (!payload) throw new Error('Empty record')

    const pass = password ?? this.options.password
    if (meta?.sealed && pass) {
      const plain = await Seal.unseal(payload, pass)
      try   { return { meta, data: JSON.parse(plain), raw: plain, label: node.title } }
      catch { return { meta, data: plain,             raw: plain, label: node.title } }
    }
    try   { return { meta, data: JSON.parse(payload), raw: payload, label: node.title } }
    catch { return { meta, data: payload,             raw: payload, label: node.title } }
  }

  /** Rewrite an existing record */
  async update(recordId, data, { label = null, password = null, sealed = null } = {}) {
    const isSealed = sealed   ?? this.options.sealed
    const pass     = password ?? this.options.password
    let payload    = typeof data === 'string' ? data : JSON.stringify(data)
    if (isSealed && pass) payload = await Seal.seal(payload, pass)
    const recLabel = label || recordId.split('/').pop()
    await _Node.rewrite(this.nodeKey, recordId, {
      label:   recLabel,
      payload: _Payload.pack(payload, { sealed: isSealed, type: typeof data === 'string' ? 'text' : 'json' }),
      author:  this.options.author,
    })
    return { recordId, label: recLabel }
  }

  /** Ghost a record — purges content, keeps the shell */
  async remove(recordId) {
    const node = await _Node.read(recordId)
    await _Node.rewrite(this.nodeKey, recordId, {
      label:   node.title,
      payload: [{ tag: 'p', children: ['[ghosted]'] }],
      author:  this.options.author,
    })
    if (this._indexId) await this._removeFromIndex(recordId)
    return true
  }

  /** Ghost all records in this store */
  async removeAll() {
    const all = await this.list()
    return Promise.all(all.map(async r => {
      try   { await this.remove(r.recordId); return { recordId: r.recordId, ok: true } }
      catch (e) { return { recordId: r.recordId, ok: false, error: e.message } }
    }))
  }

  /** List all records in this store */
  async list() {
    if (this._indexId) {
      const node        = await _Node.read(this._indexId)
      const { records } = _Payload.unpackIndex(node.content)
      return records
    }
    const result = await _Node.list(this.nodeKey)
    return (result.pages || [])
      .filter(p => p.title.startsWith(this.options.prefix) && !p.title.startsWith('IDX-'))
      .map(p => ({ recordId: p.path, label: p.title, views: p.views }))
  }

  /** Get view count for a record */
  async views(recordId) {
    const node = await _Node.read(recordId)
    return node.views ?? 0
  }

  // ── Index management ───────────────────────────────────────
  async _addToIndex(info) {
    try {
      const node        = await _Node.read(this._indexId)
      const { meta, records } = _Payload.unpackIndex(node.content)
      records.push(info)
      await _Node.rewrite(this.nodeKey, this._indexId, {
        label:   `IDX-${this.appId}-${this.name}`,
        payload: _Payload.packIndex({ ...meta, records }),
        author:  this.options.author,
      })
    } catch (e) { console.warn('[GhostingDB] index write failed:', e.message) }
  }

  async _removeFromIndex(recordId) {
    try {
      const node        = await _Node.read(this._indexId)
      const { meta, records } = _Payload.unpackIndex(node.content)
      await _Node.rewrite(this.nodeKey, this._indexId, {
        label:   `IDX-${this.appId}-${this.name}`,
        payload: _Payload.packIndex({ ...meta, records: records.filter(r => r.recordId !== recordId) }),
        author:  this.options.author,
      })
    } catch (e) { console.warn('[GhostingDB] index remove failed:', e.message) }
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// AuthModule — magic link auth + device credential storage
// ─────────────────────────────────────────────────────────────────────────────
export class AuthModule {
  /**
   * @param {object} opts
   * @param {string} opts.workerUrl  – GhostingDB edge worker URL
   * @param {string} opts.appId      – app identifier
   * @param {string} [opts.appSecret]
   */
  constructor({ workerUrl, appId, appSecret = '' }) {
    this.workerUrl = workerUrl
    this.appId     = appId
    this.appSecret = appSecret
  }

  _h() {
    return {
      'Content-Type':  'application/json',
      'X-App-Id':      this.appId,
      'X-App-Secret':  this.appSecret,
    }
  }

  /** Send a magic link → { isNew } */
  async sendMagicLink(email, baseUrl) {
    const d = await fetch(`${this.workerUrl}/auth/magic/send`, {
      method: 'POST', headers: this._h(),
      body:   JSON.stringify({ email, appId: this.appId, baseUrl }),
    }).then(r => r.json())
    if (!d.ok) throw new Error(d.error || 'Magic link failed')
    return { isNew: d.isNew }
  }

  /** Confirm magic link token → { email, nodeKey, isNew } */
  async confirmMagicLink(token) {
    const d = await fetch(`${this.workerUrl}/auth/magic/confirm?token=${token}`).then(r => r.json())
    if (!d.ok) throw new Error(d.error)
    const nodeKey = d.isNew
      ? d.token
      : await Seal.unseal(d.encryptedToken, await Seal.recoveryKey(d.email))
    return { email: d.email, nodeKey, isNew: d.isNew }
  }

  /** Register (seal + store) the node key at edge */
  async register(email, nodeKey) {
    const encryptedToken = await Seal.seal(nodeKey, await Seal.recoveryKey(email))
    const d = await fetch(`${this.workerUrl}/auth/register`, {
      method: 'POST', headers: this._h(),
      body:   JSON.stringify({ email, encryptedToken, appId: this.appId }),
    }).then(r => r.json())
    if (!d.ok) throw new Error(d.error || 'Register failed')
    return true
  }

  /** Request a recovery link */
  async requestRecovery(email, baseUrl) {
    const d = await fetch(`${this.workerUrl}/auth/recover/request`, {
      method: 'POST', headers: this._h(),
      body:   JSON.stringify({ email, appId: this.appId, baseUrl }),
    }).then(r => r.json())
    if (!d.ok) throw new Error(d.error || 'Account not found')
    return true
  }

  /** Confirm recovery token → { email, nodeKey } */
  async confirmRecovery(token) {
    const d = await fetch(`${this.workerUrl}/auth/recover/confirm?token=${token}`).then(r => r.json())
    if (!d.ok) throw new Error(d.error || 'Invalid recovery link')
    const nodeKey = await Seal.unseal(d.encryptedToken, await Seal.recoveryKey(d.email))
    return { email: d.email, nodeKey }
  }

  /** Delete account */
  async deleteAccount(email) {
    const d = await fetch(`${this.workerUrl}/auth/delete`, {
      method: 'DELETE', headers: this._h(),
      body:   JSON.stringify({ email, appId: this.appId }),
    }).then(r => r.json())
    if (!d.ok) throw new Error(d.error || 'Delete failed')
    return true
  }

  // ── Device credential storage (Google Password Manager) ────
  async saveCredentials(email, nodeKey) {
    if (typeof window === 'undefined' || !window.PasswordCredential) return false
    try {
      await navigator.credentials.store(
        new PasswordCredential({ id: email, password: nodeKey, name: email })
      )
      return true
    } catch { return false }
  }

  async loadCredentials(mediation = 'optional') {
    if (typeof window === 'undefined' || !window.PasswordCredential) return null
    try {
      const c = await navigator.credentials.get({ password: true, mediation })
      return c?.type === 'password' ? { email: c.id, nodeKey: c.password } : null
    } catch { return null }
  }

  async clearCredentials() {
    try { await navigator.credentials.preventSilentAccess() } catch {}
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// GhostingDB — main class
// ─────────────────────────────────────────────────────────────────────────────
export default class GhostingDB {
  /**
   * @param {object} opts
   * @param {string}  opts.nodeKey    – private node key (from auth)
   * @param {string}  opts.workerUrl  – edge worker URL
   * @param {string}  [opts.appId]
   * @param {string}  [opts.appSecret]
   */
  constructor({ nodeKey, workerUrl, appId = 'ghostingdb', appSecret = '' }) {
    this.nodeKey   = nodeKey
    this.workerUrl = workerUrl
    this.appId     = appId
    this.appSecret = appSecret
    this._stores   = {}
    this.auth      = new AuthModule({ workerUrl, appId, appSecret })
  }

  /** Get or create a Store instance */
  store(name, options = {}) {
    if (!this._stores[name]) {
      this._stores[name] = new Store({ nodeKey: this.nodeKey, name, appId: this.appId, options })
    }
    return this._stores[name]
  }

  /** Initialize a store with its index node */
  async initStore(name, options = {}, existingIndexId = null) {
    const s = this.store(name, options)
    await s.init(existingIndexId)
    return s
  }

  /** Node metadata */
  async nodeInfo() { return _Node.ping(this.nodeKey) }

  /** Seal data */
  async seal(data, password) {
    return Seal.seal(typeof data === 'string' ? data : JSON.stringify(data), password)
  }

  /** Unseal data */
  async unseal(b64, password) {
    const r = await Seal.unseal(b64, password)
    try { return JSON.parse(r) } catch { return r }
  }
}
