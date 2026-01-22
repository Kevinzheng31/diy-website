// Supabase Edge Function: process-scheduled-products
// 功能：处理到期的定时上架商品（super_deal_products）
// 调用：由 Supabase Function Schedule (Cron) 每 1 分钟触发一次
//
// 安全：
// - 校验 x-cron-secret header（防止公开访问）
// - 使用 SUPABASE_SERVICE_ROLE_KEY（绕过 RLS）
//
// 环境变量（需要在 Supabase Dashboard 中配置为 Edge Function Secrets）：
// - SUPABASE_URL: Supabase 项目 URL
// - SUPABASE_SERVICE_ROLE_KEY: Supabase 服务角色密钥
// - CRON_SECRET: 调度密钥

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.0'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-cron-secret, x-debug',
}

// 使用 Deno.serve() 而不是 std 库的 serve()，确保 Supabase Edge Functions 环境正确初始化
Deno.serve(async (req: Request): Promise<Response> => {
  // 处理 CORS 预检请求
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    // ==========================================
    // DIAGNOSTIC MODE: 仅用于定位问题
    // ==========================================
    // 如果 header 包含 x-debug: 1，返回诊断信息（不泄露 secret 内容）
    const debugHeader = req.headers.get('x-debug')
    if (debugHeader === '1') {
      // 读取环境变量（不返回内容，只返回存在性和长度）
      const CRON_SECRET = Deno.env.get('CRON_SECRET')
      const SUPABASE_URL = Deno.env.get('SUPABASE_URL')
      const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
      
      // 获取所有环境变量键名（用于验证 Secrets 是否注入）
      const envKeys = Object.keys(Deno.env.toObject())
      const envKeysSample = envKeys.slice(0, 20).sort() // 前20个，排序后返回
      
      // 返回诊断信息（绝对不包含 secret 原文，只包含存在性和长度）
      return new Response(
        JSON.stringify({
          runtime: 'edge',
          has_CRON_SECRET: !!CRON_SECRET,
          cron_secret_length: CRON_SECRET ? CRON_SECRET.length : null,
          has_SUPABASE_URL: !!SUPABASE_URL,
          supabase_url_length: SUPABASE_URL ? SUPABASE_URL.length : null,
          has_SERVICE_ROLE: !!SUPABASE_SERVICE_ROLE_KEY,
          service_role_length: SUPABASE_SERVICE_ROLE_KEY ? SUPABASE_SERVICE_ROLE_KEY.length : null,
          env_keys_sample: envKeysSample,
          total_env_keys_count: envKeys.length,
        }),
        {
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      )
    }
    // ==========================================
    // 诊断模式结束，以下为正常业务逻辑
    // ==========================================

    // 关键修复：必须在 Deno.serve() 的 handler 内部、每次 request 执行时读取环境变量
    // 使用 Deno.env.get() 读取 Secrets，确保在正确的运行时上下文中访问
    const CRON_SECRET = Deno.env.get('CRON_SECRET')
    
    // 验证 CRON_SECRET 是否存在（必须在读取 Header 之前）
    if (!CRON_SECRET) {
      console.error('[process-scheduled-products] CRON_SECRET not configured')
      return new Response(
        JSON.stringify({
          ok: false,
          error: 'CRON_SECRET not configured',
        }),
        {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      )
    }

    // 读取并验证 Header x-cron-secret（必须在 CRON_SECRET 读取之后）
    const providedSecret = req.headers.get('x-cron-secret')
    if (providedSecret !== CRON_SECRET) {
      console.error('[process-scheduled-products] Invalid CRON_SECRET provided')
      return new Response(
        JSON.stringify({
          ok: false,
          error: 'Invalid CRON_SECRET',
        }),
        {
          status: 401,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      )
    }

    // 继续读取其他环境变量（在 handler 内部）
    const SUPABASE_URL = Deno.env.get('SUPABASE_URL')
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')

    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      console.error('[process-scheduled-products] Missing Supabase environment variables')
      return new Response(
        JSON.stringify({
          ok: false,
          error: 'Missing Supabase environment variables',
        }),
        {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      )
    }

    // 创建 Supabase 客户端（使用 service_role key）
    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    })

    // 生成 job_run_id
    const jobRunId = crypto.randomUUID()
    const startTime = Date.now()

    console.log(`[process-scheduled-products] Starting job run: ${jobRunId}`)

    // 调用数据库函数
    const { data, error } = await supabase.rpc('process_scheduled_super_deals', {
      job_run_id: jobRunId,
    })

    const endTime = Date.now()
    const duration = endTime - startTime

    if (error) {
      console.error(`[process-scheduled-products] Database function error:`, error)

      // 记录错误到审计表（可选）
      try {
        const errorMessage = error.message || String(error)
        const errorCode = error.code || null

        await supabase.from('scheduled_status_transitions').insert({
          table_name: 'super_deal_products',
          row_id: '00000000-0000-0000-0000-000000000000',
          from_status: 'ERROR',
          to_status: 'ERROR',
          executed_at: new Date().toISOString(),
          executed_by: 'edge_function',
          job_run_id: jobRunId,
          notes: {
            error: errorMessage,
            error_code: errorCode,
            duration_ms: duration,
          },
        })
      } catch (auditError) {
        console.error(`[process-scheduled-products] Failed to write error audit:`, auditError)
      }

      const errorMessage = error.message || String(error)
      return new Response(
        JSON.stringify({
          ok: false,
          error: errorMessage,
          job_run_id: jobRunId,
          duration_ms: duration,
        }),
        {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      )
    }

    // 解析结果
    const updatedCount = data?.[0]?.updated_count || 0
    const processedRows = data?.[0]?.processed_rows || []

    console.log(
      `[process-scheduled-products] Job run ${jobRunId} completed: ` +
        `updated ${updatedCount} products in ${duration}ms`
    )

    // 返回成功响应
    return new Response(
      JSON.stringify({
        ok: true,
        job_run_id: jobRunId,
        updated_count: updatedCount,
        processed_rows: processedRows,
        duration_ms: duration,
        executed_at: new Date().toISOString(),
      }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    )
  } catch (error) {
    console.error('[process-scheduled-products] Unexpected error:', error)
    const errorMessage = error instanceof Error ? error.message : String(error)
    return new Response(
      JSON.stringify({
        ok: false,
        error: errorMessage,
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    )
  }
})
