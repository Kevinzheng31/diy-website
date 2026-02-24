#!/usr/bin/env node
/**
 * 自动执行「数据库状态与产品可见性」修复迁移（无需手动改 SQL）。
 * 使用方式（二选一）：
 *   A) 有 DATABASE_URL 时：npm run db:fix-products
 *   B) 无 DATABASE_URL：在 Supabase Dashboard → SQL Editor 中执行 migrations/064_*.sql
 */

import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');
const migration063 = join(root, 'migrations', '063_peripherals_category_slug_singular.sql');
const migration064 = join(root, 'migrations', '064_products_unify_is_active_drop_status.sql');

function getSql() {
  const sql063 = readFileSync(migration063, 'utf8');
  const sql064 = readFileSync(migration064, 'utf8');
  return sql063 + '\n\n-- ========== 064 产品可见性 ==========\n\n' + sql064;
}

async function runWithPg() {
  const url = process.env.DATABASE_URL || process.env.SUPABASE_DB_URL;
  if (!url) {
    console.error('未设置 DATABASE_URL 或 SUPABASE_DB_URL，无法自动执行迁移。');
    console.error('请任选一种方式完成修复：');
    console.error('  1) 设置数据库连接后重试：');
    console.error('     export DATABASE_URL="postgresql://postgres:[PASSWORD]@db.[PROJECT_REF].supabase.co:5432/postgres"');
    console.error('     npm run db:fix-products');
    console.error('  2) 在 Supabase Dashboard → SQL Editor 中执行该文件：');
    console.error('     ' + migration063);
    console.error('     ' + migration064);
    process.exit(1);
  }

  let pg;
  try {
    pg = await import('pg');
  } catch {
    console.error('未安装 pg 包，无法自动执行迁移。');
    console.error('请任选一种方式：');
    console.error('  1) 安装并重试：npm install --save-dev pg && npm run db:fix-products');
    console.error('  2) 在 Supabase Dashboard → SQL Editor 中依次执行：');
    console.error('     ' + migration063);
    console.error('     ' + migration064);
    process.exit(1);
  }

  const client = new pg.default.Client({ connectionString: url });
  try {
    await client.connect();
    const sql = getSql();
    await client.query(sql);
    console.log('Migration 063+064 已成功执行：外设 slug 单数化 + products 统一 is_active，自检通过。');
  } catch (err) {
    console.error('执行迁移失败:', err.message);
    process.exit(1);
  } finally {
    await client.end();
  }
}

runWithPg();
