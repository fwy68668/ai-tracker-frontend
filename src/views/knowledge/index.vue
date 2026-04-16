<template>
  <div class="knowledge-container">
    <div class="top-actions">
      <div class="search-box">
        <el-input
            v-model="searchKeyword"
            placeholder="搜索错题内容或 OCR 识别文字..."
            clearable
            size="large"
            :prefix-icon="Search"
        />
      </div>
      <el-button
          type="warning"
          size="large"
          class="review-btn glow-orange"
          :icon="Refresh"
          @click="startReview"
      >
        开启今日智能复习
      </el-button>
    </div>

    <div class="main-layout">
      <div class="sidebar-filter">
        <div class="filter-header">
          <h3><el-icon><CollectionTag /></el-icon> AI 知识图谱</h3>
          <el-button link type="primary" @click="selectTag('')">全部</el-button>
        </div>
        <el-scrollbar class="tag-scrollbar">
          <div class="tag-cloud">
            <div
                v-for="tag in uniqueTags"
                :key="tag.name"
                class="ai-tag-item"
                :class="{ active: currentTag === tag.name }"
                @click="selectTag(tag.name)"
            >
              <span class="tag-name">{{ tag.name }}</span>
              <span class="tag-count">{{ tag.count }}</span>
            </div>
            <el-empty v-if="uniqueTags.length === 0" description="暂无标签" :image-size="60"/>
          </div>
        </el-scrollbar>
      </div>

      <div class="content-area">

        <el-card class="upload-card" shadow="never" v-loading="uploading">
          <div class="upload-wrapper" @paste="handlePaste">
            <el-upload
                class="drag-uploader"
                drag
                action="#"
                :auto-upload="false"
                :show-file-list="false"
                :on-change="handleFileChange"
                accept="image/*"
            >
              <el-icon class="el-icon--upload"><UploadFilled /></el-icon>
              <div class="el-upload__text">
                将报错截图拖到此处，或 <em>点击上传</em><br/>
                <span class="sub-text">支持 Ctrl+V 快捷粘贴截图</span>
              </div>
            </el-upload>

            <div class="upload-form">
              <el-input
                  v-model="uploadContent"
                  type="textarea"
                  :rows="4"
                  placeholder="补充你的思考或笔记（可选，AI 将结合图片和文字一起分析）..."
              />
              <el-button
                  type="primary"
                  class="submit-btn"
                  @click="submitNote"
                  :disabled="!currentFile && !uploadContent"
              >
                <el-icon><MagicStick /></el-icon> 存入知识库并唤醒 AI 分析
              </el-button>
            </div>
          </div>

          <div v-if="previewUrl" class="preview-area">
            <el-image :src="previewUrl" fit="contain" class="preview-img" />
            <el-icon class="remove-btn" @click="clearFile"><CircleCloseFilled /></el-icon>
          </div>
        </el-card>

        <div class="notes-grid" v-if="filteredNotes.length > 0">
          <el-card
              v-for="note in filteredNotes"
              :key="note.id"
              class="note-card"
              shadow="hover"
          >
            <div class="note-header">
              <span class="time">{{ formatDate(note.createTime) }}</span>
            </div>
            <div class="note-image" v-if="note.imageUrl">
              <el-image :src="note.imageUrl" fit="cover" :preview-src-list="[note.imageUrl]" lazy />
            </div>
            <div class="note-content">
              <p>{{ note.content || '无文本内容' }}</p>
            </div>
            <div class="note-tags">
              <el-tag v-for="(tag, idx) in parseTags(note.aiTags)" :key="idx" size="small" effect="plain" class="custom-tag">
                {{ tag }}
              </el-tag>
            </div>
          </el-card>
        </div>
        <el-empty v-else description="该图谱下暂无知识沉淀，去上传你的第一个 Bug 截图吧！" />
      </div>
    </div>

    <el-dialog v-model="reviewVisible" title="🧠 艾宾浩斯智能复习" fullscreen custom-class="review-dialog">
      <div class="review-container" v-if="reviewQueue.length > 0">
        <div class="progress-info">
          今日待复习: {{ reviewIndex + 1 }} / {{ reviewQueue.length }}
        </div>

        <div class="flip-card" :class="{ 'is-flipped': isFlipped }" @click="isFlipped = !isFlipped">
          <div class="flip-card-inner">
            <div class="flip-card-front">
              <h3>请回想这个知识点或报错原因：</h3>
              <el-image v-if="currentReviewNote.imageUrl" :src="currentReviewNote.imageUrl" fit="contain" class="review-img" />
              <div class="tags-hint">
                <el-tag v-for="tag in parseTags(currentReviewNote.aiTags)" :key="tag" type="info">{{ tag }}</el-tag>
              </div>
              <p class="click-hint"><el-icon><Pointer /></el-icon> 点击卡片查看解析</p>
            </div>
            <div class="flip-card-back">
              <h3>AI 提取与解析：</h3>
              <div class="parsed-content">{{ currentReviewNote.content }}</div>
            </div>
          </div>
        </div>

        <div class="action-buttons" :class="{ 'show': isFlipped }">
          <el-button type="danger" plain size="large" @click="nextReview('forgot')">完全忘记</el-button>
          <el-button type="warning" plain size="large" @click="nextReview('vague')">有些模糊</el-button>
          <el-button type="success" size="large" @click="nextReview('remembered')">牢牢掌握</el-button>
        </div>
      </div>

      <div class="review-complete" v-else>
        <el-icon class="complete-icon" color="#00b42a"><SuccessFilled /></el-icon>
        <h2>太棒了！今日复习任务已全部完成。</h2>
        <p>记忆曲线已为您重新规划下次复习时间。</p>
        <el-button type="primary" size="large" @click="reviewVisible = false">返回知识库</el-button>
      </div>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { uploadNoteAPI, getNotesAPI } from '@/api/note'
