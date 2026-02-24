'use client'

import Image from 'next/image'
import { BRAND_NAME } from '@/config/brand'

export type BrandLogoVariant = 'icon' | 'header' | 'footer' | 'full'

/** 按 variant 使用不同资源：header/footer/icon 用半圆横向标，full 用圆形完整版 */
const LOGO_SRC: Record<BrandLogoVariant, string> = {
  header: '/brand/logo-header.png',
  footer: '/brand/logo-header.png',
  icon: '/brand/logo-header.png',
  full: '/brand/logo-full.png',
}

const PRESETS: Record<BrandLogoVariant, { width: number; height: number }> = {
  icon: { width: 40, height: 24 },
  /** Header：稳定电商高度，不撑高导航 */
  header: { width: 220, height: 44 },
  /** Footer：品牌露出 */
  footer: { width: 180, height: 36 },
  /** 完整展示（PWA/营销/启动页） */
  full: { width: 260, height: 140 },
}

export interface BrandLogoProps {
  variant?: BrandLogoVariant
  priority?: boolean
}

export default function BrandLogo({
  variant = 'header',
  priority = false,
}: BrandLogoProps) {
  const preset = PRESETS[variant]
  const src = LOGO_SRC[variant]

  return (
    <Image
      src={src}
      alt={`${BRAND_NAME} logo`}
      width={preset.width}
      height={preset.height}
      priority={priority}
      className="block object-contain select-none"
      draggable={false}
    />
  )
}
