<template>
  <div class="flex min-h-[70dvh] flex-col justify-center space-y-6">
    <section class="space-y-4 rounded-[16px] bg-surface p-5 shadow-sm">
      <p class="text-xs font-extrabold uppercase tracking-[0.14em] text-primary">Welcome</p>
      <h1 class="text-[1.75rem] font-extrabold leading-tight text-ink">
        A little more guidance. A little less overwhelm.
      </h1>
      <p class="text-[15px] leading-relaxed text-muted">
        Guardian helps you notice what already works for your child, then offers a short, kind plan.
        Every child is different. No diagnosis, no prescriptions.
      </p>
      <ul class="space-y-2 text-[15px] leading-snug text-ink">
        <li>Save a learner profile and age-based checklists</li>
        <li>Generate a 15, 30, or 45 minute plan</li>
        <li>Log what you noticed — no scores</li>
      </ul>
    </section>

    <button
      type="button"
      class="min-h-14 w-full rounded-[16px] bg-primary text-base font-extrabold text-white shadow-sm"
      @click="start"
    >
      Get started
    </button>
  </div>
</template>

<script setup>
import { useRouter } from 'vue-router'
import { useAuth } from '../stores/useAuth.js'

const router = useRouter()
const { completeGetStarted } = useAuth()

function start() {
  completeGetStarted()
  router.push('/auth')
}
</script>
