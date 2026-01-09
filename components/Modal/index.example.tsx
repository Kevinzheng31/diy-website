/**
 * 弹窗模态框组件 - UI 规范改造示例
 * 
 * 改造说明：
 * 1. 使用 modal-content 工具类自动应用合适的文字颜色
 * 2. 确保文字与背景对比度 ≥ 4.5:1
 * 3. 使用 surface-elevated 作为弹窗背景
 * 4. 遮罩层使用 surface-overlay
 */

'use client'

import { useEffect } from 'react'

interface ModalProps {
  isOpen: boolean
  onClose: () => void
  title: string
  children: React.ReactNode
  size?: 'sm' | 'md' | 'lg' | 'xl'
}

export default function Modal({
  isOpen,
  onClose,
  title,
  children,
  size = 'md'
}: ModalProps) {
  // 阻止背景滚动
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = 'unset'
    }
    return () => {
      document.body.style.overflow = 'unset'
    }
  }, [isOpen])

  // 按 ESC 键关闭
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose()
      }
    }
    document.addEventListener('keydown', handleEscape)
    return () => document.removeEventListener('keydown', handleEscape)
  }, [isOpen, onClose])

  if (!isOpen) return null

  const sizeClasses = {
    sm: 'max-w-md',
    md: 'max-w-lg',
    lg: 'max-w-2xl',
    xl: 'max-w-4xl'
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      {/* 遮罩层 - 使用 surface-overlay 确保半透明黑色背景 */}
      <div 
        className="absolute inset-0 surface-overlay"
        style={{ backgroundColor: 'var(--surface-overlay)' }}
      />

      {/* 弹窗内容 - 使用 modal-content 工具类自动应用合适的文字颜色 */}
      <div
        className={`modal-content relative z-10 ${sizeClasses[size]} w-full surface-elevated rounded-lg shadow-2xl overflow-hidden`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* 标题栏 - 使用 text-primary 确保对比度 ≥ 4.5:1 */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h2 className="text-2xl font-bold text-primary">
            {title}
          </h2>
          <button
            onClick={onClose}
            className="text-secondary hover:text-primary transition-colors p-2 rounded-lg hover:bg-gray-100"
            aria-label="关闭"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* 内容区域 - 使用 text-secondary 作为正文颜色 */}
        <div className="p-6">
          <div className="text-secondary">
            {children}
          </div>
        </div>

        {/* 底部操作栏（可选） */}
        <div className="flex items-center justify-end gap-3 p-6 border-t border-gray-200">
          <button
            onClick={onClose}
            className="px-4 py-2 text-secondary hover:text-primary transition-colors rounded-lg hover:bg-gray-100"
          >
            取消
          </button>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-blue-600 text-on-dark rounded-lg font-semibold hover:bg-blue-700 transition-colors"
          >
            确认
          </button>
        </div>
      </div>
    </div>
  )
}

