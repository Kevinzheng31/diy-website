#!/usr/bin/env node
/**
 * 测试脚本：test_scheduled_products.mjs
 * 功能：测试定时上架机制是否正常工作
 * 
 * 使用方式：
 * 1. 设置环境变量：
 *    export SUPABASE_URL="https://your-project.supabase.co"
 *    export SUPABASE_SERVICE_ROLE_KEY="your-service-role-key"
 *    export CRON_SECRET="your-cron-secret"
 * 
 * 2. 运行脚本：
 *    node tools/test_scheduled_products.mjs
 */

import { createClient } from '@supabase/supabase-js'

// 从环境变量读取配置
const supabaseUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY
const cronSecret = process.env.CRON_SECRET

if (!supabaseUrl || !supabaseServiceRoleKey || !cronSecret) {
  console.error('❌ 缺少必要的环境变量：')
  console.error('  - SUPABASE_URL 或 NEXT_PUBLIC_SUPABASE_URL')
  console.error('  - SUPABASE_SERVICE_ROLE_KEY')
  console.error('  - CRON_SECRET')
  process.exit(1)
}

// 创建 Supabase 客户端（使用 service_role key）
const supabase = createClient(supabaseUrl, supabaseServiceRoleKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
  },
})

async function main() {
  console.log('🧪 开始测试定时上架机制...\n')

  try {
    // 步骤1：创建测试商品
    console.log('📝 步骤1：创建测试商品...')
    const testProduct = {
      title: `测试定时上架商品-${Date.now()}`,
      deal_type: 'new_deal',
      original_price: 100.00,
      deal_price: 80.00,
      stock: 10,
      status: 'SCHEDULED',
      scheduled_at: new Date(Date.now() - 5 * 60 * 1000).toISOString(), // 5 分钟前
      order_index: 0,
    }

    const { data: insertedProduct, error: insertError } = await supabase
      .from('super_deal_products')
      .insert(testProduct)
      .select()
      .single()

    if (insertError) {
      throw new Error(`插入测试商品失败: ${insertError.message}`)
    }

    const productId = insertedProduct.id
    console.log(`✅ 测试商品已创建: ${productId}`)
    console.log(`   状态: ${insertedProduct.status}`)
    console.log(`   定时上架时间: ${insertedProduct.scheduled_at}\n`)

    // 步骤2：调用 Edge Function
    console.log('🚀 步骤2：调用 Edge Function...')
    const edgeFunctionUrl = `${supabaseUrl}/functions/v1/process-scheduled-products`
    
    const response = await fetch(edgeFunctionUrl, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${supabaseServiceRoleKey}`,
        'x-cron-secret': cronSecret,
        'Content-Type': 'application/json',
      },
    })

    const result = await response.json()

    if (!response.ok) {
      throw new Error(`Edge Function 调用失败: ${result.error || 'Unknown error'}`)
    }

    console.log('✅ Edge Function 调用成功')
    console.log(`   Job Run ID: ${result.job_run_id}`)
    console.log(`   更新商品数: ${result.updated_count}`)
    console.log(`   执行耗时: ${result.duration_ms}ms\n`)

    // 步骤3：验证商品状态
    console.log('🔍 步骤3：验证商品状态...')
    const { data: updatedProduct, error: selectError } = await supabase
      .from('super_deal_products')
      .select('id, title, status, scheduled_at, updated_at')
      .eq('id', productId)
      .single()

    if (selectError) {
      throw new Error(`查询商品失败: ${selectError.message}`)
    }

    console.log(`   当前状态: ${updatedProduct.status}`)
    console.log(`   scheduled_at: ${updatedProduct.scheduled_at}`)
    console.log(`   更新时间: ${updatedProduct.updated_at}\n`)

    // 验证结果
    if (updatedProduct.status !== 'ON_SALE') {
      throw new Error(
        `❌ 状态验证失败：期望 ON_SALE，实际 ${updatedProduct.status}`
      )
    }

    if (updatedProduct.scheduled_at !== null) {
      throw new Error(
        `❌ scheduled_at 验证失败：期望 NULL，实际 ${updatedProduct.scheduled_at}`
      )
    }

    console.log('✅ 商品状态验证通过\n')

    // 步骤4：验证审计记录
    console.log('📋 步骤4：验证审计记录...')
    const { data: auditRecords, error: auditError } = await supabase
      .from('scheduled_status_transitions')
      .select('*')
      .eq('job_run_id', result.job_run_id)
      .eq('row_id', productId)

    if (auditError) {
      throw new Error(`查询审计记录失败: ${auditError.message}`)
    }

    if (!auditRecords || auditRecords.length === 0) {
      throw new Error('❌ 未找到审计记录')
    }

    const auditRecord = auditRecords[0]
    console.log(`✅ 找到审计记录: ${auditRecord.id}`)
    console.log(`   from_status: ${auditRecord.from_status}`)
    console.log(`   to_status: ${auditRecord.to_status}`)
    console.log(`   scheduled_at: ${auditRecord.scheduled_at}`)
    console.log(`   executed_at: ${auditRecord.executed_at}\n`)

    // 验证审计记录
    if (auditRecord.from_status !== 'SCHEDULED') {
      throw new Error(
        `❌ 审计记录验证失败：from_status 期望 SCHEDULED，实际 ${auditRecord.from_status}`
      )
    }

    if (auditRecord.to_status !== 'ON_SALE') {
      throw new Error(
        `❌ 审计记录验证失败：to_status 期望 ON_SALE，实际 ${auditRecord.to_status}`
      )
    }

    console.log('✅ 审计记录验证通过\n')

    // 步骤5：清理测试数据（可选）
    console.log('🧹 步骤5：清理测试数据...')
    const { error: deleteError } = await supabase
      .from('super_deal_products')
      .delete()
      .eq('id', productId)

    if (deleteError) {
      console.warn(`⚠️  清理测试数据失败: ${deleteError.message}`)
      console.warn(`   请手动删除商品 ID: ${productId}`)
    } else {
      console.log('✅ 测试数据已清理\n')
    }

    // 总结
    console.log('🎉 所有测试通过！')
    console.log('\n测试总结：')
    console.log(`  ✅ 测试商品创建成功`)
    console.log(`  ✅ Edge Function 调用成功`)
    console.log(`  ✅ 商品状态更新正确（SCHEDULED → ON_SALE）`)
    console.log(`  ✅ scheduled_at 已清空`)
    console.log(`  ✅ 审计记录已创建`)
    console.log(`\nJob Run ID: ${result.job_run_id}`)
    console.log(`Product ID: ${productId}`)

  } catch (error) {
    console.error('\n❌ 测试失败:', error.message)
    console.error(error.stack)
    process.exit(1)
  }
}

main()
