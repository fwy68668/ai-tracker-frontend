<template>
  <div class="profile-container">
    <div class="layout-grid">

      <div class="left-column">
        <el-card class="user-card" shadow="never">
          <div class="avatar-wrapper">
            <el-upload
                class="avatar-uploader"
                action="#"
                :show-file-list="false"
                :http-request="handleAvatarUpload"
                accept="image/*"
            >
              <div class="avatar-hover-mask">
                <el-icon><Camera /></el-icon>
              </div>
              <el-avatar
                  :size="100"
                  :src="userInfo.avatar || defaultAvatar"
                  class="user-avatar"
              />
            </el-upload>
          </div>
          <div class="user-info">
            <h2 class="username">{{ userInfo.username }}</h2>
            <div class="role-tag">
              <el-tag :type="userInfo.role === 1 ? 'danger' : 'primary'" effect="dark" round>
                {{ userInfo.role === 1 ? '系统管理员' : '极客学习者' }}
              </el-tag>
            </div>
            <p class="bio">{{ userInfo.bio || '这个人很懒，还没有写简介...' }}</p>

            <div class="meta-list">
              <div class="meta-item">
                <el-icon><Trophy /></el-icon>
                <span>等级: Lv.{{ Math.floor((userInfo.exp || 0) / 100) + 1 }}</span>
              </div>
              <div class="meta-item">
                <el-icon><DataLine /></el-icon>
                <span>经验: {{ userInfo.exp || 0 }} EXP</span>
              </div>
              <div class="meta-item">
                <el-icon><Calendar /></el-icon>
                <span>加入: {{ formatDate(userInfo.createTime) }}</span>
              </div>
            </div>
          </div>
        </el-card>
      </div>

      <div class="right-column">
        <el-card class="settings-card" shadow="never">
          <el-tabs v-model="activeTab" class="custom-tabs">

            <el-tab-pane label="基础资料" name="profile">
              <div class="form-wrapper">
                <el-form :model="profileForm" label-position="top" class="profile-form">
                  <el-row :gutter="20">
                    <el-col :span="12">
                      <el-form-item label="年龄">
                        <el-input-number v-model="profileForm.age" :min="1" :max="120" size="large" style="width: 100%" />
                      </el-form-item>
                    </el-col>
                    <el-col :span="12">
                      <el-form-item label="专业/方向">
                        <el-input v-model="profileForm.major" placeholder="例如：Java 后端开发 / AI 算法" size="large" />
                      </el-form-item>
                    </el-col>
                  </el-row>
                  <el-form-item label="个人简介 (Bio)">
                    <el-input
                        v-model="profileForm.bio"
                        type="textarea"
                        :rows="4"
                        maxlength="200"
                        show-word-limit
                        placeholder="用一句话介绍一下自己吧..."
                    />
                  </el-form-item>
                  <el-button type="primary" size="large" @click="saveProfile" :loading="savingProfile">
                    保存修改
                  </el-button>
                </el-form>
              </div>
            </el-tab-pane>

            <el-tab-pane label="账号安全" name="security">
              <div class="form-wrapper">
                <el-form
                    ref="pwdFormRef"
                    :model="pwdForm"
                    :rules="pwdRules"
                    label-position="top"
                    class="security-form"
                >
                  <el-form-item label="当前密码" prop="oldPassword">
                    <el-input v-model="pwdForm.oldPassword" type="password" show-password size="large" placeholder="请输入当前使用的密码" />
                  </el-form-item>
                  <el-form-item label="新密码" prop="newPassword">
                    <el-input v-model="pwdForm.newPassword" type="password" show-password size="large" placeholder="请输入新密码（至少6位）" />
                  </el-form-item>
                  <el-form-item label="确认新密码" prop="confirmPassword">
                    <el-input v-model="pwdForm.confirmPassword" type="password" show-password size="large" placeholder="请再次输入新密码" />
                  </el-form-item>
                  <el-button type="warning" size="large" @click="savePassword" :loading="savingPwd">
                    更新密码
                  </el-button>
                </el-form>
              </div>
            </el-tab-pane>

            <el-tab-pane label="偏好设置" name="preferences">
              <div class="pref-list">
                <div class="pref-item">
                  <div class="pref-info">
                    <h4>深色模式</h4>
                    <p>切换系统的深浅色主题，保护视力</p>
                  </div>
                  <el-switch
                      v-model="themeStore.isDark"
                      inline-prompt
                      :active-icon="Moon"
                      :inactive-icon="Sunny"
                      @change="themeStore.toggleTheme"
                      class="theme-switch"
                  />
                </div>
                <div class="pref-divider"></div>
                <div class="pref-item">
                  <div class="pref-info">
                    <h4>专注模式白噪音</h4>
                    <p>进入番茄钟时，是否默认开启雨声白噪音</p>
                  </div>
                  <el-switch v-model="autoPlayNoise" active-color="var(--primary-color)" />
                </div>
              </div>
            </el-tab-pane>
          </el-tabs>
        </el-card>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { useUserStore } from '@/store/user'
