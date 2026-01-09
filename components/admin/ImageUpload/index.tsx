'use client'

import { useState, useEffect, useRef } from 'react'
import { supabase } from '@/lib/supabaseClient'

interface ImageUploadProps {
  value?: string  // 当前图片 URL
  onChange: (url: string) => void  // 图片 URL 变化回调
  bucket?: string  // Storage bucket 名称，默认为 'product-images'
  error?: string  // 错误信息
  required?: boolean  // 是否必填
}

/**
 * 图片上传组件
 * 支持点击上传、拖拽上传或粘贴图片 URL
 */
export default function ImageUpload({
  value = '',
  onChange,
  bucket = 'product-images',
  error,
  required = false
}: ImageUploadProps) {
  const [uploading, setUploading] = useState(false)
  const [previewUrl, setPreviewUrl] = useState(value)
  const [isDragging, setIsDragging] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const dropZoneRef = useRef<HTMLDivElement>(null)

  // 当外部 value 变化时，更新预览
  useEffect(() => {
    setPreviewUrl(value)
  }, [value])

  // 上传图片到 Supabase Storage
  const handleFileUpload = async (file: File) => {
    try {
      setUploading(true)
      setUploadError(null)

      // 获取当前用户的 session
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        throw new Error('请先登录')
      }

      // 验证文件类型
      const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif']
      if (!allowedTypes.includes(file.type)) {
        throw new Error('不支持的文件类型，仅支持 JPEG、PNG、WebP、GIF')
      }

      // 验证文件大小（最大 5MB）
      const maxSize = 5 * 1024 * 1024 // 5MB
      if (file.size > maxSize) {
        throw new Error('文件大小不能超过 5MB')
      }

      // 构建 FormData
      const formData = new FormData()
      formData.append('file', file)
      formData.append('bucket', bucket)

      // 调用上传 API
      const response = await fetch('/api/admin/upload', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
        },
        body: formData,
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || '上传失败')
      }

      // 上传成功，更新预览和值
      const imageUrl = result.data.url
      setPreviewUrl(imageUrl)
      onChange(imageUrl)
    } catch (err: any) {
      console.error('上传图片失败:', err)
      const errorMessage = err.message || '上传失败'
      setUploadError(errorMessage)
      // 3秒后自动清除错误提示
      setTimeout(() => setUploadError(null), 3000)
    } finally {
      setUploading(false)
    }
  }

  // 处理文件选择
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      handleFileUpload(file)
    }
    // 重置 input，以便可以再次选择同一文件
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  // 处理拖拽事件
  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(true)
  }

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)

    const file = e.dataTransfer.files?.[0]
    if (file) {
      handleFileUpload(file)
    }
  }

  // 处理 URL 输入变化
  const handleUrlChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const url = e.target.value
    setPreviewUrl(url)
    onChange(url)
    setUploadError(null)
  }

  // 删除图片
  const handleRemove = () => {
    setPreviewUrl('')
    onChange('')
    setUploadError(null)
  }

  // 点击上传区域
  const handleClick = () => {
    if (!uploading && fileInputRef.current) {
      fileInputRef.current.click()
    }
  }

  return (
    <div className="space-y-3">
      {/* 图片预览 */}
      {previewUrl && (
        <div className="relative inline-block">
          <img
            src={previewUrl}
            alt="预览"
            className="w-40 h-40 object-cover rounded-lg border-2 border-gray-300"
            onError={(e) => {
              // 图片加载失败时隐藏
              const target = e.target as HTMLImageElement
              target.style.display = 'none'
            }}
          />
          <button
            type="button"
            onClick={handleRemove}
            className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-7 h-7 flex items-center justify-center text-lg hover:bg-red-600 transition-colors shadow-md"
            title="删除图片"
          >
            ×
          </button>
          {!uploading && (
            <div className="mt-2 text-sm text-secondary">
              <button
                type="button"
                onClick={handleClick}
                className="text-blue-600 hover:text-blue-700 underline"
              >
                重新上传
              </button>
            </div>
          )}
        </div>
      )}

      {/* 上传区域（拖拽区域） */}
      {!previewUrl && (
        <div
          ref={dropZoneRef}
          onDragEnter={handleDragEnter}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={handleClick}
          className={`
            border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors
            ${isDragging 
              ? 'border-blue-500 bg-blue-50' 
              : error || uploadError
                ? 'border-red-300 bg-red-50'
                : 'border-gray-300 bg-gray-50 hover:border-gray-400 hover:bg-gray-100'
            }
            ${uploading ? 'opacity-50 cursor-not-allowed' : ''}
          `}
        >
          {uploading ? (
            <div className="flex flex-col items-center gap-2">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
              <p className="text-secondary">上传中...</p>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2">
              <svg
                className="w-12 h-12 text-gray-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
                />
              </svg>
              <div>
                <p className="text-primary font-medium">
                  点击上传或拖拽图片到此处
                </p>
                <p className="text-sm text-muted mt-1">
                  支持 JPEG、PNG、WebP、GIF，最大 5MB
                </p>
              </div>
            </div>
          )}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
            disabled={uploading}
          />
        </div>
      )}

      {/* URL 输入（可选，用于直接粘贴 URL） */}
      <div>
        <input
          type="text"
          value={previewUrl}
          onChange={handleUrlChange}
          placeholder="或直接粘贴图片地址"
          className={`form-input w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${
            error || uploadError ? 'border-red-300' : 'border-gray-300'
          }`}
        />
      </div>

      {/* 错误提示 */}
      {(error || uploadError) && (
        <p className="text-sm text-red-600">{error || uploadError}</p>
      )}

      {/* 必填提示 */}
      {required && !previewUrl && !error && !uploadError && (
        <p className="text-sm text-muted">请上传商品图片</p>
      )}
    </div>
  )
}

