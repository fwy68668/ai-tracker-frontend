<template>
  <div class="dashboard-container">
    <el-card class="profile-card" shadow="hover">
      <div class="profile-content">
        <el-avatar :size="64" :src="userStore.userInfo.avatar || defaultAvatar" />
        <div class="info-area">
          <h2 class="greeting">
            {{ getGreeting() }}，<span class="highlight">{{ userStore.userInfo.username || '极客' }}</span>
          </h2>
          <div class="level-badge">
            <el-icon><Trophy /></el-icon>
            Lv. {{ currentLevel }} 专注者
          </div>
        </div>
        <div class="exp-area">
          <div class="exp-text">
            <span>EXP 经验值</span>
            <span class="exp-numbers">{{ userStore.userInfo.exp || 0 }} / {{ nextLevelExp }}</span>
          </div>
          <el-progress
              :percentage="expPercentage"
              :stroke-width="12"
              color="var(--accent-color)"
              striped
              striped-flow
          />
        </div>
      </div>
    </el-card>

    <div class="main-grid">
      <div class="left-column">
        <el-card class="task-card" shadow="hover">
          <template #header>
            <div class="card-header">
              <span class="title"><el-icon><List /></el-icon> 今日待办任务</span>
              <span class="subtitle">打卡可获得 10 EXP</span>
            </div>
          </template>

          <div v-if="tasks.length === 0" class="empty-state">
            <el-empty description="今天没有任务，快去 AI 计划中心生成一个吧！" :image-size="100" />
            <el-button type="primary" @click="router.push('/plan')">前往计划中心</el-button>
          </div>

          <ul v-else class="task-list">
            <li
                v-for="task in tasks"
                :key="task.id"
                class="task-container"
            >
              <div class="task-item" :class="{ 'is-completed': task.isDone }">
                <el-checkbox
                    v-model="task.isDone"
                    @change="(val) => handleCheck(task, val)"
                    size="large"
                />
                <div class="task-info">
                  <span class="task-name">
                    <b class="plan-tag" v-if="task.planDomain">[{{ task.planDomain }}]</b>
                    {{ task.knowledgePoint || '未命名任务' }}
                  </span>
                  <span class="task-time">
                    <el-tag size="small" type="info" style="margin-right:8px;">Day {{ task.dayIndex }}</el-tag>
                    <el-icon><Clock /></el-icon> 建议时长: {{ task.suggestedDuration }} 分钟
                  </span>
                </div>
                <el-button
                    v-if="!task.isDone"
                    type="primary"
                    plain
                    size="small"
                    @click="goToFocus(task.id)"
                >
                  专注模式
                </el-button>
              </div>

              <transition name="el-zoom-in-top">
                <div v-if="task.showUnlock" class="next-day-prompt">
                  <span class="prompt-text">
                    <el-icon color="#00b42a"><MagicStick /></el-icon>
                    今日节点已攻克！是否继续挑战 <b>Day {{ task.dayIndex + 1 }}</b>？
                  </span>
                  <el-button type="success" size="small" round @click="unlockNextDay(task)">
                    开启挑战
                  </el-button>
                </div>
              </transition>

            </li>
          </ul>
        </el-card>
      </div>

      <div class="right-column">
        <el-card class="chart-card" shadow="hover">
          <template #header>
            <div class="card-header">
              <span class="title"><el-icon><PieChart /></el-icon> 今日完成率</span>
            </div>
          </template>
          <div ref="chartRef" class="echarts-container"></div>
        </el-card>

        <el-card class="ai-card" shadow="hover">
          <div class="ai-content">
            <div class="ai-icon-bg">
              <el-icon class="ai-icon"><ChatDotRound /></el-icon>
            </div>
            <h3>AI 导师室</h3>
            <p>基于你本周的打卡与错题，生成专属复盘寄语</p>
            <el-button
                type="primary"
                color="var(--accent-color)"
                class="glow-btn"
                @click="handleGenerateReport"
                :loading="loadingReport"
            >
              <el-icon><MagicStick /></el-icon> 召唤导师复盘
            </el-button>
          </div>
        </el-card>
      </div>
    </div>

    <el-card class="heatmap-card" shadow="hover">
      <template #header>
        <div class="card-header">
          <span class="title"><el-icon><Calendar /></el-icon> 学习贡献度热力图</span>
        </div>
      </template>
      <div class="heatmap-wrapper">
        <div id="heatmap" style="width: 100%; height: 220px;"></div>
      </div>
    </el-card>

    <el-dialog v-model="reportVisible" title="📜 本周导师寄语" width="500px" center>
      <div class="report-content" v-loading="loadingReport">
        <p class="typewriter-text">{{ reportText }}</p>
      </div>
      <template #footer>
        <span class="dialog-footer">
          <el-button type="primary" @click="reportVisible = false">备受鼓舞，继续努力！</el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, nextTick, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useUserStore } from '@/store/user'
