<template>
  <div class="login-container">
    <div class="brand-section">
      <div class="brand-content">
        <el-icon class="logo" :size="48"><Cpu /></el-icon>
        <h1 class="title">AI Tracker</h1>
        <p class="subtitle">数据驱动自律，AI 陪伴成长</p>
        <ul class="feature-list">
          <li><el-icon><Check /></el-icon> 智能计划生成</li>
          <li><el-icon><Check /></el-icon> 沉浸式专注空间</li>
          <li><el-icon><Check /></el-icon> 错题本 OCR 识别</li>
          <li><el-icon><Check /></el-icon> 游戏化经验排行</li>
        </ul>
      </div>
      <div class="decoration-circle top"></div>
      <div class="decoration-circle bottom"></div>
    </div>

    <div class="form-section">
      <div class="form-wrapper">
        <div class="form-header">
          <h2>{{ isLogin ? '欢迎回来' : '创建账号' }}</h2>
          <p class="switch-tip">
            {{ isLogin ? '还没有账号？' : '已有账号？' }}
            <span class="switch-btn" @click="toggleMode">
              {{ isLogin ? '立即注册' : '立即登录' }}
            </span>
          </p>
        </div>

        <el-form
            ref="formRef"
            :model="formData"
            :rules="rules"
            class="auth-form"
            @keyup.enter="handleSubmit"
        >
          <el-form-item prop="username">
            <el-input
                v-model="formData.username"
                placeholder="请输入用户名"
                :prefix-icon="User"
                size="large"
            />
          </el-form-item>

          <el-form-item prop="password">
            <el-input
                v-model="formData.password"
                type="password"
                placeholder="请输入密码"
                :prefix-icon="Lock"
                show-password
                size="large"
            />
          </el-form-item>

          <el-form-item prop="confirmPassword" v-if="!isLogin">
            <el-input
                v-model="formData.confirmPassword"
                type="password"
                placeholder="请确认密码"
                :prefix-icon="Lock"
                show-password
                size="large"
            />
          </el-form-item>

          <el-button
              type="primary"
              class="submit-btn"
              size="large"
              :loading="loading"
              @click="handleSubmit"
          >
            {{ isLogin ? '登 录' : '注 册' }}
          </el-button>
        </el-form>
      </div>
    </div><div class="global-footer">by波波的奇思妙想~</div>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { useUserStore } from '@/store/user'
import { loginAPI, registerAPI, getUserInfoAPI } from '@/api/user'
import { ElMessage } from 'element-plus'
import { User, Lock, Cpu, Check } from '@element-plus/icons-vue'

const router = useRouter()
const userStore = useUserStore()

const isLogin = ref(true)
const loading = ref(false)
const formRef = ref(null)

const formData = reactive({
  username: '',
  password: '',
  confirmPassword: ''
})

// 表单校验规则
const validatePass2 = (rule, value, callback) => {
  if (value === '') {
    callback(new Error('请再次输入密码'))
  } else if (value !== formData.password) {
    callback(new Error('两次输入密码不一致!'))
  } else {
    callback()
  }
}

const rules = reactive({
  username: [
    { required: true, message: '用户名不能为空', trigger: 'blur' },
    { min: 3, max: 20, message: '长度在 3 到 20 个字符', trigger: 'blur' }
  ],
  password: [
    { required: true, message: '密码不能为空', trigger: 'blur' },
    { min: 6, max: 20, message: '长度在 6 到 20 个字符', trigger: 'blur' }
  ],
  confirmPassword: [
    { required: true, validator: validatePass2, trigger: 'blur' }
  ]
})

const toggleMode = () => {
  isLogin.value = !isLogin.value
  formRef.value?.resetFields()
}

