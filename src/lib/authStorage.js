const ACCOUNTS_KEY = 'guardian.accounts.v1'
const SESSION_KEY = 'guardian.session.v1'
const STARTED_KEY = 'guardian.started.v1'

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return fallback
    return JSON.parse(raw)
  } catch {
    return fallback
  }
}

export function loadAccounts() {
  const parsed = readJson(ACCOUNTS_KEY, { users: [] })
  return Array.isArray(parsed.users) ? parsed.users : []
}

export function saveAccounts(users) {
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify({ users }))
}

export function loadSession() {
  const session = readJson(SESSION_KEY, null)
  if (!session?.userId || !session?.token) return null
  return session
}

export function saveSession(session) {
  localStorage.setItem(SESSION_KEY, JSON.stringify(session))
}

export function clearSession() {
  localStorage.removeItem(SESSION_KEY)
}

export function hasCompletedGetStarted() {
  return localStorage.getItem(STARTED_KEY) === '1'
}

export function markGetStarted() {
  localStorage.setItem(STARTED_KEY, '1')
}

export function isFirstTimeUser() {
  if (loadSession()) return false
  if (hasCompletedGetStarted()) return false
  if (loadAccounts().length) return false
  return true
}

export async function hashPassword(email, password) {
  const payload = `${String(email).trim().toLowerCase()}::${password}::guardian.v1`
  const bytes = new TextEncoder().encode(payload)
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

export function findUserByEmail(email) {
  const needle = String(email || '').trim().toLowerCase()
  return loadAccounts().find((user) => user.email === needle) || null
}
