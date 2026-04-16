// src/api/plan.js
import request from '@/utils/request'

export const generatePlanAPI = (data) => {
    return request({ url: '/plan/generate', method: 'post', data })
}

export const getPlanListAPI = () => {
    return request({ url: '/plan/list', method: 'get' })
}

export const getPlanTasksAPI = (planId) => {
    return request({ url: `/plan/tasks/${planId}`, method: 'get' })
}
export const deletePlanAPI = (planId) => {
    return request({ url: `/plan/${planId}`, method: 'delete' })
}