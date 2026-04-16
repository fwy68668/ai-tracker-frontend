<template>
  <div class="plan-container">
    <el-card class="generator-card" shadow="never">
      <div class="generator-content">
        <div class="header-text">
          <h2><el-icon><Cpu /></el-icon> AI 计划生成枢纽</h2>
          <p>输入你的目标，DeepSeek 将为你拆解每日可执行任务</p>
        </div>

        <div class="input-group">
          <el-input
              v-model="domain"
              placeholder="例如：Vue3 源码解析、Lua 游戏开发..."
              size="large"
              class="domain-input"
          >
            <template #prefix>
              <el-icon><Aim /></el-icon>
            </template>
          </el-input>

          <el-input-number
              v-model="days"
              :min="3"
              :max="30"
              size="large"
              controls-position="right"
              class="days-input"
          />
          <span class="days-label">天</span>

          <el-button
              type="primary"
              size="large"
              class="generate-btn"
              :loading="generating"
              @click="handleGenerate"
          >
            <el-icon v-if="!generating"><MagicStick /></el-icon>
            {{ generating ? '引擎推演中...' : '生成战略' }}
          </el-button>
        </div>
      </div>
    </el-card>

    <div class="layout-grid">
      <div class="history-list">
        <h3>战略库</h3>
        <div
            v-for="plan in planList"
            :key="plan.id"
            class="plan-item"
            :class="{ active: currentPlanId === plan.id }"
            @click="loadPlanTasks(plan.id)"
        >
          <div class="plan-title">{{ plan.domain }}</div>
          <div class="plan-meta">
            <el-tag size="small" :type="plan.status === 2 ? 'success' : 'primary'">
              {{ plan.status === 2 ? '已结项' : '攻坚中' }}
            </el-tag>
            <span class="days-badge">{{ plan.totalDays }} 天</span>
          </div>
        </div>
      </div>

      <div class="timeline-view">
        <div class="timeline-header">
          <h3 v-if="currentPlanId">时间轴全景推演</h3>
          <el-empty v-else description="请在左侧选择一个计划，或在上方新建" />

          <el-button
              v-if="currentPlanId"
              type="danger"
              plain
              size="small"
              :icon="Delete"
              @click="handleDeletePlan"
          >
            销毁计划
          </el-button>
        </div>

        <div v-if="tasks.length > 0" class="custom-timeline">
          <div
              v-for="(task, index) in tasks"
              :key="task.id"
              class="timeline-node"
          >
            <div class="node-indicator">
              <div class="dot" :class="{ 'is-past': task.status > 0, 'is-today': isToday(index) }"></div>
              <div class="line" v-if="index !== tasks.length - 1"></div>
            </div>

            <div class="node-content" :class="{ 'is-past': task.status > 0 }">
              <div class="day-badge">Day {{ task.dayIndex }}</div>
              <div class="task-detail">

                <div class="task-title-row">
                  <h4>{{ task.knowledgePoint }}</h4>
                  <el-button
                      v-if="task.status === 0"
                      link
                      type="primary"
                      :icon="Edit"
                      @click="openEditDialog(task)"
                  >
                    编辑
                  </el-button>
                </div>

                <div class="task-footer">
                  <span class="duration"><el-icon><Clock /></el-icon> {{ task.suggestedDuration }} min</span>
                  <span class="status-text" :class="getStatusClass(task.status)">
                    {{ getStatusText(task.status) }}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <el-dialog v-model="editVisible" title="微调计划任务" width="500px">
      <el-form label-position="top">
        <el-form-item label="任务内容">
          <el-input v-model="editingTask.knowledgePoint" type="textarea" :rows="3" />
        </el-form-item>
        <el-form-item label="预计耗时 (分钟)">
          <el-input-number v-model="editingTask.suggestedDuration" :min="5" :max="300" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="editVisible = false">取消</el-button>
        <el-button type="primary" @click="submitEdit">保存修改</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
// 注意这里的导入：删除了错误的 Target，补齐了 Edit 和 Delete 图标
import { Cpu, Aim, MagicStick, Clock, Edit, Delete } from '@element-plus/icons-vue'

// API 导入
import { generatePlanAPI, getPlanListAPI, getPlanTasksAPI, deletePlanAPI } from '@/api/plan'
import { editTaskContentAPI } from '@/api/task'