const handleSubmit = async () => {
  if (!formRef.value) return
  await formRef.value.validate(async (valid) => {
    if (valid) {
      loading.value = true
      try {
        if (isLogin.value) {
          // 1. 登录拿 Token
          const res = await loginAPI({
            username: formData.username,
            password: formData.password
          })
          userStore.setToken(res.token)

          // 2. 顺便拉取个人信息存入 Pinia
          const infoRes = await getUserInfoAPI()
          userStore.setUserInfo(infoRes)

          ElMessage.success('登录成功，欢迎回来！')
          router.push('/dashboard')
        } else {
          // 注册逻辑
          await registerAPI({
            username: formData.username,
            password: formData.password,
            confirmPassword: formData.confirmPassword
          })
          ElMessage.success('注册成功，请登录！')
          toggleMode() // 切回登录模式
        }
      } catch (error) {
        // 错误已在 request.js 中通过 ElMessage 拦截提示，此处只需捕获防止报错
        console.error('认证失败', error)
      } finally {
        loading.value = false
      }
    }
  })
}
</script>

<style lang="scss" scoped>
.login-container {
  display: flex;
  height: 100vh;
  width: 100vw;
  background-color: var(--bg-body);
  overflow: hidden;
}
.global-footer {
  position: absolute;
  bottom: 20px;
  width: 100%;
  text-align: center;
  font-size: 13px;
  color: var(--text-secondary);
  letter-spacing: 2px;
  z-index: 10;
  pointer-events: none; /* 防止遮挡点击 */
}
/* 左侧品牌区 */
.brand-section {
  flex: 1;
  background: linear-gradient(135deg, var(--primary-color) 0%, var(--primary-color-hover) 100%);
  color: #ffffff;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  overflow: hidden;

  @media (max-width: 768px) {
    display: none; // 移动端隐藏左侧
  }

  .brand-content {
    position: relative;
    z-index: 2;
    padding: 0 40px;

    .logo {
      margin-bottom: 24px;
    }

    .title {
      font-size: 48px;
      font-weight: 800;
      margin: 0 0 16px 0;
      letter-spacing: 2px;
    }

    .subtitle {
      font-size: 20px;
      opacity: 0.9;
      margin-bottom: 48px;
    }

    .feature-list {
      list-style: none;
      padding: 0;
      font-size: 16px;
      line-height: 2.5;
      opacity: 0.85;

      li {
        display: flex;
        align-items: center;
        gap: 12px;
      }
    }
  }

  // 极客感几何装饰
  .decoration-circle {
    position: absolute;
    border-radius: 50%;
    background: rgba(255, 255, 255, 0.05);

    &.top {
      width: 400px;
      height: 400px;
      top: -100px;
      left: -100px;
    }

    &.bottom {
      width: 600px;
      height: 600px;
      bottom: -200px;
      right: -150px;
      background: rgba(255, 255, 255, 0.03);
    }
  }
}

/* 右侧表单区 */
.form-section {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: var(--bg-card);

  .form-wrapper {
    width: 100%;
    max-width: 400px;
    padding: 40px;

    .form-header {
      margin-bottom: 40px;

      h2 {
        font-size: 32px;
        color: var(--text-main);
        margin: 0 0 8px 0;
      }

      .switch-tip {
        color: var(--text-secondary);
        font-size: 14px;

        .switch-btn {
          color: var(--primary-color);
          cursor: pointer;
          font-weight: 600;
          transition: var(--transition-base);

          &:hover {
            color: var(--primary-color-hover);
            text-decoration: underline;
          }
        }
      }
    }

    .auth-form {
      .submit-btn {
        width: 100%;
        margin-top: 16px;
        font-weight: 600;
        letter-spacing: 1px;
      }

      /* 深度覆盖 Element Input 样式以适配主题 */
      :deep(.el-input__wrapper) {
        background-color: var(--bg-body);
        box-shadow: 0 0 0 1px var(--border-color) inset;

        &:hover, &.is-focus {
          box-shadow: 0 0 0 1px var(--primary-color) inset;
        }

        .el-input__inner {
          color: var(--text-main);
        }
      }
    }
  }
}
</style>