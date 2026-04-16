<template>
  <div class="gamification-container">
    <el-card class="medal-card" shadow="never">
      <template #header>
        <div class="card-header">
          <h3><el-icon><Medal /></el-icon> 极客成就勋章墙</h3>
          <span class="subtitle">探索未知，点亮你的专属荣耀</span>
        </div>
      </template>

      <div class="medal-grid">
        <div
            v-for="(medal, index) in medals"
            :key="index"
            class="medal-item"
            :class="{ 'is-locked': !medal.unlocked }"
        >
          <div class="medal-icon-wrapper" :class="medal.colorClass">
            <el-icon class="m-icon"><component :is="medal.icon" /></el-icon>
          </div>
          <div class="medal-info">
            <h4>{{ medal.name }}</h4>
            <p>{{ medal.desc }}</p>
          </div>
          <div v-if="medal.unlocked" class="unlock-badge">已点亮</div>
          <div v-else class="lock-mask"><el-icon><Lock /></el-icon></div>
        </div>
      </div>
    </el-card>

    <el-card class="leaderboard-card" shadow="never">
      <template #header>
        <div class="card-header">
          <h3><el-icon><Trophy /></el-icon> 全站内卷风云榜 (本周)</h3>
          <span class="subtitle">数据由 Redis ZSET 毫秒级实时计算，每周一零点重置</span>
        </div>
      </template>

      <div class="board-wrapper" v-loading="loading">
        <div v-if="rankList.length === 0" class="empty-board">
          <el-empty description="本周还没有卷王诞生，快去打卡抢占榜首！" />
        </div>

        <ul v-else class="rank-list">
          <li
              v-for="(user, index) in rankList"
              :key="user.userId"
              class="rank-item"
              :class="{ 'is-me': user.userId === currentUser.id }"
          >
            <div class="rank-num" :class="getRankClass(index + 1)">
              <span v-if="index > 2">{{ index + 1 }}</span>
              <el-icon v-else><TrophyBase /></el-icon>
            </div>

            <div class="user-info" @click="showUserProfile(user)" style="cursor: pointer;">
              <el-avatar :size="48" :src="user.avatar || 'https://cube.elemecdn.com/3/7c/3ea6beec64369c2642b92c6726f1epng.png'" />
              <div class="meta">
                <span class="name">{{ user.username }} <el-tag v-if="user.userId === currentUser.id" size="small" type="danger" effect="dark">我</el-tag></span>
                <span class="level">Lv. {{ Math.floor(user.exp / 100) + 1 }} 学习者</span>
              </div>
            </div>

            <el-dialog v-model="profileVisible" title="极客名片" width="400px" center>
              <div style="text-align: center;">
                <el-avatar :size="80" :src="selectedUser.avatar || 'https://cube.elemecdn.com/3/7c/3ea6beec64369c2642b92c6726f1epng.png'" />
                <h2 style="margin: 12px 0 4px;">{{ selectedUser.username }}</h2>
                <el-tag size="small" type="warning" effect="dark">Lv. {{ Math.floor((selectedUser.exp || 0) / 100) + 1 }}</el-tag>
                <p style="color: var(--text-secondary); margin-top: 16px;">
                  "{{ selectedUser.bio || '这个极客在默默地内卷，什么都没留下...' }}"
                </p>
              </div>
            </el-dialog>

            <div class="fire-power">
              <el-icon class="fire-icon"><DataLine /></el-icon>
              <span class="exp-val">+{{ user.exp }} EXP</span>
            </div>
          </li>
        </ul>
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useUserStore } from '@/store/user'
import { getWeeklyRankAPI } from '@/api/rank'
import { Medal, Trophy, Lock, Star, FirstAidKit, Lightning, Moon, DataLine, TrophyBase } from '@element-plus/icons-vue'

const userStore = useUserStore()
const currentUser = computed(() => userStore.userInfo)
const rankList = ref([])
const loading = ref(false)

// 纯前端计算勋章解锁状态（基于当前用户的经验值模拟）
const medals = computed(() => {
  const exp = currentUser.value.exp || 0
  return [
    { name: '初出茅庐', desc: '完成第一次系统打卡', icon: 'Star', colorClass: 'bronze', unlocked: exp >= 10 },
    { name: '渐入佳境', desc: '累计获得 100 经验值', icon: 'Lightning', colorClass: 'silver', unlocked: exp >= 100 },
    { name: '自律狂魔', desc: '累计获得 500 经验值', icon: 'FirstAidKit', colorClass: 'gold', unlocked: exp >= 500 },
    { name: '暗夜极客', desc: '在午夜 0 点后完成一次打卡', icon: 'Moon', colorClass: 'purple', unlocked: exp >= 1000 }, // 占位逻辑
  ]
})