const domain = ref('')
const days = ref(7)
const generating = ref(false)

const planList = ref([])
const currentPlanId = ref(null)
const tasks = ref([])

// 编辑任务状态
const editVisible = ref(false)
const editingTask = ref({})

// --- 基础拉取逻辑 ---
const fetchPlans = async () => {
  try {
    const res = await getPlanListAPI()
    planList.value = res
    if (res.length > 0 && !currentPlanId.value) {
      loadPlanTasks(res[0].id)
    }
  } catch (error) {
    console.error('拉取计划库失败', error)
  }
}

const loadPlanTasks = async (planId) => {
  currentPlanId.value = planId
  try {
    tasks.value = await getPlanTasksAPI(planId)
  } catch (error) {
    console.error('拉取时间轴失败', error)
  }
}

// --- 生成计划逻辑 ---
const handleGenerate = async () => {
  if (!domain.value.trim()) {
    ElMessage.warning('目标领域不能为空！')
    return
  }
  generating.value = true
  try {
    await generatePlanAPI({ domain: domain.value, totalDays: days.value })
    ElMessage.success('计划生成成功！')
    domain.value = ''
    await fetchPlans()
  } catch (error) {
  } finally {
    generating.value = false
  }
}

// --- 新增：删除计划逻辑 ---
const handleDeletePlan = () => {
  ElMessageBox.confirm('确定要彻底摧毁这个计划吗？关联的任务记录也将灰飞烟灭。', '高危操作', {
    confirmButtonText: '确定销毁',
    cancelButtonText: '手滑了',
    type: 'error'
  }).then(async () => {
    try {
      await deletePlanAPI(currentPlanId.value)
      ElMessage.success('计划已销毁')
      currentPlanId.value = null
      tasks.value = []
      await fetchPlans() // 刷新列表
    } catch (error) {
      console.error('删除计划失败', error)
    }
  }).catch(() => {})
}

// --- 新增：编辑任务逻辑 ---
const openEditDialog = (task) => {
  editingTask.value = { ...task } // 深拷贝，防止直接污染视图
  editVisible.value = true
}

const submitEdit = async () => {
  try {
    await editTaskContentAPI(editingTask.value)
    ElMessage.success('任务修改成功')
    editVisible.value = false
    await loadPlanTasks(currentPlanId.value) // 刷新时间轴以显示最新数据
  } catch (error) {
    console.error('修改任务失败', error)
  }
}

// --- UI 状态辅助函数 ---
const isToday = (index) => {
  return tasks.value[index].status === 0 && (index === 0 || tasks.value[index-1].status !== 0)
}

const getStatusText = (status) => {
  switch(status) {
    case 0: return '待执行'
    case 1: return '进行中'
    case 2: return '已完成'
    case 3: return '已逾期'
    default: return '未知'
  }
}

const getStatusClass = (status) => {
  switch(status) {
    case 2: return 'text-success'
    case 3: return 'text-danger'
    default: return 'text-pending'
  }
}

onMounted(() => {
  fetchPlans()
})
</script>

<style lang="scss" scoped>
.plan-container {
  display: flex;
  flex-direction: column;
  gap: 24px;
  height: calc(100vh - 120px);
}

/* 顶部生成器 */
.generator-card {
  background: var(--bg-card);
  border: 1px solid var(--border-color);
  border-radius: 12px;
  flex-shrink: 0; /* 防止被挤压 */

  .generator-content { padding: 20px; }
  .header-text {
    margin-bottom: 20px;
    h2 { margin: 0 0 8px; display: flex; align-items: center; gap: 8px; color: var(--text-main); }
    p { margin: 0; color: var(--text-secondary); font-size: 14px; }
  }

  .input-group {
    display: flex; align-items: center; gap: 16px;
    @media (max-width: 768px) { flex-direction: column; align-items: stretch; } /* 移动端表单折行 */

    .domain-input { flex: 1; }
    .days-wrapper { display: flex; align-items: center; gap: 8px; }
    .days-input { width: 120px; }
    .days-label { color: var(--text-regular); font-size: 14px; font-weight: 600; }

    .generate-btn {
      min-width: 140px; background: linear-gradient(135deg, var(--primary-color), var(--accent-color)); border: none; transition: transform 0.2s, box-shadow 0.2s;
      &:hover { transform: translateY(-2px); box-shadow: 0 4px 12px rgba(255, 125, 0, 0.3); }
    }
  }
}

