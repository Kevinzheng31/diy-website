/**
 * 生成 PWA / 桌面 / 系统图标
 * 优先源：public/brand/logo-full.png（圆形完整版）→ 用于 PWA、Apple Touch。
 * 回退：public/brand/favicon/favicon-source.svg
 * 输出目录：public/brand/pwa/
 * - 透明：48, 96, 128, 256, 192, 512
 * - maskable：192, 512（安全区 80%，背景 #22D3EE）
 * - apple-touch-icon：180x180（不透明，背景 #22D3EE）
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'fs'
import { dirname, join } from 'path'
import { fileURLToPath } from 'url'
import sharp from 'sharp'

const __dirname = dirname(fileURLToPath(import.meta.url))
const root = join(__dirname, '..')
const srcPng = join(root, 'public', 'brand', 'logo-full.png')
const srcSvg = join(root, 'public', 'brand', 'favicon', 'favicon-source.svg')
const outDir = join(root, 'public', 'brand', 'pwa')

const BRAND_BG = { r: 0x22, g: 0xd3, b: 0xee, alpha: 1 }

const TRANSPARENT_SIZES = [48, 96, 128, 256, 192, 512]
const MASKABLE_SIZES = [192, 512]
const APPLE_SIZE = 180
const SAFE_ZONE = 0.8

async function getSourceBuffer() {
  if (existsSync(srcPng)) {
    return readFileSync(srcPng)
  }
  return readFileSync(srcSvg)
}

async function transparentPng(input, size) {
  return sharp(input).resize(size, size).png().toBuffer()
}

async function maskablePng(input, size) {
  const iconSize = Math.round(size * SAFE_ZONE)
  const left = Math.floor((size - iconSize) / 2)
  const iconBuf = await sharp(input).resize(iconSize, iconSize).png().toBuffer()
  const bg = await sharp({
    create: { width: size, height: size, channels: 4, background: BRAND_BG },
  })
    .png()
    .toBuffer()
  return sharp(bg)
    .composite([{ input: iconBuf, left, top: left }])
    .png()
    .toBuffer()
}

async function main() {
  mkdirSync(outDir, { recursive: true })
  const source = await getSourceBuffer()

  for (const size of TRANSPARENT_SIZES) {
    const buf = await transparentPng(source, size)
    writeFileSync(join(outDir, `icon-${size}.png`), buf)
    console.log(`Written icon-${size}.png (${size}x${size}, transparent)`)
  }

  for (const size of MASKABLE_SIZES) {
    const buf = await maskablePng(source, size)
    writeFileSync(join(outDir, `icon-${size}-maskable.png`), buf)
    console.log(`Written icon-${size}-maskable.png (${size}x${size}, maskable)`)
  }

  const appleBuf = await maskablePng(source, APPLE_SIZE)
  writeFileSync(join(outDir, 'apple-touch-icon.png'), appleBuf)
  console.log(`Written apple-touch-icon.png (${APPLE_SIZE}x${APPLE_SIZE})`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
