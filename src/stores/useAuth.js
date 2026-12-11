import { computed, reactive } from 'vue'
import { supabase } from '@/lib/supabase.js'
import {
  hasCompletedGetStarted,
  markGetStarted,
  isFirstTimeUser,
} from '../lib/authStorage.js'

const state = reactive({
  session: null, // will be { userId, email, name, token }
  started: hasCompletedGetStarted(),
  recovering: false,
})

export function useAuth() {
  const isAuthenticated = computed(() => Boolean(state.session?.token))
  const currentUser = computed(() => state.session)
  const firstTime = computed(() => isFirstTimeUser() && !state.started)

  function completeGetStarted() {
    markGetStarted()
    state.started = true
  }

  function mapUserToSession(user) {
    if (!user) return null
    return {
      userId: user.id,
      email: user.email,
      name: user.user_metadata?.name || user.email.split('@')[0],
      token: 'supabase-session', // Supabase handles real token internally
    }
  }

  async function register({ name, email, password }) {
    const cleanEmail = String(email || '').trim().toLowerCase()
    const cleanName = String(name || '').trim()
    if (!cleanEmail || !cleanEmail.includes('@')) {
      throw new Error('Enter a valid email.')
    }
    if (String(password || '').length < 8) {
      throw new Error('Use at least 8 characters for your password.')
    }

    if (!supabase) throw new Error('Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.local.')

    const { data, error } = await supabase.auth.signUp({
      email: cleanEmail,
      password,
      options: { data: { name: cleanName } }
    })

    if (error) throw new Error(error.message)

    // If Supabase needs email confirmation, data.user will be null
    // but user will get email. Handle both cases:
    if (!data.user) {
      throw new Error('Check your email to confirm your account, then log in.')
    }

    completeGetStarted()
    state.session = mapUserToSession(data.user)
    return state.session
  }

  async function login({ email, password }) {
    const cleanEmail = String(email || '').trim().toLowerCase()

    if (!supabase) throw new Error('Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.local.')

    const { data, error } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password,
    })

    if (error) {
      // Make Supabase error friendly
      if (
        error.message.includes('Invalid login credentials') ||
        error.message.toLowerCase().includes('invalid login')
      ) {
        const mismatch = new Error('Email or password does not match.')
        mismatch.code = 'credentials_mismatch'
        throw mismatch
      }
      if (error.message.includes('Email not confirmed')) {
        throw new Error('Check your email to confirm your account first.')
      }
      throw new Error(error.message)
    }

    completeGetStarted()
    state.session = mapUserToSession(data.user)
    return state.session
  }

  async function logout() {
    if (supabase) await supabase.auth.signOut()
    state.session = null
    state.recovering = false
  }

  async function resetPassword(email) {
    const cleanEmail = String(email || '').trim().toLowerCase()
    if (!cleanEmail || !cleanEmail.includes('@')) {
      throw new Error('Enter the email for your account first.')
    }
    if (!supabase) throw new Error('Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.local.')

    const redirectTo = `${window.location.origin}/auth?reset=1`
    const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, { redirectTo })
    if (error) throw new Error(error.message)
  }

  async function updatePassword(password) {
    if (String(password || '').length < 8) {
      throw new Error('Use at least 8 characters for your password.')
    }
    if (!supabase) throw new Error('Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.local.')

    const { data, error } = await supabase.auth.updateUser({ password })
    if (error) throw new Error(error.message)
    state.recovering = false
    completeGetStarted()
    if (data.user) state.session = mapUserToSession(data.user)
    return state.session
  }

  // Call this once on app start to restore session
  async function init() {
    if (!supabase) return
    const { data } = await supabase.auth.getSession()
    if (data.session?.user) {
      state.session = mapUserToSession(data.session.user)
    }

    supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') {
        state.recovering = true
        if (session?.user) state.session = mapUserToSession(session.user)
        return
      }
      if (event === 'SIGNED_IN' && session?.user && !state.recovering) {
        state.session = mapUserToSession(session.user)
      }
      if (event === 'SIGNED_OUT') {
        state.session = null
        state.recovering = false
      }
    })
  }

  return {
    isAuthenticated,
    currentUser,
    firstTime,
    recovering: computed(() => state.recovering),
    completeGetStarted,
    register,
    login,
    logout,
    resetPassword,
    updatePassword,
    init,
  }
}