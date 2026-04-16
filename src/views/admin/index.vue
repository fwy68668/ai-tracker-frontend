<template>
  <div class="admin-container">
    <div v-if="userStore.userInfo.role !== 1" class="unauthorized">
      <el-result icon="error" title="403 权限拒绝" sub-title="此区域仅对系统最高指挥官开放" />
    </div>

    <template v-else>
      <div class="stats-panel">
        <el-row :gutter="20">
          <el-col :xs="24" :sm="12" :md="8">
            <el-card shadow="hover" class="stat-card">
              <div class="stat-icon user-bg"><el-icon><UserFilled /></el-icon></div>
              <div class="stat-info">
                <div class="label">全站总用户</div>
                <div class="value">{{ stats.totalUsers || 0 }}</div>
              </div>
            </el-card>
          </el-col>
          <el-col :xs="24" :sm="12" :md="8">
            <el-card shadow="hover" class="stat-card">
              <div class="stat-icon plan-bg"><el-icon><DataBoard /></el-icon></div>
              <div class="stat-info">
                <div class="label">运行中的计划</div>
                <div class="value">{{ stats.totalPlans || 0 }}</div>
              </div>
            </el-card>
          </el-col>
          <el-col :xs="24" :sm="12" :md="8">
            <el-card shadow="hover" class="stat-card">
              <div class="stat-icon task-bg"><el-icon><Checked /></el-icon></div>
              <div class="stat-info">
                <div class="label">累计生成任务</div>
                <div class="value">{{ stats.totalTasks || 0 }}</div>
              </div>
            </el-card>
          </el-col>
        </el-row>
      </div>

      <el-card class="table-card" shadow="never">
        <template #header>
          <div class="card-header">
            <h3><el-icon><Operation /></el-icon> 全局用户治理</h3>
          </div>
        </template>

        <el-table :data="users" style="width: 100%" v-loading="loading">
          <el-table-column prop="id" label="UID" width="80" />
          <el-table-column label="用户身份" width="200">
            <template #default="{ row }">
              <div class="user-cell">
                <el-avatar :size="32" :src="row.avatar || 'https://cube.elemecdn.com/3/7c/3ea6beec64369c2642b92c6726f1epng.png'" />
                <span style="font-weight: 600">{{ row.username }}</span>
                <el-tag v-if="row.role === 1" size="small" type="danger">管理员</el-tag>
              </div>
            </template>
          </el-table-column>
          <el-table-column prop="exp" label="累计总经验 (EXP)" width="150" />
          <el-table-column label="注册时间" width="200">
            <template #default="{ row }">{{ new Date(row.createTime).toLocaleString() }}</template>
          </el-table-column>

          <el-table-column label="账号状态 (封禁开关)" width="150">
            <template #default="{ row }">
              <el-switch
                  v-model="row.status"
                  :active-value="0"
                  :inactive-value="1"
                  active-color="#00b42a"
                  inactive-color="#f53f3f"
                  inline-prompt
                  active-text="正常"
                  inactive-text="封禁"
                  :disabled="row.role === 1"
                  @change="(val) => handleStatusChange(row, val)"
              />
            </template>
          </el-table-column>
        </el-table>
      </el-card>
    </template>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useUserStore } from '@/store/user'
import { getSystemStatsAPI, getAllUsersAPI, changeUserStatusAPI } from '@/api/admin'
import { ElMessage, ElMessageBox } from 'element-plus'
import { UserFilled, DataBoard, Checked, Operation } from '@element-plus/icons-vue'

const userStore = useUserStore()
const stats = ref({})
const users = ref([])
const loading = ref(false)

const fetchData = async () => {
  if (userStore.userInfo.role !== 1) return
  loading.value = true
  try {
    const statsRes = await getSystemStatsAPI()
    stats.value = statsRes

    const usersRes = await getAllUsersAPI()
    users.value = usersRes
  } catch (error) {
    console.error('获取管理数据失败', error)
  } finally {
    loading.value = false
  }
}

const handleStatusChange = async (row, newStatus) => {
  const actionText = newStatus === 1 ? '封禁' : '解封'
  try {
    // 调用我们在后端写好的封禁接口
    await changeUserStatusAPI(row.id, newStatus)
    ElMessage.success(`已成功${actionText}用户 [${row.username}]`)
  } catch (error) {
    // 失败则回退开关状态
    row.status = newStatus === 1 ? 0 : 1
  }
}

onMounted(() => {
  fetchData()
})
</script>

<style lang="scss" scoped>
.admin-container {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.unauthorized {
  margin-top: 100px;
}

.stats-panel {
  .stat-card {
    border: none;
    :deep(.el-card__body) {
      display: flex;
      align-items: center;
      gap: 20px;
      padding: 24px;
    }

    .stat-icon {
      width: 64px;
      height: 64px;
      border-radius: 16px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 32px;

      &.user-bg { background: rgba(22, 93, 255, 0.1); color: #165DFF; }
      &.plan-bg { background: rgba(0, 180, 42, 0.1); color: #00b42a; }
      &.task-bg { background: rgba(255, 125, 0, 0.1); color: #FF7D00; }
    }

    .stat-info {
      .label { color: var(--text-secondary); font-size: 14px; margin-bottom: 8px;}
      .value { color: var(--text-main); font-size: 32px; font-weight: 700; font-family: 'Courier New', Courier, monospace;}
    }
  }
}

.table-card {
  border-radius: 12px;
  background: var(--bg-card);

  .card-header h3 { margin: 0; color: var(--text-main); display: flex; align-items: center; gap: 8px;}

  .user-cell {
    display: flex;
    align-items: center;
    gap: 12px;
  }
}
</style>