import { useThemeStore } from '@/store/theme'
import { ElMessage } from 'element-plus'
import { getTodayTasksAPI, updateTaskStatusAPI, getTaskStatisticsAPI, getWeeklyReportAPI, getHeatmapDataAPI } from '@/api/task'
import { Trophy, List, Clock, PieChart, ChatDotRound, MagicStick, Calendar } from '@element-plus/icons-vue'
import * as echarts from 'echarts'

const router = useRouter()
const userStore = useUserStore()
const themeStore = useThemeStore()
const defaultAvatar = 'https://cube.elemecdn.com/3/7c/3ea6beec64369c2642b92c6726f1epng.png'

// 数据状态
const tasks = ref([])
const chartRef = ref(null)
let chartInstance = null
let heatmapChart = null
const reportVisible = ref(false)
const loadingReport = ref(false)
const reportText = ref('')

const currentLevel = computed(() => Math.floor((userStore.userInfo.exp || 0) / 100) + 1)
const nextLevelExp = computed(() => currentLevel.value * 100)
const expPercentage = computed(() => {
  const exp = userStore.userInfo.exp || 0
  const currentLevelBase = (currentLevel.value - 1) * 100
  return ((exp - currentLevelBase) / 100) * 100
})

const getGreeting = () => {
  const hour = new Date().getHours()
  if (hour < 9) return '晨光熹微，开始学习吧'
  if (hour < 12) return '上午好，保持专注'
  if (hour < 18) return '下午好，继续努力'
  return '夜深了，极客仍在前行'
}

// === 拉取核心数据 ===
const fetchDashboardData = async () => {
  try {
    const taskRes = await getTodayTasksAPI()
    tasks.value = taskRes.map(t => ({
      ...t,
      isDone: t.status === 2,
      showUnlock: false
    }))

    const statRes = await getTaskStatisticsAPI()
    initChart(statRes)
  } catch (error) {
    console.error('获取数据失败', error)
  }
}

// === 处理打卡交互 ===
const handleCheck = async (task, isChecked) => {
  if (task.loading) return
  task.loading = true

  const targetStatus = isChecked ? 2 : 0

  try {
    await updateTaskStatusAPI({ id: task.id, status: targetStatus })

    const hasGranted = task.isExpGranted === 1 || task.isExpGranted === true

    if (isChecked && !hasGranted) {
      userStore.setUserInfo({
        ...userStore.userInfo,
        exp: (userStore.userInfo.exp || 0) + 10
      })
      task.isExpGranted = 1
      ElMessage.success('🎉 攻克节点！EXP +10')
    }

    // 更新前端卡片状态
    task.status = targetStatus
    task.showUnlock = isChecked // 瞬间展开解锁下一天的面板

    // 局部静默更新统计和热力图，不重置列表
    const statRes = await getTaskStatisticsAPI()
    initChart(statRes)
    initHeatmap()

  } catch (error) {
    task.isDone = !isChecked
    ElMessage.error('网络异常，操作失败')
  } finally {
    task.loading = false
  }
}

// === 点击开启下一天 ===
const unlockNextDay = async (task) => {
  task.showUnlock = false
  // 重新向后端拉数据。因为刚才 Day1 已经变成了 status=2，
  // 后端现在会顺理成章地返回 Day 2！
  await fetchDashboardData()
  ElMessage.success(`Day ${task.dayIndex + 1} 已就位！`)
}