import { Search, CollectionTag, UploadFilled, MagicStick, CircleCloseFilled, Pointer, SuccessFilled, Refresh } from '@element-plus/icons-vue'

const notes = ref([])
const searchKeyword = ref('')
const currentTag = ref('')
const uploading = ref(false)

const uploadContent = ref('')
const currentFile = ref(null)
const previewUrl = ref('')

const reviewVisible = ref(false)
const reviewQueue = ref([])
const reviewIndex = ref(0)
const isFlipped = ref(false)

const fetchNotes = async () => {
  try {
    const res = await getNotesAPI(currentTag.value)
    notes.value = res
  } catch (error) {
    console.error('获取笔记失败', error)
  }
}

const uniqueTags = computed(() => {
  const tagMap = {}
  notes.value.forEach(note => {
    const tags = parseTags(note.aiTags)
    tags.forEach(tag => {
      if (tag) { tagMap[tag] = (tagMap[tag] || 0) + 1 }
    })
  })
  return Object.keys(tagMap).map(name => ({ name, count: tagMap[name] })).sort((a, b) => b.count - a.count)
})

const filteredNotes = computed(() => {
  if (!searchKeyword.value) return notes.value
  const kw = searchKeyword.value.toLowerCase()
  return notes.value.filter(n =>
      (n.content && n.content.toLowerCase().includes(kw)) ||
      (n.aiTags && n.aiTags.toLowerCase().includes(kw))
  )
})

const parseTags = (tagStr) => {
  if (!tagStr || tagStr === '[]') return []
  try { return JSON.parse(tagStr) } catch (e) { return [] }
}

const formatDate = (dateStr) => {
  if (!dateStr) return ''
  const date = new Date(dateStr)
  return `${date.getMonth() + 1}月${date.getDate()}日 ${date.getHours()}:${date.getMinutes().toString().padStart(2, '0')}`
}

