#!/usr/bin/env node
import { readFileSync } from 'fs'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'

const __dirname = dirname(fileURLToPath(import.meta.url))
const root = join(__dirname, '..')
const migrationPath = join(root, 'migrations', '071_fix_site_settings_minimal.sql')

async function runWithPg() {
  const url = process.env.DATABASE_URL || process.env.SUPABASE_DB_URL
  if (!url) {
    console.error('Missing DATABASE_URL or SUPABASE_DB_URL, cannot apply site_settings migration automatically.')
    console.error('Run in Supabase SQL Editor:')
    console.error(`  ${migrationPath}`)
    process.exit(1)
  }

  let pg
  try {
    pg = await import('pg')
  } catch {
    console.error('Missing dev dependency "pg". Install it or run SQL manually in Supabase SQL Editor:')
    console.error(`  ${migrationPath}`)
    process.exit(1)
  }

  const sql = readFileSync(migrationPath, 'utf8')
  const client = new pg.default.Client({ connectionString: url })

  try {
    await client.connect()
    await client.query(sql)
    console.log('site_settings migration applied successfully.')
  } catch (error) {
    console.error('Failed to apply site_settings migration:', error?.message || error)
    process.exit(1)
  } finally {
    await client.end()
  }
}

runWithPg()

