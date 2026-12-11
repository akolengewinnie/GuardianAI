<template>
  <div class="space-y-5">
    <header class="space-y-1">
      <p class="text-xs font-extrabold uppercase tracking-[0.14em] text-primary">Welcome</p>
      <h1 class="text-[1.65rem] font-extrabold leading-tight text-ink">
        {{ heading }}
      </h1>
      <p class="text-sm text-muted">
        For caregivers. Educational support only — no diagnosis, no prescriptions.
      </p>
    </header>

    <form class="space-y-4 rounded-[16px] bg-surface p-4 shadow-sm" @submit.prevent="submit">
      <label v-if="mode === 'register'" class="block space-y-1.5">
        <span class="text-sm font-bold">Your name</span>
        <input
          v-model="form.name"
          type="text"
          autocomplete="name"
          placeholder="e.g. Sam"
          class="min-h-12 w-full rounded-xl border border-black/10 bg-canvas px-3 text-[16px] outline-none focus:border-primary"
        />
      </label>

      <label v-if="mode !== 'new-password'" class="block space-y-1.5">
        <span class="text-sm font-bold">Email</span>
        <input
          v-model="form.email"
          type="email"
          autocomplete="email"
          inputmode="email"
          placeholder="you@email.com"
          class="min-h-12 w-full rounded-xl border border-black/10 bg-canvas px-3 text-[16px] outline-none focus:border-primary"
        />
      </label>

      <label v-if="mode === 'login' || mode === 'register' || mode === 'new-password'" class="block space-y-1.5">
        <span class="text-sm font-bold">{{ mode === 'new-password' ? 'New password' : 'Password' }}</span>
        <input
          v-model="form.password"
          type="password"
          :autocomplete="mode === 'login' ? 'current-password' : 'new-password'"
          placeholder="At least 8 characters"
          class="min-h-12 w-full rounded-xl border border-black/10 bg-canvas px-3 text-[16px] outline-none focus:border-primary"
        />
      </label>

      <label v-if="mode === 'register' || mode === 'new-password'" class="block space-y-1.5">
        <span class="text-sm font-bold">Confirm password</span>
        <input
          v-model="form.confirm"
          type="password"
          autocomplete="new-password"
          placeholder="Type it again"
          class="min-h-12 w-full rounded-xl border border-black/10 bg-canvas px-3 text-[16px] outline-none focus:border-primary"
        />
      </label>

      <p v-if="error" class="text-sm font-bold text-secondary">{{ error }}</p>
      <p v-if="notice" class="text-sm font-bold text-primary">{{ notice }}</p>

      <button
        type="submit"
        class="min-h-14 w-full rounded-[16px] bg-primary text-base font-extrabold text-white shadow-sm disabled:opacity-50"
        :disabled="busy"
      >
        {{ busy ? 'Please wait…' : primaryLabel }}
      </button>

      <button
        v-if="mode === 'login' && credentialsMismatch"
        type="button"
        class="min-h-12 w-full rounded-xl bg-secondary text-sm font-extrabold text-white"
        :disabled="busy"
        @click="sendReset"
      >
        Reset password
      </button>
    </form>

    <button
      v-if="mode === 'login' && !credentialsMismatch"
      type="button"
      class="min-h-12 w-full text-sm font-bold text-primary"
      @click="openReset"
    >
      Forgot password?
    </button>

    <button
      type="button"
      class="min-h-12 w-full text-sm font-bold text-primary"
      @click="toggleMode"
    >
      {{ footerLabel }}
    </button>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuth } from '../stores/useAuth.js'

const router = useRouter()
const route = useRoute()
const { login, register, resetPassword, updatePassword, recovering } = useAuth()

const mode = ref('login')
const busy = ref(false)
const error = ref('')
const notice = ref('')
const credentialsMismatch = ref(false)
const form = reactive({
  name: '',
  email: '',
  password: '',
  confirm: '',
})

const heading = computed(() => {
  if (mode.value === 'reset') return 'Reset your password'
  if (mode.value === 'new-password') return 'Choose a new password'
  return mode.value === 'login' ? 'Log in' : 'Create your account'
})

const primaryLabel = computed(() => {
  if (mode.value === 'reset') return 'Send reset email'
  if (mode.value === 'new-password') return 'Save new password'
  return mode.value === 'login' ? 'Log in' : 'Create account'
})

const footerLabel = computed(() => {
  if (mode.value === 'reset' || mode.value === 'new-password') return 'Back to log in'
  return mode.value === 'login' ? 'New here? Create an account' : 'Already have an account? Log in'
})

watch(recovering, (value) => {
  if (value) {
    mode.value = 'new-password'
    error.value = ''
    notice.value = 'Enter a new password for this account.'
  }
})

onMounted(() => {
  if (recovering.value || route.query.reset === '1') {
    mode.value = 'new-password'
  }
})

function openReset() {
  mode.value = 'reset'
  error.value = ''
  notice.value = ''
  credentialsMismatch.value = false
}

function toggleMode() {
  if (mode.value === 'reset' || mode.value === 'new-password') mode.value = 'login'
  else mode.value = mode.value === 'login' ? 'register' : 'login'
  error.value = ''
  notice.value = ''
  credentialsMismatch.value = false
}

async function sendReset() {
  error.value = ''
  notice.value = ''
  busy.value = true
  try {
    await resetPassword(form.email)
    notice.value = 'Check your email for a reset link. Then come back here to choose a new password.'
    credentialsMismatch.value = false
    mode.value = 'reset'
  } catch (err) {
    error.value = err.message || 'Could not send reset email.'
  } finally {
    busy.value = false
  }
}

async function afterAuth() {
  const redirect = router.currentRoute.value.query.redirect
  const next =
    typeof redirect === 'string' && redirect.startsWith('/') && !redirect.startsWith('//')
      ? redirect
      : '/learners'
  await router.replace(next)
}

async function submit() {
  error.value = ''
  notice.value = ''

  if (mode.value === 'reset') {
    await sendReset()
    return
  }

  if (mode.value === 'new-password') {
    if (form.password !== form.confirm) {
      error.value = 'Passwords do not match.'
      return
    }
    busy.value = true
    try {
      await updatePassword(form.password)
      await router.replace('/learners')
    } catch (err) {
      error.value = err.message || 'Could not update password.'
    } finally {
      busy.value = false
    }
    return
  }

  if (mode.value === 'register' && form.password !== form.confirm) {
    error.value = 'Passwords do not match.'
    return
  }

  busy.value = true
  credentialsMismatch.value = false
  try {
    if (mode.value === 'register') {
      await register({
        name: form.name,
        email: form.email,
        password: form.password,
      })
    } else {
      await login({
        email: form.email,
        password: form.password,
      })
    }
    await afterAuth()
  } catch (err) {
    error.value = err.message || 'Could not continue.'
    credentialsMismatch.value = err.code === 'credentials_mismatch'
  } finally {
    busy.value = false
  }
}
</script>
