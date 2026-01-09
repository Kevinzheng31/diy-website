// Admin API 路由：图片上传
// POST /api/admin/upload
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { verifyAdminUser } from '@/lib/supabase/adminAuth'
import { randomUUID } from 'crypto'

export async function POST(request: NextRequest) {
  try {
    // 验证管理员权限
    const adminUser = await verifyAdminUser(request)
    if (!adminUser || !adminUser.isAdmin) {
      return NextResponse.json(
        { data: null, error: '无权限访问' },
        { status: 403 }
      )
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL
    const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

    if (!supabaseUrl || !supabaseServiceRoleKey) {
      return NextResponse.json(
        { data: null, error: '服务器配置错误' },
        { status: 500 }
      )
    }

    // 创建 Supabase 客户端（使用 Service Role Key 以绕过 RLS）
    const supabase = createClient(supabaseUrl, supabaseServiceRoleKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    })

    // 解析 FormData
    const formData = await request.formData()
    const file = formData.get('file') as File
    const bucket = formData.get('bucket') as string || 'banner-images' // 默认使用 banner-images，支持：banner-images, category-images, product-images

    if (!file) {
      return NextResponse.json(
        { data: null, error: '未提供文件' },
        { status: 400 }
      )
    }

    // 验证文件类型
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif']
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json(
        { data: null, error: '不支持的文件类型，仅支持 JPEG、PNG、WebP、GIF' },
        { status: 400 }
      )
    }

    // 验证文件大小（最大 5MB）
    const maxSize = 5 * 1024 * 1024 // 5MB
    if (file.size > maxSize) {
      return NextResponse.json(
        { data: null, error: '文件大小不能超过 5MB' },
        { status: 400 }
      )
    }

    // ==================================================
    // 检查并自动创建 bucket（如果不存在）
    // ==================================================
    // 支持的 bucket 配置
    // 注意：Storage RLS 策略需要通过 Supabase Dashboard 配置
    // 参考：migrations/032_setup_build_images_storage.sql
    // ==================================================
    const { data: buckets, error: listBucketsError } = await supabase.storage.listBuckets()
    
    if (listBucketsError) {
      console.error('获取 bucket 列表失败:', listBucketsError)
      return NextResponse.json(
        { data: null, error: '无法访问存储服务' },
        { status: 500 }
      )
    }

    const bucketExists = buckets?.some(b => b.name === bucket) || false

    if (!bucketExists) {
      console.log(`Bucket "${bucket}" 不存在，正在自动创建...`)
      
      // 自动创建 bucket
      // 支持的 bucket 配置
      const bucketConfig: Record<string, { public: boolean; fileSizeLimit: number; allowedMimeTypes: string[] }> = {
        'build-images': {
          public: true,
          fileSizeLimit: 5 * 1024 * 1024, // 5MB
          allowedMimeTypes: ['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
        },
        'banner-images': {
          public: true,
          fileSizeLimit: 5 * 1024 * 1024,
          allowedMimeTypes: ['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
        },
        'product-images': {
          public: true,
          fileSizeLimit: 5 * 1024 * 1024,
          allowedMimeTypes: ['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
        },
        'category-images': {
          public: true,
          fileSizeLimit: 5 * 1024 * 1024,
          allowedMimeTypes: ['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
        }
      }

      const config = bucketConfig[bucket] || {
        public: true,
        fileSizeLimit: 5 * 1024 * 1024,
        allowedMimeTypes: ['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
      }

      const { data: newBucket, error: createBucketError } = await supabase.storage.createBucket(bucket, {
        public: config.public,
        fileSizeLimit: config.fileSizeLimit,
        allowedMimeTypes: config.allowedMimeTypes,
      })

      if (createBucketError) {
        console.error('创建 bucket 失败:', createBucketError)
        return NextResponse.json(
          { 
            data: null, 
            error: `无法创建存储桶 "${bucket}": ${createBucketError.message}` 
          },
          { status: 500 }
        )
      }

      console.log(`Bucket "${bucket}" 创建成功`)
    }

    // 生成唯一文件名：build_<uuid>.<ext> 或根据 bucket 类型生成
    const fileExt = file.name.split('.').pop()?.toLowerCase() || 'jpg'
    const prefix = bucket === 'build-images' ? 'build' : 
                   bucket === 'banner-images' ? 'banner' : 
                   bucket === 'product-images' ? 'product' : 
                   bucket === 'category-images' ? 'category' : 'file'
    const fileName = `${prefix}_${randomUUID()}.${fileExt}`

    // 将文件转换为 ArrayBuffer
    const arrayBuffer = await file.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)

    // 上传到 Supabase Storage
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from(bucket)
      .upload(fileName, buffer, {
        contentType: file.type,
        upsert: false, // 不允许覆盖
      })

    if (uploadError) {
      // 详细的错误日志，便于排查问题
      console.error('上传文件失败:', {
        error: uploadError,
        message: uploadError.message,
        bucket: bucket,
        fileName: fileName,
        fileSize: file.size,
        fileType: file.type,
      })
      
      return NextResponse.json(
        { data: null, error: uploadError.message || '上传失败' },
        { status: 500 }
      )
    }

    // 统一使用 getPublicUrl 方法获取公开访问 URL
    const { data: urlData } = supabase.storage
      .from(bucket)
      .getPublicUrl(uploadData.path)

    // 统一使用 getPublicUrl 返回的 URL
    return NextResponse.json({
      data: {
        url: urlData.publicUrl, // 使用 getPublicUrl 生成的完整 URL
        path: uploadData.path,  // 文件路径（用于后续操作）
        fileName: fileName,      // 文件名（用于显示）
      },
      error: null
    })
  } catch (error: unknown) {
    console.error('上传图片失败:', error)
    const err = error as { message?: string }
    return NextResponse.json(
      { data: null, error: err.message || '服务器错误' },
      { status: 500 }
    )
  }
}

