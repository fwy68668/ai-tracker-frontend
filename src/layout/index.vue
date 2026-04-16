<template>
  <el-container class="app-wrapper">
    <div
        v-if="isMobile && showMobileMenu"
        class="mobile-mask"
        @click="showMobileMenu = false"
    ></div>

    <el-aside
        :width="isMobile ? '240px' : (isCollapse ? '64px' : '240px')"
        class="sidebar-container"
        :class="{ 'mobile-sidebar': isMobile, 'mobile-show': isMobile && showMobileMenu }"
    >
      <div class="logo-container">
        <el-icon class="logo-icon" color="var(--primary-color)" :size="28"><Cpu /></el-icon>
        <span v-show="!(!isMobile && isCollapse)" class="logo-text">AI Tracker</span>
      </div>

      <el-menu
          :default-active="route.path"
          class="el-menu-vertical"
          :collapse="!isMobile && isCollapse"
          background-color="transparent"
          text-color="var(--text-regular)"
          active-text-color="var(--primary-color)"
          router
      >
        <el-menu-item index="/dashboard">
          <el-icon><Odometer /></el-icon>
          <template #title>工作台</template>
        </el-menu-item>
        <el-menu-item index="/plan">
          <el-icon><Aim /></el-icon>
          <template #title>计划中心</template>
        </el-menu-item>
        <el-menu-item index="/knowledge">
          <el-icon><Notebook /></el-icon>
          <template #title>错题知识库</template>
        </el-menu-item>
        <el-menu-item index="/gamification">
          <el-icon><Trophy /></el-icon>
          <template #title>荣誉排行</template>
        </el-menu-item>
        <el-menu-item index="/profile">
          <el-icon><User /></el-icon>
          <template #title>个人设置</template>
        </el-menu-item>
        <el-menu-item index="/admin" v-if="userStore.userInfo.role === 1">
          <el-icon><Lock /></el-icon>
          <template #title>系统管理</template>
        </el-menu-item>
      </el-menu>
    </el-aside>

    <el-container class="main-container">
      <el-header class="navbar">
        <div class="left-menu">
          <el-icon class="fold-btn" @click="toggleMenu">
            <Fold v-if="(!isMobile && !isCollapse) || (isMobile && !showMobileMenu)"/>
            <Expand v-else/>
          </el-icon>
          <span class="page-title" v-if="!isMobile">{{ route.meta.title }}</span>
        </div>

        <div class="right-menu">
          <el-switch
              v-model="themeStore.isDark"
              inline-prompt
              :active-icon="Moon"
              :inactive-icon="Sunny"
              @change="themeStore.toggleTheme"
              class="theme-switch"
          />
          <el-dropdown trigger="click">
            <div class="avatar-wrapper">
              <el-avatar :size="32" :src="userStore.userInfo.avatar || 'https://cube.elemecdn.com/3/7c/3ea6beec64369c2642b92c6726f1epng.png'" />
              <span class="username" v-if="!isMobile">{{ userStore.userInfo.username || '极客' }}</span>
            </div>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item @click="router.push('/profile')">个人中心</el-dropdown-item>
                <el-dropdown-item divided @click="handleLogout">退出登录</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </el-header>

      <el-main class="app-main">
        <router-view v-slot="{ Component }">
          <transition name="fade-transform" mode="out-in">
            <component :is="Component" />
          </transition>
        </router-view>
      </el-main>
      <el-footer class="app-footer">
        by波波的奇思妙想~
      </el-footer>
    </el-container>
  </el-container>
</template>

<script setup>
import { ref, onMounted, onUnmounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useUserStore } from '@/store/user'
import { useThemeStore } from '@/store/theme'
import { Fold, Expand, Moon, Sunny, Odometer, Aim, Notebook, Trophy, User, Lock, Cpu } from '@element-plus/icons-vue'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()
const themeStore = useThemeStore()

