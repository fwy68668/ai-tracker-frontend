import request from '@/utils/request'

export const getTodayTasksAPI = () => {
    return request({ url: '/task/today', method: 'get' })
}

export const updateTaskStatusAPI = (data) => {
    return request({ url: '/task/status', method: 'put', data })
}

// 获取今日任务统计 (扇形图)
export const getTaskStatisticsAPI = () => {
    return request({ url: '/task/statistics', method: 'get' })
}

export const getWeeklyReportAPI = () => {
    return request({ url: '/task/weekly-report', method: 'get' })
}
export const editTaskContentAPI = (data) => {
    return request({ url: '/task/edit', method: 'put', data })
}
// 获取真实的热力图数据
export const getHeatmapDataAPI = () => {
    return request({ url: '/task/heatmap', method: 'get' })
}