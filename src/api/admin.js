import request from '@/utils/request'

export const getSystemStatsAPI = () => {
    return request({ url: '/admin/statistics', method: 'get' })
}

export const getAllUsersAPI = () => {
    return request({ url: '/admin/users', method: 'get' })
}

export const changeUserStatusAPI = (userId, status) => {
    return request({ url: `/admin/user/${userId}/status/${status}`, method: 'put' })
}