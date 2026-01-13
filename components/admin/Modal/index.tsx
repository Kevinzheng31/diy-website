/**
 * 通用后台模态框组件
 * 统一使用 UI 设计规范：modal-content + overlay-dark
 * 确保所有文字对比度 ≥ 4.5:1
 */

'use client'

import { useEffect } from 'react'

interface AdminModalProps {
  isOpen: boolean
  onClose: () => void
  title: string
  children: React.ReactNode
  size?: 'sm' | 'md' | 'lg' | 'xl'
  footer?: React.ReactNode
}

export default function AdminModal({
  isOpen,
  onClose,
  title,
  children,
  size = 'md',
  footer
}: AdminModalProps) {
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
      className="fixed inset-0 overlay-dark flex items-center justify-center z-50 p-4"
      style={{ backgroundColor: 'var(--overlay-dark)' }}
      onClick={onClose}
    >
      {/* 模态框内容 - 使用 modal-content 工具类自动应用合适的文字颜色 */}
      <div
        className={`modal-content surface-elevated relative z-10 ${sizeClasses[size]} w-full rounded-lg shadow-2xl overflow-hidden`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* 标题栏 - 使用 text-primary 确保对比度 ≥ 4.5:1 */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-primary">
            {title}
          </h2>
          <button
            onClick={onClose}
            className="text-muted hover:text-primary transition-colors p-2 rounded-lg hover:bg-gray-100"
            aria-label="关闭"
          >
            <svg className="w-6 h-6 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" width="24" height="24">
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
        {footer && (
          <div className="flex items-center justify-end gap-3 p-6 border-t border-gray-200">
            {footer}
          </div>
        )}
      </div>
    </div>
  )
}

