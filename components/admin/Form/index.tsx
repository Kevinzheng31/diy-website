/**
 * 通用后台表单组件
 * 统一使用 UI 设计规范：
 * - 输入框使用 form-input
 * - 标签使用 text-primary
 * - 提示文字使用 text-muted
 * - 确保对比度 ≥ 4.5:1
 */

'use client'

interface FormFieldProps {
  label: string
  required?: boolean
  error?: string
  helpText?: string
  children: React.ReactNode
}

export function FormField({ label, required, error, helpText, children }: FormFieldProps) {
  return (
    <div>
      <label className="block text-sm font-medium text-primary mb-1">
        {label}
        {required && <span className="text-red-500 ml-1">*</span>}
      </label>
      {children}
      {error && (
        <p className="mt-1 text-sm text-red-600">{error}</p>
      )}
      {helpText && !error && (
        <p className="mt-1 text-sm text-muted">{helpText}</p>
      )}
    </div>
  )
}

interface FormInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  error?: string
  helpText?: string
}

export function FormInput({ error, helpText, className = '', ...props }: FormInputProps) {
  return (
    <>
      <input
        className={`form-input w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${
          error ? 'border-red-300 focus:ring-red-500' : 'border-gray-300'
        } ${className}`}
        {...props}
      />
      {error && (
        <p className="mt-1 text-sm text-red-600">{error}</p>
      )}
      {helpText && !error && (
        <p className="mt-1 text-sm text-muted">{helpText}</p>
      )}
    </>
  )
}

interface FormTextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  error?: string
  helpText?: string
}

export function FormTextarea({ error, helpText, className = '', ...props }: FormTextareaProps) {
  return (
    <>
      <textarea
        className={`form-input w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${
          error ? 'border-red-300 focus:ring-red-500' : 'border-gray-300'
        } ${className}`}
        {...props}
      />
      {error && (
        <p className="mt-1 text-sm text-red-600">{error}</p>
      )}
      {helpText && !error && (
        <p className="mt-1 text-sm text-muted">{helpText}</p>
      )}
    </>
  )
}

interface FormSelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  error?: string
  helpText?: string
  options: Array<{ value: string; label: string }>
}

export function FormSelect({ error, helpText, options, className = '', ...props }: FormSelectProps) {
  return (
    <>
      <select
        className={`form-input w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${
          error ? 'border-red-300 focus:ring-red-500' : 'border-gray-300'
        } ${className}`}
        {...props}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {error && (
        <p className="mt-1 text-sm text-red-600">{error}</p>
      )}
      {helpText && !error && (
        <p className="mt-1 text-sm text-muted">{helpText}</p>
      )}
    </>
  )
}