// === 图表绘制 ===
const initChart = (statData) => {
  if (!chartRef.value) return
  if (!chartInstance) chartInstance = echarts.init(chartRef.value)

  const completed = statData.completedTasks || 0
  const total = statData.totalTasks || 0
  const uncompleted = total - completed > 0 ? total - completed : 0

  const option = {
    tooltip: { trigger: 'item' },
    color: ['#00b42a', 'rgba(128,128,128,0.1)'], // 环形图变绿
    series: [
      {
        name: '今日进度',
        type: 'pie',
        radius: ['60%', '80%'],
        avoidLabelOverlap: false,
        label: {
          show: true, position: 'center',
          formatter: () => total === 0 ? '0%' : `${Math.round((completed/total)*100)}%`,
          fontSize: 32, fontWeight: 'bold', color: 'var(--text-main)'
        },
        data: total === 0 ? [{ value: 0, name: '暂无任务' }] : [
          { value: completed, name: '已完成' },
          { value: uncompleted, name: '未完成' }
        ]
      }
    ]
  }
  chartInstance.setOption(option)
}

const getHalfYearRange = () => {
  const end = new Date()
  const start = new Date()
  start.setMonth(start.getMonth() - 6)
  const formatDate = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  return [formatDate(start), formatDate(end)]
}

const initHeatmap = async () => {
  const chartDom = document.getElementById('heatmap')
  if (!chartDom) return
  if (!heatmapChart) heatmapChart = echarts.init(chartDom)

  try {
    const res = await getHeatmapDataAPI()
    const realData = res.map(item => {
      if (!item.date) return ['', 0]
      const d = new Date(item.date)
      const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
      return [dateStr, item.count]
    })

    const isDark = themeStore.isDark // 获取当前真实主题

    const option = {
      tooltip: { position: 'top', formatter: (p) => `${echarts.time.format(p.data[0], '{yyyy}-{MM}-{dd}', false)} : 攻克了 ${p.data[1]} 个技术节点` },
      visualMap: {
        min: 0, max: 5, calculable: true, orient: 'horizontal', left: 'right', top: 'top',
        inRange: { color: ['#ebedf0', '#9be9a8', '#40c463', '#30a14e', '#216e39'] }
      },
      calendar: {
        top: 60, left: 30, right: 30, cellSize: ['auto', 16],
        range: getHalfYearRange(),
        // 【核心修复】：基于 isDark 动态注入写死的色值，彻底解决暗黑模式下变白的问题
        itemStyle: {
          borderWidth: 3,
          borderColor: isDark ? '#1d1e23' : '#fff',
          color: isDark ? '#2b2c33' : '#f4f4f5'
        },
        yearLabel: { show: false },
        dayLabel: { nameMap: 'ZH', color: isDark ? '#a3a6ad' : '#606266' },
        monthLabel: { nameMap: 'ZH', color: isDark ? '#a3a6ad' : '#606266' }
      },
      series: { type: 'heatmap', coordinateSystem: 'calendar', data: realData }
    }
    heatmapChart.setOption(option)
  } catch (error) {}
}

const handleGenerateReport = async () => {
  reportVisible.value = true
  loadingReport.value = true
  reportText.value = 'AI 导师正在翻阅你的学习记录，请稍候...'
  try {
    reportText.value = await getWeeklyReportAPI()
  } catch (error) {
    reportText.value = '导师信号不佳，请稍后再试。'
  } finally {
    loadingReport.value = false
  }
}

const goToFocus = (taskId) => {
  router.push({ path: '/focus', query: { taskId } })
}

const handleResize = () => {
  heatmapChart?.resize()
  chartInstance?.resize()
}

// 监听主题切换重新渲染 ECharts
watch(() => themeStore.isDark, () => {
  nextTick(() => {
    heatmapChart?.dispose(); heatmapChart = null;
    chartInstance?.dispose(); chartInstance = null;
    fetchDashboardData()
    initHeatmap()
  })
})

