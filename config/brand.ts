/**
 * 站点品牌标识统一配置
 * 全站 Logo / Favicon / OG 等仅在此处声明，禁止散落硬编码。
 *
 * Logo 资源规范：
 * - logo-header.png：半圆 PC 标（横向），用于 Header / Footer / icon / Favicon
 * - logo-full.png：圆形完整版，用于 PWA / Apple Touch / 营销 / 启动页（variant=full）
 *
 * Favicon 规范：
 * - favicon.ico、icon-16.png、icon-32.png → 由 logo-header.png 居中裁切生成（透明）
 * - 生成脚本：scripts/generate-favicons.mjs（可配置源为 logo-header.png）
 *
 * PWA / Apple Touch 规范：
 * - 使用 logo-full.png（圆形版本）生成 PWA 与 Apple Touch 图标
 * - 生成脚本：scripts/generate-pwa-icons.mjs（可配置源为 logo-full.png）
 */

export const BRAND_NAME = 'PC&Peripherals'

/** 半圆横向 Logo（Header / Footer / 导航 / Favicon 源） */
export const BRAND_LOGO_HEADER_SRC = '/brand/logo-header.png'

/** 圆形完整 Logo（PWA / 营销 / 启动页 / variant=full） */
export const BRAND_LOGO_FULL_SRC = '/brand/logo-full.png'

/** @deprecated 请按场景使用 BRAND_LOGO_HEADER_SRC 或 BRAND_LOGO_FULL_SRC；BrandLogo 组件内部已按 variant 映射 */
export const BRAND_LOGO_SRC = BRAND_LOGO_HEADER_SRC

/**
 * Open Graph 分享图（建议 1200x630）
 * 若项目未放置 /brand/og.png，layout 中可回退使用 BRAND_LOGO_FULL_SRC
 */
export const BRAND_OG_SRC = '/brand/og.png'

/** Favicon 专用目录（由 logo-header.png 居中裁切生成，透明） */
export const BRAND_FAVICON_DIR = '/brand/favicon'

/** Favicon（浏览器 Tab 图标，16+32 合入 ico） */
export const BRAND_FAVICON = `${BRAND_FAVICON_DIR}/favicon.ico`

/** Favicon 多尺寸 PNG（透明背景，源自 logo-header.png） */
export const BRAND_FAVICON_16 = `${BRAND_FAVICON_DIR}/icon-16.png`
export const BRAND_FAVICON_32 = `${BRAND_FAVICON_DIR}/icon-32.png`
export const BRAND_FAVICON_192 = `${BRAND_FAVICON_DIR}/icon-192.png`
export const BRAND_FAVICON_512 = `${BRAND_FAVICON_DIR}/icon-512.png`

/** PWA icon 192 / 512（Favicon 目录小图标；大图见 BRAND_PWA_*，源自 logo-full.png） */
export const BRAND_ICON_192 = BRAND_FAVICON_192
export const BRAND_ICON_512 = BRAND_FAVICON_512

/** PWA / 桌面 / 系统图标目录（由 logo-full.png 生成：透明 + maskable + Apple） */
export const BRAND_PWA_DIR = '/brand/pwa'

/** PWA 透明图标（any，源自 logo-full.png） */
export const BRAND_PWA_192 = `${BRAND_PWA_DIR}/icon-192.png`
export const BRAND_PWA_512 = `${BRAND_PWA_DIR}/icon-512.png`

/** PWA maskable 图标（安全区 80%，背景品牌色） */
export const BRAND_PWA_192_MASKABLE = `${BRAND_PWA_DIR}/icon-192-maskable.png`
export const BRAND_PWA_512_MASKABLE = `${BRAND_PWA_DIR}/icon-512-maskable.png`

/** Apple Touch Icon（180x180，源自 logo-full.png，不透明，iOS 加圆角） */
export const BRAND_APPLE_TOUCH_PWA = `${BRAND_PWA_DIR}/apple-touch-icon.png`

/** Apple Touch Icon（layout 使用） */
export const BRAND_APPLE_TOUCH_SRC = BRAND_APPLE_TOUCH_PWA

/** Twitter Card 图（建议 1200x630 或 1200x600） */
export const BRAND_TWITTER_IMAGE = '/brand/twitter.png'