// 响应式状态
const isCollapse = ref(false) // PC 端折叠状态
const isMobile = ref(false)   // 是否为移动端屏幕
const showMobileMenu = ref(false) // 移动端菜单展开状态

// 检测屏幕宽度
const checkDevice = () => {
  isMobile.value = window.innerWidth <= 768
  if (!isMobile.value) {
    showMobileMenu.value = false // 切回 PC 时关闭移动端菜单
  }
}

onMounted(() => {
  checkDevice()
  window.addEventListener('resize', checkDevice)
  themeStore.initTheme()
})

onUnmounted(() => {
  window.removeEventListener('resize', checkDevice)
})

// 监听路由跳转，移动端下点击菜单后自动收起侧边栏
watch(() => route.path, () => {
  if (isMobile.value) {
    showMobileMenu.value = false
  }
})

const toggleMenu = () => {
  if (isMobile.value) {
    showMobileMenu.value = !showMobileMenu.value
  } else {
    isCollapse.value = !isCollapse.value
  }
}

const handleLogout = () => {
  userStore.clearUserInfo()
  router.push('/login')
}
</script>

<style lang="scss" scoped>
.app-wrapper {
  height: 100vh;
  width: 100%;
  position: relative;
}

/* 侧边栏基础样式 */
.sidebar-container {
  background-color: var(--bg-sidebar);
  border-right: 1px solid var(--border-color);
  transition: width 0.3s, transform 0.3s;
  overflow: hidden;
  z-index: 1001; /* 保证在遮罩层之上 */

  .logo-container {
    height: 60px;
    display: flex;
    align-items: center;
    justify-content: center;
    border-bottom: 1px solid var(--border-color);

    .logo-text {
      margin-left: 10px;
      font-weight: 700;
      font-size: 18px;
      color: var(--text-main);
      white-space: nowrap;
    }
  }
  .el-menu { border-right: none; }
}

.app-footer {
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 13px;
  color: var(--text-secondary);
  background-color: var(--bg-body);
  letter-spacing: 1px;
}

/* 🚀 移动端侧边栏专属逻辑：绝对定位 + 滑出动效 */
.mobile-sidebar {
  position: fixed;
  top: 0;
  bottom: 0;
  left: 0;
  height: 100vh;
  transform: translateX(-100%); /* 默认藏在屏幕左侧外面 */
}

.mobile-show {
  transform: translateX(0); /* 滑出显示 */
  box-shadow: 4px 0 16px rgba(0, 0, 0, 0.1);
}

/* 移动端遮罩层 */
.mobile-mask {
  position: fixed;
  top: 0; left: 0; right: 0; bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  z-index: 1000;
  backdrop-filter: blur(2px);
  animation: fadeIn 0.3s;
}
@keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }

.main-container {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-width: 0; /* 防止内容撑爆 flex 容器 */
}

.navbar {
  height: 60px;
  background-color: var(--bg-card);
  border-bottom: 1px solid var(--border-color);
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 20px;

  .left-menu {
    display: flex;
    align-items: center;
    .fold-btn { font-size: 24px; cursor: pointer; color: var(--text-regular); margin-right: 16px;}
    .page-title { font-weight: 600; font-size: 16px; color: var(--text-main); }
  }

  .right-menu {
    display: flex;
    align-items: center;
    gap: 16px;
    .avatar-wrapper {
      display: flex;
      align-items: center;
      cursor: pointer;
      gap: 8px;
      .username { font-size: 14px; color: var(--text-main); }
    }
  }
}

.app-main {
  flex: 1;
  padding: 24px;
  overflow-y: auto;
  background-color: var(--bg-body);

  /* 移动端调整内边距 */
  @media (max-width: 768px) {
    padding: 12px;
  }
}

.fade-transform-enter-active,
.fade-transform-leave-active { transition: all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1); }
.fade-transform-enter-from { opacity: 0; transform: translateX(-20px); }
.fade-transform-leave-to { opacity: 0; transform: translateX(20px); }
</style>