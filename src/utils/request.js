// src/utils/request.js
import axios from 'axios'
import { ElMessage } from 'element-plus'
import router from '@/router'
import { useUserStore } from '@/store/user'

const service = axios.create({
    baseURL: '/api', // 依赖 vite.config.js 的 proxy
    timeout: 15000 // AI 请求可能较慢，适当放宽
})

// 请求拦截器：无感携带 Token
service.interceptors.request.use(
    config => {
        const userStore = useUserStore()
        if (userStore.token) {
            config.headers['Authorization'] = userStore.token
        }
        return config
    },
    error => Promise.reject(error)
)

// 响应拦截器：全局状态码处理
service.interceptors.response.use(
    response => {
        const res = response.data
        // 我们的后端统一结构：{ code, message, data }
        if (res.code === 200) {
            return res.data
        } else {
            ElMessage.error(res.message || '系统异常')
            return Promise.reject(new Error(res.message || 'Error'))
        }
    },
    error => {
        const status = error.response?.status
        if (status === 401) {
            ElMessage.warning('登录已过期，请重新登录')
            const userStore = useUserStore()
            userStore.clearUserInfo()
            router.push('/login')
        } else if (status === 403) {
            ElMessage.error('权限不足，仅限管理员操作')
        } else {
            ElMessage.error(error.message || '网络连接异常')
        }
        return Promise.reject(error)
    }
)

export default service