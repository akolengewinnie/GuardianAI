import { createApp } from 'vue'
import App from './App.vue'
import { router } from './router.js'
import { useAuth } from './stores/useAuth.js'
import './style.css'

const { init } = useAuth()
await init()

createApp(App).use(router).mount('#app')