onMounted(() => {
  fetchDashboardData()
  initHeatmap()
  window.addEventListener('resize', handleResize)
})

onUnmounted(() => {
  heatmapChart?.dispose()
  chartInstance?.dispose()
  window.removeEventListener('resize', handleResize)
})
</script>

<style lang="scss" scoped>
.dashboard-container { display: flex; flex-direction: column; gap: 20px; }
.profile-card { border: none; background: var(--bg-card); .profile-content { display: flex; align-items: center; gap: 24px; .info-area { flex: 1; .greeting { margin: 0 0 8px 0; font-size: 24px; color: var(--text-main); .highlight { color: var(--primary-color); } } .level-badge { display: inline-flex; align-items: center; gap: 6px; padding: 4px 12px; background: rgba(255, 125, 0, 0.1); color: var(--accent-color); border-radius: 20px; font-weight: 600; font-size: 14px; } } .exp-area { width: 300px; .exp-text { display: flex; justify-content: space-between; margin-bottom: 8px; font-size: 14px; color: var(--text-secondary); .exp-numbers { color: var(--text-main); font-weight: 600; } } } } }
.main-grid { display: flex; gap: 20px; @media (max-width: 992px) { flex-direction: column; } .left-column { flex: 2; } .right-column { flex: 1; display: flex; flex-direction: column; gap: 20px; } }
.card-header { display: flex; justify-content: space-between; align-items: center; .title { font-weight: 600; font-size: 16px; display: flex; align-items: center; gap: 8px; } .subtitle { font-size: 12px; color: var(--accent-color); } }

.task-card { border: none; height: 100%; .task-list { list-style: none; padding: 0; margin: 0; .task-container { margin-bottom: 16px; border-bottom: 1px solid var(--border-color); padding-bottom: 12px; &:last-child { border-bottom: none; margin-bottom: 0; } } .task-item { display: flex; align-items: center; padding: 8px 0; transition: var(--transition-base); &.is-completed .task-name { text-decoration: line-through; color: var(--text-secondary); } .task-info { flex: 1; margin-left: 16px; display: flex; flex-direction: column; gap: 4px; .task-name { font-size: 15px; color: var(--text-main); font-weight: 500; .plan-tag { color: var(--primary-color); } } .task-time { font-size: 12px; color: var(--text-secondary); display: flex; align-items: center;} } } .next-day-prompt { margin-top: 12px; padding: 12px 16px; background: rgba(0, 180, 42, 0.05); border: 1px dashed #00b42a; border-radius: 8px; display: flex; justify-content: space-between; align-items: center; .prompt-text { font-size: 13px; color: var(--text-regular); display: flex; align-items: center; gap: 8px;} } } }
.chart-card { border: none; .echarts-container { height: 200px; width: 100%; } }
.ai-card { border: none; background: linear-gradient(145deg, var(--bg-card) 0%, rgba(22, 93, 255, 0.05) 100%); text-align: center; .ai-content { padding: 20px 0; .ai-icon-bg { width: 64px; height: 64px; margin: 0 auto 16px; border-radius: 50%; background: rgba(22, 93, 255, 0.1); display: flex; align-items: center; justify-content: center; .ai-icon { font-size: 32px; color: var(--primary-color); } } h3 { margin: 0 0 8px; color: var(--text-main); } p { font-size: 13px; color: var(--text-secondary); margin-bottom: 24px; } .glow-btn { width: 80%; box-shadow: 0 4px 14px rgba(255, 125, 0, 0.4); transition: var(--transition-base); &:hover { transform: translateY(-2px); box-shadow: 0 6px 20px rgba(255, 125, 0, 0.6); } } } }
.heatmap-card { border: none; .heatmap-wrapper { overflow-x: auto; padding-bottom: 8px; &::-webkit-scrollbar { display: none; } } }
.report-content { min-height: 150px; line-height: 1.8; color: var(--text-regular); font-size: 15px; background: var(--bg-body); padding: 20px; border-radius: 8px; border-left: 4px solid var(--accent-color); }
</style>