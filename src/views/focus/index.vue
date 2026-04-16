<template>
  <div class="focus-container">
    <div class="top-bar">
      <div class="left-actions">
        <el-button plain round icon="ArrowLeft" @click="handleExit">退出专注</el-button>
      </div>
      <div class="right-actions">
        <div class="noise-toggle" @click="toggleNoise" :class="{ active: noisePlaying }">
          <el-icon><Headset /></el-icon>
          <span>{{ noisePlaying ? '关闭白噪音' : '开启白噪音' }}</span>
        </div>
      </div>
    </div>

    <div class="timer-section">
      <div class="task-info">
        <h3>正在专注</h3>
        <p>执行今日任务中，请保持心流状态...</p>
      </div>

      <div class="timer-circle" :class="{ 'is-running': isRunning }">
        <svg class="progress-ring" width="300" height="300">
          <circle class="ring-bg" cx="150" cy="150" r="140" />
          <circle
              class="ring-progress"
              cx="150" cy="150" r="140"
              :style="{ strokeDashoffset: dashOffset }"
          />
        </svg>
        <div class="time-display">
          <span class="time-text">{{ formattedTime }}</span>
          <span class="time-label">{{ isRunning ? '专注中' : '已暂停' }}</span>
        </div>
      </div>

      <div class="control-actions">
        <el-button
            v-if="!isRunning"
            type="primary"
            size="large"
            class="play-btn glow"
            icon="VideoPlay"
            @click="startTimer"
        >
          开始
        </el-button>
        <el-button
            v-else
            type="warning"
            size="large"
            class="pause-btn"
            icon="VideoPause"
            @click="pauseTimer"
        >
          暂停
        </el-button>
        <el-button
            type="success"
            size="large"
            plain
            icon="Check"
            @click="finishTask"
        >
          提前完成
        </el-button>
      </div>
    </div><div class="focus-footer">by波波的奇思妙想~</div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { updateTaskStatusAPI } from '@/api/task'
import { ArrowLeft, Headset, VideoPlay, VideoPause, Check } from '@element-plus/icons-vue'

const router = useRouter()
const route = useRoute()
const taskId = route.query.taskId

// 计时器逻辑 (默认 25 分钟番茄钟)
const totalSeconds = 25 * 60
const timeLeft = ref(totalSeconds)
const isRunning = ref(false)
let timer = null

// SVG 进度条计算
const circumference = 2 * Math.PI * 140
const dashOffset = computed(() => {
  return circumference - (timeLeft.value / totalSeconds) * circumference
})

const formattedTime = computed(() => {
  const m = Math.floor(timeLeft.value / 60).toString().padStart(2, '0')
  const s = (timeLeft.value % 60).toString().padStart(2, '0')
  return `${m}:${s}`
})

// 纯前端白噪音生成器 (Web Audio API)
let audioCtx = null
let noiseSource = null
const noisePlaying = ref(false)

const createBrownNoise = () => {
  const bufferSize = audioCtx.sampleRate * 2
  const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate)
  const output = buffer.getChannelData(0)
  let lastOut = 0
  for (let i = 0; i < bufferSize; i++) {
    const white = Math.random() * 2 - 1
    output[i] = (lastOut + (0.02 * white)) / 1.02
    lastOut = output[i]
    output[i] *= 3.5 // 补偿音量
  }
  const noise = audioCtx.createBufferSource()
  noise.buffer = buffer
  noise.loop = true

  // 增加低通滤波器让声音更像雨声/海浪声
  const filter = audioCtx.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.value = 400

  noise.connect(filter)
  filter.connect(audioCtx.destination)
  return noise
}

const toggleNoise = () => {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)()

  if (noisePlaying.value) {
    if (noiseSource) noiseSource.stop()
    noisePlaying.value = false
  } else {
    noiseSource = createBrownNoise()
    noiseSource.start()
    noisePlaying.value = true
  }
}

// 计时控制
const startTimer = () => {
  if (timeLeft.value <= 0) return
  isRunning.value = true
  timer = setInterval(() => {
    timeLeft.value--
    if (timeLeft.value <= 0) {
      clearInterval(timer)
      isRunning.value = false
      finishTask() // 倒计时结束自动提交
    }
  }, 1000)
}

