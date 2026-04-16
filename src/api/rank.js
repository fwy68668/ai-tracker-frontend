import request from '@/utils/request'

export const getWeeklyRankAPI = () => {
    return request({ url: '/rank/weekly', method: 'get' })
}