// 测试脚本：检查首页三个 API 的真实返回数据
// 使用方法：node scripts/check-home-apis.js

const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';

async function checkAPI(endpoint, name) {
  console.log(`\n${'='.repeat(60)}`);
  console.log(`【${name}】`);
  console.log(`${'='.repeat(60)}`);
  console.log(`接口: ${endpoint}`);
  
  try {
    const response = await fetch(`${BASE_URL}${endpoint}`, {
      cache: 'no-store',
      headers: {
        'Accept': 'application/json',
      }
    });
    
    const result = await response.json();
    
    console.log(`HTTP 状态码: ${response.status}`);
    console.log(`响应结构:`, Object.keys(result));
    
    if (result.data) {
      const dataLength = Array.isArray(result.data) ? result.data.length : (result.data ? 1 : 0);
      console.log(`\n✅ data 字段类型: ${Array.isArray(result.data) ? '数组' : typeof result.data}`);
      console.log(`✅ data 长度/值: ${dataLength}`);
      
      if (Array.isArray(result.data)) {
        if (result.data.length === 0) {
          console.log(`\n⚠️  明确结论: data 是空数组 []`);
        } else {
          console.log(`\n✅ 返回了 ${result.data.length} 条数据`);
          console.log(`\n前3条数据预览:`);
          result.data.slice(0, 3).forEach((item, index) => {
            console.log(`  [${index + 1}]`, JSON.stringify(item, null, 2).substring(0, 200) + '...');
          });
        }
      } else {
        console.log(`\n⚠️  data 不是数组，实际值:`, result.data);
      }
    } else {
      console.log(`\n⚠️  响应中没有 data 字段`);
    }
    
    if (result.error) {
      console.log(`\n❌ 错误信息:`, result.error);
    }
    
    if (result.debug) {
      console.log(`\n🔍 调试信息:`, JSON.stringify(result.debug, null, 2));
    }
    
    return result;
  } catch (error) {
    console.error(`\n❌ 请求失败:`, error.message);
    return null;
  }
}

async function main() {
  console.log('\n');
  console.log('╔════════════════════════════════════════════════════════════╗');
  console.log('║  首页三个模块 API 数据验证脚本                            ║');
  console.log('╚════════════════════════════════════════════════════════════╝');
  
  const results = {
    dailyDeals: await checkAPI('/api/home/daily-deals', '今日特价'),
    hotProducts: await checkAPI('/api/home/hot-products', '热销产品'),
    newProducts: await checkAPI('/api/home/new-products', '新品上市'),
  };
  
  console.log(`\n\n${'='.repeat(60)}`);
  console.log('【汇总报告】');
  console.log(`${'='.repeat(60)}`);
  
  Object.entries(results).forEach(([key, result]) => {
    if (result && result.data) {
      const isEmpty = Array.isArray(result.data) && result.data.length === 0;
      console.log(`${key}: ${isEmpty ? '❌ 空数组 []' : `✅ 有数据 (${result.data.length}条)`}`);
    } else {
      console.log(`${key}: ❌ 无数据或请求失败`);
    }
  });
  
  console.log(`\n${'='.repeat(60)}\n`);
}

main().catch(console.error);

