/**
 * 首页模块标题组件 - UI 规范改造示例
 * 
 * 改造说明：
 * 1. 使用 section-title 和 section-subtitle 工具类
 * 2. 确保标题对比度 ≥ 4.5:1
 * 3. 统一所有首页模块的标题样式
 */

'use client'

interface SectionTitleProps {
  title: string
  subtitle?: string
  action?: React.ReactNode
}

export default function SectionTitle({ title, subtitle, action }: SectionTitleProps) {
  return (
    <div className="flex items-center justify-between mb-6">
      <div>
        {/* 主标题 - 使用 section-title 工具类自动应用 text-primary */}
        <h2 className="section-title text-3xl font-bold mb-2">
          {title}
        </h2>
        
        {/* 副标题 - 使用 section-subtitle 工具类自动应用 text-secondary */}
        {subtitle && (
          <p className="section-subtitle">
            {subtitle}
          </p>
        )}
      </div>
      
      {/* 操作按钮（可选） */}
      {action && (
        <div className="text-blue-600 hover:text-blue-700 font-semibold">
          {action}
        </div>
      )}
    </div>
  )
}

