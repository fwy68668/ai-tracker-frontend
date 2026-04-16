// src/api/note.js
import request from '@/utils/request'

// 上传包含图片的笔记 (使用 FormData)
export const uploadNoteAPI = (formData) => {
    return request({
        url: '/note/upload',
        method: 'post',
        data: formData,
        headers: {
            'Content-Type': 'multipart/form-data'
        }
    })
}

// 获取知识库列表 (可按标签过滤)
export const getNotesAPI = (tag = '') => {
    return request({
        url: '/note/list',
        method: 'get',
        params: { tag }
    })
}