import { useThemeStore } from '@/store/theme'
import { ElMessage } from 'element-plus'
import { uploadAvatarAPI, updateProfileAPI, updatePasswordAPI, getUserInfoAPI } from '@/api/user'
import { Camera, Trophy, DataLine, Calendar, Moon, Sunny } from '@element-plus/icons-vue'

const userStore = useUserStore()
const themeStore = useThemeStore()
const userInfo = computed(() => userStore.userInfo)
const defaultAvatar = 'https://cube.elemecdn.com/3/7c/3ea6beec64369c2642b92c6726f1epng.png'

const activeTab = ref('profile')
const savingProfile = ref(false)
const savingPwd = ref(false)
const autoPlayNoise = ref(localStorage.getItem('autoNoise') === 'true')

// 表单数据
const profileForm = reactive({
  age: null,
  major: '',
  bio: ''
})

const pwdFormRef = ref(null)
const pwdForm = reactive({
  oldPassword: '',
  newPassword: '',
  confirmPassword: ''
})

// 密码校验规则
const validatePass2 = (rule, value, callback) => {
  if (value === '') {
    callback(new Error('请再次输入新密码'))
  } else if (value !== pwdForm.newPassword) {
    callback(new Error('两次输入密码不一致!'))
  } else {
    callback()
  }
}

const pwdRules = reactive({
  oldPassword: [{ required: true, message: '请输入旧密码', trigger: 'blur' }],
  newPassword: [{ required: true, message: '请输入新密码', trigger: 'blur' }, { min: 6, message: '密码长度至少6位', trigger: 'blur' }],
  confirmPassword: [{ required: true, validator: validatePass2, trigger: 'blur' }]
})

// 初始化表单数据
onMounted(() => {
  profileForm.age = userInfo.value.age
  profileForm.major = userInfo.value.major
  profileForm.bio = userInfo.value.bio
})

const formatDate = (dateStr) => {
  if (!dateStr) return '未知'
  return new Date(dateStr).toLocaleDateString()
}

// 刷新全局用户信息
const refreshUserInfo = async () => {
  const res = await getUserInfoAPI()
  userStore.setUserInfo(res)
}

// 处理头像上传
const handleAvatarUpload = async (options) => {
  const formData = new FormData()
  formData.append('image', options.file)

  try {
    const url = await uploadAvatarAPI(formData)
    // 头像上传成功后，立刻调用更新资料接口绑定 URL
    await updateProfileAPI({ avatar: url })
    ElMessage.success('头像更新成功！')
    await refreshUserInfo()
  } catch (error) {
    // 错误由 axios 拦截器处理
    ElMessage.error('头像上传失败')
  }
}

