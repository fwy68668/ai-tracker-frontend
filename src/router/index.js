// src/router/index.js
import { createRouter, createWebHistory } from 'vue-router'
import { useUserStore } from '@/store/user'
import Layout from '@/layout/index.vue'

const routes = [
    {
        path: '/login',
        name: 'Login',
        component: () => import('@/views/login/index.vue'),
        meta: { hidden: true }
    },
    {
        path: '/',
        component: Layout,
        redirect: '/dashboard',
        children: [
            {
                path: 'dashboard',
                name: 'Dashboard',
                component: () => import('@/views/dashboard/index.vue'),
                meta: { title: '工作台', icon: 'Odometer' }
            },
            {
                path: 'plan',
                name: 'Plan',
                component: () => import('@/views/plan/index.vue'),
                meta: { title: 'AI 计划控制台', icon: 'Aim' }
            },
            {
                path: 'knowledge',
                name: 'Knowledge',
                component: () => import('@/views/knowledge/index.vue'),
                meta: { title: '错题与知识库', icon: 'Notebook' }
            },
            {
                path: 'gamification',
                name: 'Gamification',
                component: () => import('@/views/gamification/index.vue'),
                meta: { title: '荣誉与排行', icon: 'Trophy' }
            },
            {
                path: 'profile',
                name: 'Profile',
                component: () => import('@/views/profile/index.vue'),
                meta: { title: '个人中心', icon: 'User' }
            },
            {
                path: 'admin',
                name: 'Admin',
                component: () => import('@/views/admin/index.vue'),
                meta: { title: '上帝控制台', icon: 'Lock', requireAdmin: true }
            }
        ]
    },
    // 专注模式是全屏的，不走 Layout 骨架
    {
        path: '/focus',
        name: 'Focus',
        component: () => import('@/views/focus/index.vue'),
        meta: { hidden: true }
    }
]

const router = createRouter({
    history: createWebHistory(),
    routes
})

// 路由守卫拦截
router.beforeEach((to, from, next) => {
    const userStore = useUserStore()
    if (to.path !== '/login' && !userStore.token) {
        next('/login')
    } else {
        next()
    }
})

export default router