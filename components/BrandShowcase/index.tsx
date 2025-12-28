'use client'

import Link from 'next/link'

interface Brand {
  id: number
  name: string
  logo: string
  link: string
}

// 假数据 - 合作品牌
const brands: Brand[] = [
  {
    id: 1,
    name: 'Intel',
    logo: 'https://images.unsplash.com/photo-1591488320449-011701bb6704?w=200&h=100&fit=crop',
    link: '/brands/intel'
  },
  {
    id: 2,
    name: 'AMD',
    logo: 'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=200&h=100&fit=crop',
    link: '/brands/amd'
  },
  {
    id: 3,
    name: 'NVIDIA',
    logo: 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=200&h=100&fit=crop',
    link: '/brands/nvidia'
  },
  {
    id: 4,
    name: 'ASUS',
    logo: 'https://images.unsplash.com/photo-1587825140708-dfaf72ae4b04?w=200&h=100&fit=crop',
    link: '/brands/asus'
  },
  {
    id: 5,
    name: 'MSI',
    logo: 'https://images.unsplash.com/photo-1591488320449-011701bb6704?w=200&h=100&fit=crop',
    link: '/brands/msi'
  },
  {
    id: 6,
    name: 'Gigabyte',
    logo: 'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=200&h=100&fit=crop',
    link: '/brands/gigabyte'
  },
  {
    id: 7,
    name: 'Corsair',
    logo: 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=200&h=100&fit=crop',
    link: '/brands/corsair'
  },
  {
    id: 8,
    name: 'Kingston',
    logo: 'https://images.unsplash.com/photo-1587825140708-dfaf72ae4b04?w=200&h=100&fit=crop',
    link: '/brands/kingston'
  },
  {
    id: 9,
    name: 'Samsung',
    logo: 'https://images.unsplash.com/photo-1591488320449-011701bb6704?w=200&h=100&fit=crop',
    link: '/brands/samsung'
  },
  {
    id: 10,
    name: 'Western Digital',
    logo: 'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=200&h=100&fit=crop',
    link: '/brands/wd'
  }
]

export default function BrandShowcase() {
  return (
    <section className="py-12 bg-gray-50">
      <div className="container mx-auto px-4">
        {/* 标题 */}
        <div className="text-center mb-8">
          <h2 className="text-3xl font-bold text-gray-900 mb-2">品牌展示</h2>
          <p className="text-gray-600">全球知名硬件品牌硬件</p>
        </div>

        {/* 品牌网格 */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-4 md:gap-6">
          {brands.map((brand) => (
            <Link
              key={brand.id}
              href={brand.link}
              className="group flex flex-col items-center justify-center p-6 bg-white rounded-lg border border-gray-200 hover:border-blue-300 hover:shadow-lg transition-all duration-300 hover:scale-105"
            >
              {/* Logo 图片 */}
              <div className="relative w-24 h-16 mb-3 flex items-center justify-center">
                <div 
                  className="w-full h-full bg-contain bg-center bg-no-repeat opacity-70 group-hover:opacity-100 transition-opacity"
                  style={{ backgroundImage: `url(${brand.logo})` }}
                />
              </div>
              
              {/* 品牌名称 */}
              <span className="text-sm font-semibold text-gray-700 group-hover:text-blue-600 transition-colors text-center">
                {brand.name}
              </span>
            </Link>
          ))}
        </div>

        {/* 底部提示 */}
        <div className="mt-8 text-center">
          <p className="text-gray-600 text-sm">
            点击品牌 Logo 查看该品牌的所有产品
          </p>
        </div>
      </div>
    </section>
  )
}

