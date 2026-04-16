// src/store/user.js
import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useUserStore = defineStore('user', () => {
  const token = ref('')
  const userInfo = ref({})

  const setToken = (newToken) => {
    token.value = newToken
  }

  const setUserInfo = (info) => {
    userInfo.value = info
  }

  const clearUserInfo = () => {
    token.value = ''
    userInfo.value = {}
  }

  return { token, userInfo, setToken, setUserInfo, clearUserInfo }
}, {
  persist: true // 开启持久化缓存
})