/* --- 下方左右分栏架构 --- */
.layout-grid {
  display: flex;
  gap: 24px;
  flex: 1;
  min-height: 0; /* 允许子元素内部滚动 */

  @media (max-width: 900px) {
    flex-direction: column; /* 移动端上下排布 */
    gap: 16px;
  }

  h3 { color: var(--text-main); margin-top: 0; margin-bottom: 16px; font-size: 16px;}

  /* 左侧：战略库 */
  .history-list {
    flex: 0 0 280px;
    background: var(--bg-card);
    border-radius: 12px;
    padding: 20px;
    border: 1px solid var(--border-color);
    overflow-y: auto;

    /* 移动端形态反转：横向滑动卡片列 */
    @media (max-width: 900px) {
      flex: none;
      width: 100%;
      padding: 12px;
      display: flex;
      flex-direction: row;
      overflow-x: auto;
      scroll-snap-type: x mandatory;
      &::-webkit-scrollbar { display: none; }

      h3 { display: none; /* 移动端隐藏标题栏 */ }
    }

    .plan-item {
      padding: 16px; border: 1px solid var(--border-color); border-radius: 8px; margin-bottom: 12px; cursor: pointer; transition: all 0.2s; background: var(--bg-body);

      @media (max-width: 900px) {
        flex-shrink: 0;
        width: 220px; /* 卡片宽度 */
        margin-bottom: 0;
        margin-right: 12px;
        scroll-snap-align: start;
      }

      &:hover { border-color: var(--primary-color); }
      &.active {
        background: rgba(22, 93, 255, 0.05); border-color: var(--primary-color); border-left: 4px solid var(--primary-color);
        @media (max-width: 900px) { border-left: 1px solid var(--primary-color); border-top: 4px solid var(--primary-color); } /* 移动端强调线上移 */
      }

      .plan-title { font-weight: 600; color: var(--text-main); margin-bottom: 8px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;}
      .plan-meta { display: flex; justify-content: space-between; align-items: center; .days-badge { font-size: 12px; color: var(--text-secondary); font-weight: 600;} }
    }
  }

  /* 右侧：全局时间轴 */
  .timeline-view {
    flex: 1;
    background: var(--bg-card);
    border-radius: 12px;
    padding: 20px 40px;
    border: 1px solid var(--border-color);
    overflow-y: auto;

    @media (max-width: 768px) { padding: 20px 16px; }

    .timeline-header {
      display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px;
      h3 { margin-bottom: 0; }
    }
  }
}

/* 极客风自定义时间轴保留原样... */
.custom-timeline { display: flex; flex-direction: column; .timeline-node { display: flex; min-height: 80px; .node-indicator { width: 40px; display: flex; flex-direction: column; align-items: center; position: relative; .dot { width: 14px; height: 14px; border-radius: 50%; background: var(--bg-body); border: 3px solid var(--border-color); z-index: 2; transition: all 0.3s; &.is-past { border-color: var(--primary-color); background: var(--primary-color); } &.is-today { border-color: var(--accent-color); box-shadow: 0 0 10px rgba(255, 125, 0, 0.5); transform: scale(1.2); } } .line { position: absolute; top: 14px; bottom: -14px; width: 2px; background: var(--border-color); z-index: 1; } } .node-content { flex: 1; padding-bottom: 24px; display: flex; gap: 16px; opacity: 0.9; &.is-past { opacity: 0.6; } .day-badge { font-family: 'Courier New', Courier, monospace; font-weight: 800; font-size: 18px; color: var(--primary-color); width: 60px; @media (max-width:768px) { width: 50px; font-size: 16px; } } .task-detail { flex: 1; background: var(--bg-body); padding: 16px; border-radius: 8px; border: 1px solid transparent; transition: border-color 0.3s; &:hover { border-color: var(--border-color); } .task-title-row { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 12px; h4 { margin: 0; color: var(--text-main); font-size: 15px; line-height: 1.4; flex: 1; } } .task-footer { display: flex; justify-content: space-between; font-size: 13px; .duration { color: var(--text-secondary); display: flex; align-items: center; gap: 4px;} .text-success { color: #00b42a; font-weight: 600;} .text-danger { color: #f53f3f; font-weight: 600;} .text-pending { color: var(--text-regular); } } } } } }
</style>