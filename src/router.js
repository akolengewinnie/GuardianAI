import { createRouter, createWebHistory } from 'vue-router'
import AuthView from './views/AuthView.vue'
import GetStartedView from './views/GetStartedView.vue'
import LearnersView from './views/LearnersView.vue'
import PlanView from './views/PlanView.vue'
import ProgressView from './views/ProgressView.vue'
import { useAuth } from './stores/useAuth.js'

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'get-started', component: GetStartedView, meta: { public: true } },
    { path: '/auth', name: 'auth', component: AuthView, meta: { public: true } },
    { path: '/learners', name: 'learners', component: LearnersView },
    { path: '/plan', name: 'plan', component: PlanView },
    { path: '/progress', name: 'progress', component: ProgressView },
  ],
  scrollBehavior() {
    return { top: 0 }
  },
})

router.beforeEach((to) => {
  const { isAuthenticated, firstTime, recovering } = useAuth()

  if (isAuthenticated.value) {
    if (to.name === 'auth' && (recovering.value || to.query.reset === '1')) return true
    if (to.name === 'get-started' || to.name === 'auth') return { path: '/learners' }
    return true
  }

  if (to.meta.public) {
    if (to.name === 'get-started' && !firstTime.value) return { path: '/auth' }
    if (to.name === 'auth' && firstTime.value) return { path: '/' }
    return true
  }

  return { path: firstTime.value ? '/' : '/auth', query: { redirect: to.fullPath } }
})