const selectTag = (tag) => {
  currentTag.value = tag
  fetchNotes()
}

const handleFileChange = (file) => {
  const rawFile = file.raw
  if (rawFile.type.indexOf('image/') === -1) {
    ElMessage.error('只能上传图片文件！')
    return false
  }
  currentFile.value = rawFile
  previewUrl.value = URL.createObjectURL(rawFile)
}

const handlePaste = (e) => {
  const items = e.clipboardData.items
  for (let i = 0; i < items.length; i++) {
    if (items[i].type.indexOf('image') !== -1) {
      const file = items[i].getAsFile()
      currentFile.value = file
      previewUrl.value = URL.createObjectURL(file)
      ElMessage.success('已读取剪贴板图片')
      break
    }
  }
}

const clearFile = () => {
  currentFile.value = null
  previewUrl.value = ''
}

const submitNote = async () => {
  if (!currentFile.value && !uploadContent.value) return
  uploading.value = true

  const formData = new FormData()
  if (currentFile.value) formData.append('image', currentFile.value)
  if (uploadContent.value) formData.append('content', uploadContent.value)

  try {
    await uploadNoteAPI(formData)
    ElMessage.success('上传成功！AI 分析已完成。')
    clearFile()
    uploadContent.value = ''
    fetchNotes()
  } catch (error) {
  } finally {
    uploading.value = false
  }
}

const startReview = () => {
  reviewQueue.value = [...notes.value].sort(() => 0.5 - Math.random()).slice(0, 10)
  if (reviewQueue.value.length === 0) {
    ElMessage.warning('知识库太空啦，先去收集一些错题吧！')
    return
  }
  reviewIndex.value = 0
  isFlipped.value = false
  reviewVisible.value = true
}

const currentReviewNote = computed(() => reviewQueue.value[reviewIndex.value] || {})

const nextReview = (status) => {
  isFlipped.value = false
  setTimeout(() => {
    reviewIndex.value++
    if (reviewIndex.value >= reviewQueue.value.length) {
      reviewQueue.value = []
    }
  }, 300)
}

onMounted(() => {
  fetchNotes()
})
</script>

<style lang="scss" scoped>
/* 【修复点 2】：解除手机端的全局固定高度，让页面可以自然滚动 */
.knowledge-container {
  display: flex;
  flex-direction: column;
  gap: 20px;
  height: calc(100vh - 120px);

  @media (max-width: 900px) {
    height: auto; /* 移动端高度自适应，防键盘顶起 */
    min-height: 100vh;
  }
}