// 保存资料
const saveProfile = async () => {
  savingProfile.value = true
  try {
    await updateProfileAPI({
      age: profileForm.age,
      major: profileForm.major,
      bio: profileForm.bio
    })
    ElMessage.success('资料更新成功！')
    await refreshUserInfo()
  } catch (error) {
  } finally {
    savingProfile.value = false
  }
}

// 修改密码
const savePassword = async () => {
  if (!pwdFormRef.value) return
  await pwdFormRef.value.validate(async (valid) => {
    if (valid) {
      savingPwd.value = true
      try {
        await updatePasswordAPI({
          oldPassword: pwdForm.oldPassword,
          newPassword: pwdForm.newPassword
        })
        ElMessage.success('密码修改成功，下次请使用新密码登录')
        pwdFormRef.value.resetFields()
      } catch (error) {
      } finally {
        savingPwd.value = false
      }
    }
  })
}
</script>

<style lang="scss" scoped>
.profile-container {
  height: 100%;
}

.layout-grid {
  display: flex;
  gap: 24px;

  @media (max-width: 900px) {
    flex-direction: column;
  }
}

/* 左侧名片 */
.left-column {
  width: 340px;

  @media (max-width: 900px) { width: 100%; }
}

.user-card {
  border-radius: 12px;
  background: var(--bg-card);
  text-align: center;
  padding: 20px 0;

  .avatar-wrapper {
    position: relative;
    width: 100px;
    height: 100px;
    margin: 0 auto 20px;
    border-radius: 50%;

    .avatar-uploader {
      width: 100%;
      height: 100%;
      border-radius: 50%;
      cursor: pointer;
      overflow: hidden;

      .user-avatar { transition: filter 0.3s; }

      .avatar-hover-mask {
        position: absolute;
        top: 0; left: 0; right: 0; bottom: 0;
        background: rgba(0,0,0,0.5);
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        color: white;
        font-size: 24px;
        opacity: 0;
        transition: opacity 0.3s;
        z-index: 2;
      }

      &:hover {
        .user-avatar { filter: blur(2px); }
        .avatar-hover-mask { opacity: 1; }
      }
    }
  }

  .user-info {
    padding: 0 24px;

    .username { font-size: 22px; color: var(--text-main); margin: 0 0 12px; }
    .role-tag { margin-bottom: 20px; }
    .bio { font-size: 14px; color: var(--text-secondary); line-height: 1.6; margin-bottom: 30px; }

    .meta-list {
      display: flex;
      flex-direction: column;
      gap: 16px;
      border-top: 1px solid var(--border-color);
      padding-top: 24px;

      .meta-item {
        display: flex;
        align-items: center;
        gap: 12px;
        color: var(--text-regular);
        font-size: 14px;

        .el-icon { font-size: 18px; color: var(--primary-color); }
      }
    }
  }
}

/* 右侧设置区 */
.right-column {
  flex: 1;
}

.settings-card {
  border-radius: 12px;
  background: var(--bg-card);
  min-height: 500px;

  :deep(.el-tabs__nav-wrap::after) { height: 1px; background-color: var(--border-color); }
  :deep(.el-tabs__item) { font-size: 16px; padding: 0 24px; height: 50px; line-height: 50px; color: var(--text-regular);}
  :deep(.el-tabs__item.is-active) { color: var(--primary-color); font-weight: 600;}
}

.form-wrapper {
  max-width: 600px;
  padding: 24px 12px;

  .el-button { margin-top: 20px; width: 140px; font-weight: 600;}
}

/* 偏好设置列表 */
.pref-list {
  max-width: 600px;
  padding: 24px 12px;

  .pref-item {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 16px 0;

    .pref-info {
      h4 { margin: 0 0 8px; color: var(--text-main); font-size: 16px;}
      p { margin: 0; color: var(--text-secondary); font-size: 13px;}
    }

    .theme-switch {
      --el-switch-on-color: #2C2C2C;
      --el-switch-off-color: #E5E6EB;
    }
  }

  .pref-divider {
    height: 1px;
    background: var(--border-color);
    margin: 8px 0;
  }
}
</style>