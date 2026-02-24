'use client'

import Link from 'next/link'
import { Separator } from '@/components/ui/separator'
import BrandLogo from '@/components/BrandLogo'
import { BRAND_NAME } from '@/config/brand'

export default function Footer() {
  const currentYear = new Date().getFullYear()

  return (
    <footer className="border-t bg-background">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        {/* 主要内容区域 */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* 品牌信息：Logo 填满可视区域，无留白，品牌签名级 */}
          <div className="md:col-span-1">
            <Link href="/" className="flex items-center gap-4 mb-4">
              <BrandLogo variant="footer" />
              <div className="flex flex-col justify-center">
                <span className="text-base font-semibold leading-tight">
                  {BRAND_NAME}
                </span>
                <span className="text-sm text-muted-foreground leading-tight">
                  专业的电脑硬件与周边选购与装机服务平台
                </span>
              </div>
            </Link>
          </div>

          {/* 栏目一：网站相关 */}
          <div>
            <h3 className="font-semibold mb-4">网站相关</h3>
            <ul className="space-y-3">
              <li>
                <Link
                  href="/about"
                  className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                >
                  关于我们
                </Link>
              </li>
              <li>
                <Link
                  href="/help"
                  className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                >
                  使用说明
                </Link>
              </li>
              <li>
                <span className="text-sm text-muted-foreground">service@diy-store.com</span>
              </li>
            </ul>
          </div>

          {/* 栏目二：购物帮助 */}
          <div>
            <h3 className="font-semibold mb-4">购物帮助</h3>
            <ul className="space-y-3">
              <li>
                <Link
                  href="/orders"
                  className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                >
                  订单查询
                </Link>
              </li>
              <li>
                <Link
                  href="/returns"
                  className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                >
                  退换货政策
                </Link>
              </li>
              <li>
                <Link
                  href="/shipping"
                  className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                >
                  配送说明
                </Link>
              </li>
            </ul>
          </div>

          {/* 栏目三：更多服务 */}
          <div>
            <h3 className="font-semibold mb-4">更多服务</h3>
            <ul className="space-y-3">
              <li>
                <Link
                  href="/merchant"
                  className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                >
                  商家入驻
                </Link>
              </li>
              <li>
                <Link
                  href="/feedback"
                  className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                >
                  意见反馈
                </Link>
              </li>
              <li>
                <span className="text-sm text-muted-foreground">更多功能开发中...</span>
              </li>
            </ul>
          </div>
        </div>

        <Separator className="my-8" />

        {/* 版权行 */}
        <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
          <p className="text-sm text-muted-foreground">
            © {currentYear} {BRAND_NAME} — All Rights Reserved.
          </p>
          <div className="flex items-center gap-4">
            <Link href="/privacy" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
              隐私政策
            </Link>
            <Link href="/terms" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
              服务条款
            </Link>
          </div>
        </div>
      </div>
    </footer>
  )
}