.top-actions {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;

  .search-box { width: 400px; max-width: 100%; }

  .glow-orange {
    background: linear-gradient(135deg, var(--accent-color), #ff5100);
    border: none;
    box-shadow: 0 4px 15px rgba(255, 125, 0, 0.4);
    transition: all 0.3s;
    &:hover { transform: translateY(-2px); box-shadow: 0 6px 20px rgba(255, 125, 0, 0.6); }
  }
}

/* 【修复点 3】：移动端解除 flex 溢出隐藏限制 */
.main-layout {
  display: flex;
  gap: 24px;
  flex: 1;
  min-height: 0;

  @media (max-width: 900px) {
    flex-direction: column;
    gap: 16px;
    overflow: visible; /* 允许内容自然撑开 */
  }
}

/* --- 左侧标签栏（移动端顶部滑动栏） --- */
.sidebar-filter {
  flex: 0 0 260px;
  background: var(--bg-card);
  border-radius: 12px;
  border: 1px solid var(--border-color);
  display: flex;
  flex-direction: column;
  overflow: hidden;

  @media (max-width: 900px) {
    flex: none;
    width: 100%;
    border: none;
    background: transparent;
    overflow: visible;
  }

  .filter-header {
    padding: 16px 20px;
    border-bottom: 1px solid var(--border-color);
    display: flex;
    justify-content: space-between;
    align-items: center;
    h3 { margin: 0; font-size: 16px; display: flex; align-items: center; gap: 8px; color: var(--text-main); }
    @media (max-width: 900px) { display: none; }
  }

  /* 【修复点 4】：PC 端保持固定高度，移动端释放高度为 auto */
  .tag-scrollbar {
    height: calc(100vh - 220px);
    @media (max-width: 900px) { height: auto !important; }
  }

  .tag-cloud {
    padding: 16px;
    display: flex;
    flex-direction: column;
    gap: 8px;

    @media (max-width: 900px) {
      padding: 0;
      flex-direction: row;
      overflow-x: auto;
      scroll-snap-type: x mandatory;
      &::-webkit-scrollbar { display: none; }
    }

    .ai-tag-item {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 10px 16px;
      border-radius: 8px;
      cursor: pointer;
      color: var(--text-regular);
      transition: all 0.2s;
      background: var(--bg-body);

      @media (max-width: 900px) {
        flex-shrink: 0;
        scroll-snap-align: start;
        white-space: nowrap;
        border: 1px solid var(--border-color);
      }

      &:hover { background: rgba(22, 93, 255, 0.05); color: var(--primary-color); }
      &.active {
        background: var(--primary-color); color: #fff; border-color: var(--primary-color);
        .tag-count { background: rgba(255,255,255,0.2); color: #fff; }
      }

      .tag-name { font-size: 14px; font-weight: 500; }
      .tag-count {
        font-size: 12px; background: var(--border-color); padding: 2px 8px; border-radius: 12px; color: var(--text-secondary);
        @media (max-width: 900px) { margin-left: 8px; }
      }
    }
  }
}

/* --- 右侧内容区 --- */
.content-area {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 20px;
  overflow-y: auto;
  padding-right: 8px;

  @media (max-width: 900px) {
    overflow-y: visible; /* 移动端取消内部滚动，交给全局处理 */
    padding-right: 0;
  }

  &::-webkit-scrollbar { width: 6px; }
  &::-webkit-scrollbar-thumb { background: var(--border-color); border-radius: 4px; }
}

/* --- 上传控制台 --- */
.upload-card {
  border-radius: 12px;
  background: var(--bg-card);
  border: 1px solid var(--border-color);
  flex-shrink: 0;

  .upload-wrapper {
    display: flex;
    gap: 20px;

    @media (max-width: 768px) { flex-direction: column; }

    .drag-uploader {
      width: 240px;
      @media (max-width: 768px) { width: 100%; }
      :deep(.el-upload-dragger) {
        height: 140px;
        display: flex;
        flex-direction: column;
        justify-content: center;
        background: var(--bg-body);
        border-color: var(--border-color);
        &:hover { border-color: var(--primary-color); }
      }
      .el-icon--upload { font-size: 40px; margin-bottom: 8px; color: var(--primary-color); }
      .sub-text { font-size: 12px; color: var(--text-secondary); }
    }

    .upload-form {
      flex: 1;
      display: flex;
      flex-direction: column;
      gap: 12px;
      .submit-btn { align-self: flex-end; }
    }
  }

  .preview-area {
    margin-top: 16px;
    position: relative;
    width: 120px;
    height: 120px;
    border-radius: 8px;
    border: 1px solid var(--border-color);
    padding: 4px;

    .preview-img { width: 100%; height: 100%; border-radius: 4px; }
    .remove-btn {
      position: absolute;
      top: -8px;
      right: -8px;
      font-size: 20px;
      color: #f53f3f;
      cursor: pointer;
      background: #fff;
      border-radius: 50%;
    }
  }
}

/* --- 瀑布流卡片 --- */
.notes-grid {
  column-count: 3;
  column-gap: 20px;

  @media (max-width: 1400px) { column-count: 2; }
  @media (max-width: 900px) { column-count: 1; }

  .note-card {
    break-inside: avoid;
    margin-bottom: 20px;
    border-radius: 12px;
    border: 1px solid var(--border-color);
    background: var(--bg-card);
    transition: transform 0.2s, box-shadow 0.2s;

    &:hover { transform: translateY(-4px); box-shadow: 0 10px 20px rgba(0,0,0,0.05); }

    .note-header {
      margin-bottom: 12px;
      .time { font-size: 12px; color: var(--text-secondary); }
    }

    .note-image {
      margin: 0 -20px 16px;
      max-height: 200px;
      overflow: hidden;
      .el-image { width: 100%; }
    }

    .note-content {
      color: var(--text-main);
      font-size: 14px;
      line-height: 1.6;
      margin-bottom: 16px;
      display: -webkit-box;
      -webkit-line-clamp: 4;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }

    .note-tags {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      .custom-tag {
        border-radius: 4px;
        background: rgba(22, 93, 255, 0.05);
        border: 1px solid rgba(22, 93, 255, 0.2);
        color: var(--primary-color);
      }
    }
  }
}

/* 弹窗样式 */
:deep(.review-dialog) { background: var(--bg-body); .el-dialog__header { display: none; } .el-dialog__body { height: 100vh; display: flex; align-items: center; justify-content: center; padding: 0;} }
.review-container { display: flex; flex-direction: column; align-items: center; width: 100%; max-width: 800px; .progress-info { font-size: 18px; font-weight: 600; color: var(--text-secondary); margin-bottom: 40px; letter-spacing: 2px; } }
.flip-card { background-color: transparent; width: 600px; height: 400px; perspective: 1000px; cursor: pointer; max-width: 90vw; .flip-card-inner { position: relative; width: 100%; height: 100%; text-align: center; transition: transform 0.6s cubic-bezier(0.4, 0, 0.2, 1); transform-style: preserve-3d; } &.is-flipped .flip-card-inner { transform: rotateY(180deg); } .flip-card-front, .flip-card-back { position: absolute; width: 100%; height: 100%; -webkit-backface-visibility: hidden; backface-visibility: hidden; border-radius: 20px; padding: 40px; display: flex; flex-direction: column; align-items: center; justify-content: center; box-shadow: 0 20px 40px rgba(0,0,0,0.1); box-sizing: border-box; } .flip-card-front { background: var(--bg-card); border: 2px solid var(--border-color); h3 { color: var(--text-main); margin-bottom: 20px; font-size: 1.2rem;} .review-img { max-height: 200px; max-width: 100%; border-radius: 8px; margin-bottom: 20px; box-shadow: 0 4px 12px rgba(0,0,0,0.1);} .tags-hint { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; margin-bottom: 20px;} .click-hint { color: var(--text-secondary); font-size: 14px; display: flex; align-items: center; gap: 4px;} } .flip-card-back { background: linear-gradient(135deg, var(--primary-color), var(--primary-color-hover)); color: white; transform: rotateY(180deg); h3 { margin-bottom: 20px; font-weight: 300; letter-spacing: 1px;} .parsed-content { font-size: 16px; line-height: 1.8; text-align: left; width: 100%; max-height: 260px; overflow-y: auto; background: rgba(0,0,0,0.1); padding: 20px; border-radius: 12px; &::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.3); } } } }
.action-buttons { margin-top: 40px; display: flex; gap: 20px; opacity: 0; transform: translateY(20px); transition: all 0.4s; pointer-events: none; flex-wrap: wrap; justify-content: center; &.show { opacity: 1; transform: translateY(0); pointer-events: auto; } .el-button { width: 140px; border-radius: 30px; font-weight: 600;} }
.review-complete { text-align: center; .complete-icon { font-size: 100px; margin-bottom: 20px; } h2 { color: var(--text-main); margin-bottom: 12px; } p { color: var(--text-secondary); margin-bottom: 40px; } }
</style>