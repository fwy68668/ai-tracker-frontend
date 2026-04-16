import request from '@/utils/request'

export const loginAPI = (data) => {
    return request({ url: '/user/login', method: 'post', data })
}

export const registerAPI = (data) => {
    return request({ url: '/user/register', method: 'post', data })
}

export const getUserInfoAPI = () => {
    return request({ url: '/user/info', method: 'get' })
}

// 上传头像 (注意是 multipart/form-data)
export const uploadAvatarAPI = (formData) => {
    return request({
        url: '/user/avatar',
        method: 'post',
        data: formData,
        headers: { 'Content-Type': 'multipart/form-data' }
    })
}

// 更新个人资料
export const updateProfileAPI = (data) => {
    return request({ url: '/user/profile', method: 'put', data })
}

// 修改密码
export const updatePasswordAPI = (data) => {
    return request({ url: '/user/password', method: 'put', data })
}