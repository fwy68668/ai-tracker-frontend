import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import path from 'path'

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src') // 配置 @ 指向 src 目录，写路径更方便
    }
  },
  server: {
    port: 5173,
    open: true, // 启动时自动打开浏览器
    proxy: {
      // 遇到 /api 开头的请求，自动代理到 Spring Boot 后端
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: true,
        // 如果后端接口没有 /api 前缀，需要用 rewrite 去掉。
        // 但我们的 Controller 里写了 @RequestMapping("/api/...")，所以这里不需要 rewrite
      }
    }
  }
})