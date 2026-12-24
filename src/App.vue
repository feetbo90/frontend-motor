<template>
  <div id="app">
    <!-- Tampilkan layout utama jika sudah login -->
    <template v-if="isAuthenticated">
      <AppSidebar />
      <div v-if="isSidebarOpen" class="sidebar-backdrop" @click="isSidebarOpen = false"></div>
      <AppNavbar />
      <main class="main-content">
        <router-view />
        <AlertNotification :notifications="notifications" @close="(i: number) => notifications.splice(i, 1)" />
      </main>

    </template>

    <!-- Tampilkan halaman login jika belum login -->
    <template v-else>
      <router-view />
    </template>
    <LoadingCard v-if="isGlobalLoading" />
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppSidebar from './components/AppSidebar.vue'
import AppNavbar from './components/AppNavbar.vue'
import { useAuthStore, initializeAuth } from './stores/auth'
import LoadingCard from './components/LoadingCard.vue'
import { isGlobalLoading, isSidebarOpen } from './stores/globalState'
import { useNotification } from './composables/useNotification'
import AlertNotification from './components/ui/NotificationAlert.vue'

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()
const { notifications } = useNotification()
// Computed property untuk mengecek status authentication
const isAuthenticated = computed(() => {
  return authStore.isLoggedIn.value
})

const closeSidebar = () => {
  isSidebarOpen.value = false
}
const closeSidebarOnEscape = (event: KeyboardEvent) => {
  if (event.key === 'Escape') closeSidebar()
}
watch(() => route.fullPath, closeSidebar)
onBeforeUnmount(() => document.removeEventListener('keydown', closeSidebarOnEscape))

// Initialize authentication state dan redirect
onMounted(async () => {
  document.addEventListener('keydown', closeSidebarOnEscape)
  isGlobalLoading.value = true;
  await initializeAuth()

  // Redirect ke login jika tidak authenticated
  if (!isAuthenticated.value && router.currentRoute.value.path !== '/auth/login') {
    router.push('/auth/login')
  }

  isGlobalLoading.value = false;
})
</script>

<style>
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  font-family: 'Roboto', sans-serif;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  background-color: #f8fafc;
  color: #1e293b;
}

#app {
  display: flex;
  min-height: 100vh;
  /* background: blue; */
}

.main-content {
  margin-left: 300px;
  margin-top: 70px;
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
  max-width: calc(100vw - 300px);
  overflow-x: hidden;
  background: #f8fafc;
  min-height: calc(100vh - 70px);
}

.main-content > * {
  min-width: 0;
}

/* Scrollbar Styling */
::-webkit-scrollbar {
  width: 6px;
}

::-webkit-scrollbar-track {
  background: #f1f5f9;
}

::-webkit-scrollbar-thumb {
  background: #cbd5e1;
  border-radius: 3px;
}

::-webkit-scrollbar-thumb:hover {
  background: #94a3b8;
}

.sidebar-backdrop {
  display: none;
}

/* Responsive: batas 900px sama dengan AppSidebar.vue dan AppNavbar.vue */
@media (max-width: 900px) {
  .main-content {
    margin-left: 0;
    max-width: 100vw;
  }

  .sidebar-backdrop {
    display: block;
    position: fixed;
    inset: 0;
    z-index: 990;
    background: rgba(15, 23, 42, 0.5);
  }
}

/* Form Styles */
input,
select,
textarea {
  font-family: inherit;
}

button {
  font-family: inherit;
  cursor: pointer;
}

/* Animation */
@keyframes fadeIn {
  from {
    opacity: 0;
    transform: translateY(20px);
  }

  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.fade-enter-active {
  animation: fadeIn 0.3s ease-out;
}
</style>