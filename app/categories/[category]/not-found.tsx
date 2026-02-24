import Link from 'next/link'
import BrandLogo from '@/components/BrandLogo'

export default function NotFound() {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="text-center">
        <Link href="/" className="inline-block mb-8">
          <BrandLogo variant="full" />
        </Link>
        <h1 className="text-6xl font-bold text-gray-900 mb-4">404</h1>
        <h2 className="text-2xl font-semibold text-gray-700 mb-4">分类不存在</h2>
        <p className="text-gray-600 mb-8">抱歉，您访问的分类页面不存在。</p>
        <Link
          href="/"
          className="inline-block px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-semibold"
        >
          返回首页
        </Link>
      </div>
    </div>
  )
}

