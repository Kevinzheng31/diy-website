'use client'

import Link from 'next/link'

export default function Footer() {
  const currentYear = new Date().getFullYear()

  return (
    <footer className="bg-gray-900 text-white">
      <div className="container mx-auto px-4 py-12">
        {/* 主要内容区域 */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-8">
          {/* 栏目一：网站相关 */}
          <div>
            <h3 className="text-lg font-semibold mb-4">网站相关</h3>
            <ul className="space-y-2">
              <li>
                <Link
                  href="/about"
                  className="text-gray-400 hover:text-white transition-colors"
                >
                  关于我们
                </Link>
              </li>
              <li>
                <Link
                  href="/help"
                  className="text-gray-400 hover:text-white transition-colors"
                >
                  使用说明
                </Link>
              </li>
              <li>
                <span className="text-gray-400">联系方式：service@diy-store.com</span>
              </li>
            </ul>
          </div>

          {/* 栏目二：购物帮助 */}
          <div>
            <h3 className="text-lg font-semibold mb-4">购物帮助</h3>
            <ul className="space-y-2">
              <li>
                <Link
                  href="/orders"
                  className="text-gray-400 hover:text-white transition-colors"
                >
                  订单查询
                </Link>
              </li>
              <li>
                <Link
                  href="/returns"
                  className="text-gray-400 hover:text-white transition-colors"
                >
                  退换货政策
                </Link>
              </li>
              <li>
                <Link
                  href="/shipping"
                  className="text-gray-400 hover:text-white transition-colors"
                >
                  配送说明
                </Link>
              </li>
            </ul>
          </div>

          {/* 栏目三：未来扩展 */}
          <div>
            <h3 className="text-lg font-semibold mb-4">更多服务</h3>
            <ul className="space-y-2">
              <li>
                <Link
                  href="/merchant"
                  className="text-gray-400 hover:text-white transition-colors"
                >
                  商家入驻
                </Link>
              </li>
              <li>
                <Link
                  href="/feedback"
                  className="text-gray-400 hover:text-white transition-colors"
                >
                  意见反馈
                </Link>
              </li>
              <li>
                <span className="text-gray-400">开发中…</span>
              </li>
            </ul>
          </div>
        </div>

        {/* 版权行 */}
        <div className="border-t border-gray-800 pt-8 text-center">
          <p className="text-gray-400 text-sm">
            © {currentYear} DIY Computer Store — All Rights Reserved.
          </p>
        </div>
      </div>
    </footer>
  )
}

