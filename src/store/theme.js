// src/store/theme.js
import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useThemeStore = defineStore('theme', () => {
    const isDark = ref(localStorage.getItem('theme') === 'dark')

    const toggleTheme = () => {
        // 【修复点】：去掉了手动取反的代码，完全信任 v-model 传过来的新值
        const theme = isDark.value ? 'dark' : 'light'
        document.documentElement.setAttribute('data-theme', theme)
        localStorage.setItem('theme', theme)
    }

    const initTheme = () => {
        if (isDark.value) {
            document.documentElement.setAttribute('data-theme', 'dark')
        }
    }

    return { isDark, toggleTheme, initTheme }
})