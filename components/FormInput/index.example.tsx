/**
 * 表单输入框组件 - UI 规范改造示例
 * 
 * 改造说明：
 * 1. 使用 form-input 工具类确保文字清晰可见
 * 2. placeholder 使用 text-muted 弱化显示
 * 3. 输入文字使用 text-primary 确保对比度 ≥ 4.5:1
 * 4. 聚焦状态使用明确的边框和阴影
 */

'use client'

import { forwardRef } from 'react'

interface FormInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
  helperText?: string
}

const FormInput = forwardRef<HTMLInputElement, FormInputProps>(
  ({ label, error, helperText, className = '', ...props }, ref) => {
    return (
      <div className="w-full">
        {/* 标签 - 使用 text-primary 确保清晰可见 */}
        {label && (
          <label className="block text-sm font-medium text-primary mb-2">
            {label}
            {props.required && <span className="text-red-500 ml-1">*</span>}
          </label>
        )}

        {/* 输入框 - 使用 form-input 工具类自动应用合适的样式 */}
        <input
          ref={ref}
          className={`form-input w-full px-4 py-2 rounded-lg border transition-colors ${
            error 
              ? 'border-red-500 focus:ring-red-500 focus:border-red-500' 
              : 'border-gray-300 focus:ring-blue-500 focus:border-blue-500'
          } ${className}`}
          {...props}
        />

        {/* 错误提示 - 使用 text-red-600 确保清晰可见 */}
        {error && (
          <p className="mt-1 text-sm text-red-600">
            {error}
          </p>
        )}

        {/* 帮助文字 - 使用 text-muted 弱化显示 */}
        {helperText && !error && (
          <p className="mt-1 text-sm text-muted">
            {helperText}
          </p>
        )}
      </div>
    )
  }
)

FormInput.displayName = 'FormInput'

export default FormInput

