import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      // 语义化颜色系统 - 基于 WCAG 4.5:1 对比度标准
      colors: {
        // 文字颜色 - 语义化命名
        'text': {
          'primary': '#111827',      // 主要文字，对比度 16.6:1 (白色背景)
          'secondary': '#374151',     // 次要文字，对比度 7.1:1
          'muted': '#6B7280',        // 弱化文字，对比度 4.5:1
          'disabled': '#9CA3AF',     // 禁用文字，对比度 3.1:1
        },
        // 文字在特殊背景上的颜色
        'text-on': {
          'surface': '#111827',       // 在表面背景上的文字
          'dark': '#FFFFFF',          // 在深色背景上的文字，对比度 21:1
          'image': '#FFFFFF',          // 在图片上的文字（配合遮罩使用）
        },
        // 表面/背景颜色
        'surface': {
          'base': '#FFFFFF',          // 基础表面（白色）
          'variant': '#F9FAFB',       // 变体表面（浅灰）
          'elevated': '#FFFFFF',      // 提升表面（卡片）
          'overlay': 'rgba(0, 0, 0, 0.5)', // 遮罩层
        },
        // 遮罩颜色 - 用于图片文字
        'overlay': {
          'dark': 'rgba(0, 0, 0, 0.55)',  // 深色遮罩（55% 黑色）
          'darker': 'rgba(0, 0, 0, 0.7)', // 更深遮罩
          'light': 'rgba(0, 0, 0, 0.3)',  // 浅色遮罩
        },
      },
      backgroundImage: {
        'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
        'gradient-conic':
          'conic-gradient(from 180deg at 50% 50%, var(--tw-gradient-stops))',
        // 图片文字渐变遮罩 - 从底部 55% 黑色渐变到透明
        'image-overlay': 'linear-gradient(to top, rgba(0, 0, 0, 0.55) 0%, rgba(0, 0, 0, 0.55) 55%, transparent 100%)',
        'image-overlay-dark': 'linear-gradient(to top, rgba(0, 0, 0, 0.7) 0%, rgba(0, 0, 0, 0.7) 55%, transparent 100%)',
      },
    },
  },
  plugins: [],
}
export default config