const pauseTimer = () => {
  isRunning.value = false
  clearInterval(timer)
}

// 提交实际耗时到后端
const finishTask = async () => {
  pauseTimer()
  const actualDuration = Math.ceil((totalSeconds - timeLeft.value) / 60) // 转换为分钟

  try {
    if (taskId) {
      await updateTaskStatusAPI({
        id: taskId,
        status: 2, // 标记为已完成
        actualDuration: actualDuration === 0 ? 1 : actualDuration // 至少1分钟
      })
      ElMessage.success(`任务完成！专注了 ${actualDuration} 分钟，已同步至云端。`)
    } else {
      ElMessage.warning('未绑定具体任务，专注时间未保存。')
    }
    handleExit(true)
  } catch (error) {
    ElMessage.error('网络异常，提交失败')
  }
}

const handleExit = (force = false) => {
  if (!force && isRunning.value) {
    ElMessageBox.confirm('计时仍在进行中，确定要退出专注模式吗？', '中断警告', {
      confirmButtonText: '确定退出',
      cancelButtonText: '继续专注',
      type: 'warning'
    }).then(() => {
      cleanup()
      router.back()
    }).catch(() => {})
  } else {
    cleanup()
    router.back()
  }
}

const cleanup = () => {
  clearInterval(timer)
  if (noiseSource) noiseSource.stop()
  if (audioCtx) audioCtx.close()
}

onUnmounted(() => {
  cleanup()
})
</script>

<style lang="scss" scoped>
.focus-container {
  height: 100vh;
  width: 100vw;
  background-color: #0f172a; /* 深邃护眼蓝黑 */
  color: #e2e8f0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.focus-footer {
  position: absolute;
  bottom: 20px;
  width: 100%;
  text-align: center;
  font-size: 12px;
  color: #64748b; /* 暗色调，不打扰专注 */
  letter-spacing: 2px;
  opacity: 0.8;
}
.top-bar {
  display: flex;
  justify-content: space-between;
  padding: 30px 40px;

  .noise-toggle {
    display: flex;
    align-items: center;
    gap: 8px;
    cursor: pointer;
    padding: 8px 16px;
    border-radius: 20px;
    background: rgba(255,255,255,0.1);
    transition: all 0.3s;

    &:hover { background: rgba(255,255,255,0.2); }
    &.active {
      background: var(--primary-color);
      color: white;
    }
  }
}

.timer-section {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 40px;

  .task-info {
    text-align: center;
    h3 { font-size: 24px; margin: 0 0 8px 0; letter-spacing: 2px; }
    p { color: #94a3b8; margin: 0; }
  }
}

.timer-circle {
  position: relative;
  width: 300px;
  height: 300px;
  display: flex;
  align-items: center;
  justify-content: center;

  .progress-ring {
    position: absolute;
    transform: rotate(-90deg); /* 从顶部开始 */

    .ring-bg {
      fill: transparent;
      stroke: rgba(255,255,255,0.05);
      stroke-width: 8;
    }
    .ring-progress {
      fill: transparent;
      stroke: var(--primary-color);
      stroke-width: 8;
      stroke-linecap: round;
      stroke-dasharray: 879; /* 2 * pi * 140 */
      transition: stroke-dashoffset 1s linear;
    }
  }

  &.is-running .ring-progress {
    stroke: var(--accent-color); /* 运行中变成橙色 */
    filter: drop-shadow(0 0 10px rgba(255, 125, 0, 0.5));
  }

  .time-display {
    text-align: center;
    z-index: 2;
    .time-text {
      display: block;
      font-size: 64px;
      font-weight: 700;
      font-variant-numeric: tabular-nums; /* 数字等宽对齐 */
      letter-spacing: 2px;
    }
    .time-label {
      font-size: 14px;
      color: #94a3b8;
      text-transform: uppercase;
      letter-spacing: 4px;
    }
  }
}

.control-actions {
  display: flex;
  gap: 20px;

  .glow {
    box-shadow: 0 0 20px rgba(22, 93, 255, 0.4);
  }
}
</style>