const fetchRank = async () => {
  loading.value = true
  try {
    const res = await getWeeklyRankAPI()
    rankList.value = res
  } catch (error) {
    console.error('获取排行榜失败', error)
  } finally {
    loading.value = false
  }
}

const getRankClass = (rank) => {
  if (rank === 1) return 'rank-1'
  if (rank === 2) return 'rank-2'
  if (rank === 3) return 'rank-3'
  return 'rank-other'
}

onMounted(() => {
  fetchRank()
})

const profileVisible = ref(false)
const selectedUser = ref({})

const showUserProfile = (user) => {
  selectedUser.value = user
  profileVisible.value = true
}
</script>

<style lang="scss" scoped>
.gamification-container {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.card-header {
  h3 { margin: 0 0 8px; display: flex; align-items: center; gap: 8px; color: var(--text-main); }
  .subtitle { font-size: 13px; color: var(--text-secondary); }
}

/* 勋章墙 */
.medal-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: 20px;

  .medal-item {
    position: relative;
    display: flex;
    align-items: center;
    gap: 16px;
    padding: 20px;
    background: var(--bg-body);
    border-radius: 12px;
    border: 1px solid var(--border-color);
    overflow: hidden;
    transition: transform 0.3s;

    &:not(.is-locked):hover {
      transform: translateY(-4px);
      box-shadow: 0 8px 24px rgba(0,0,0,0.05);
    }

    &.is-locked {
      opacity: 0.6;
      filter: grayscale(100%);

      .lock-mask {
        position: absolute;
        top: 0; left: 0; right: 0; bottom: 0;
        background: rgba(255,255,255,0.2);
        backdrop-filter: blur(2px);
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 32px;
        color: var(--text-main);
        z-index: 10;
      }
    }

    .medal-icon-wrapper {
      width: 60px;
      height: 60px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 32px;
      color: #fff;
      box-shadow: inset 0 -4px 8px rgba(0,0,0,0.2);

      &.bronze { background: linear-gradient(135deg, #cd7f32, #8b5a2b); }
      &.silver { background: linear-gradient(135deg, #e5e7eb, #9ca3af); }
      &.gold { background: linear-gradient(135deg, #ffd700, #daa520); }
      &.purple { background: linear-gradient(135deg, #8a2be2, #4b0082); }
    }

    .medal-info {
      flex: 1;
      h4 { margin: 0 0 4px; color: var(--text-main); font-size: 15px;}
      p { margin: 0; font-size: 12px; color: var(--text-secondary); line-height: 1.4;}
    }

    .unlock-badge {
      position: absolute;
      top: 12px;
      right: -24px;
      background: #00b42a;
      color: #fff;
      font-size: 10px;
      padding: 2px 24px;
      transform: rotate(45deg);
      font-weight: bold;
    }
  }
}

/* 排行榜 */
.rank-list {
  list-style: none;
  padding: 0;
  margin: 0;

  .rank-item {
    display: flex;
    align-items: center;
    padding: 16px 24px;
    border-bottom: 1px solid var(--border-color);
    transition: background-color 0.2s;

    &:hover { background-color: var(--bg-body); }
    &.is-me { background: rgba(22, 93, 255, 0.05); }

    .rank-num {
      width: 40px;
      font-size: 20px;
      font-weight: 900;
      text-align: center;
      margin-right: 20px;

      &.rank-1 { color: #ffd700; font-size: 28px; filter: drop-shadow(0 2px 4px rgba(255,215,0,0.4));}
      &.rank-2 { color: #c0c0c0; font-size: 26px; }
      &.rank-3 { color: #cd7f32; font-size: 24px; }
      &.rank-other { color: var(--text-secondary); }
    }

    .user-info {
      flex: 1;
      display: flex;
      align-items: center;
      gap: 16px;

      .meta {
        display: flex;
        flex-direction: column;
        gap: 4px;
        .name { font-size: 16px; font-weight: 600; color: var(--text-main); display: flex; align-items: center; gap: 8px;}
        .level { font-size: 13px; color: var(--text-secondary); }
      }
    }

    .fire-power {
      display: flex;
      align-items: center;
      gap: 8px;
      color: var(--accent-color);
      font-weight: 800;
      font-size: 18px;
      font-family: 'Courier New', Courier, monospace;

      .fire-icon { font-size: 20px; }
    }
  }
}
</style>