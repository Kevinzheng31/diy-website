/**
 * 生成 Favicon 多尺寸 PNG 与 favicon.ico
 * 优先源：public/brand/logo-header.png（半圆横向标）→ 居中裁切为正方形后生成，透明。
 * 回退：public/brand/favicon/favicon-source.svg
 * 输出：icon-16.png, icon-32.png, icon-192.png, icon-512.png, favicon.ico
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'fs'
import { dirname, join } from 'path'
import { fileURLToPath } from 'url'
import sharp from 'sharp'
import toIco from 'to-ico'

const __dirname = dirname(fileURLToPath(import.meta.url))
const root = join(__dirname, '..')
const srcPng = join(root, 'public', 'brand', 'logo-header.png')
const srcSvg = join(root, 'public', 'brand', 'favicon', 'favicon-source.svg')
const outDir = join(root, 'public', 'brand', 'favicon')

const SIZES = [16, 32, 192, 512]

async function getSquareSource() {
  if (existsSync(srcPng)) {
    const meta = await sharp(srcPng).metadata()
    const side = Math.min(meta.width ?? 1, meta.height ?? 1)
    return sharp(srcPng)
      .extract({ left: Math.floor(((meta.width ?? 1) - side) / 2), top: Math.floor(((meta.height ?? 1) - side) / 2), width: side, height: side })
      .png()
      .toBuffer()
  }
  return readFileSync(srcSvg)
}

async function main() {
  mkdirSync(outDir, { recursive: true })
  const square = await getSquareSource()
  for (const size of SIZES) {
    const buf = await sharp(square).resize(size, size).png().toBuffer()
    writeFileSync(join(outDir, `icon-${size}.png`), buf)
    console.log(`Written icon-${size}.png (${size}x${size})`)
  }

  const png16 = await sharp(square).resize(16, 16).png().toBuffer()
  const png32 = await sharp(square).resize(32, 32).png().toBuffer()
  const ico = await toIco([png16, png32])
  writeFileSync(join(outDir, 'favicon.ico'), ico)
  console.log('Written favicon.ico (16x16 + 32x32)')
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
