'use client'

import { useState } from 'react'
import Image from 'next/image'
import { Card, CardContent } from '@/components/ui/card'
import { PLACEHOLDER_IMAGE } from '@/config/placeholder'

interface ProductImagesProps {
  images: string[]
  name: string
}

export default function ProductImages({ images, name }: ProductImagesProps) {
  const [selectedImage, setSelectedImage] = useState(0)
  const [isZoomed, setIsZoomed] = useState(false)
  const [imageError, setImageError] = useState<{ [key: number]: boolean }>({})

  // 确保至少有一张图片
  const displayImages = images.length > 0 ? images : [PLACEHOLDER_IMAGE]

  // 获取当前显示的图片 URL
  const getCurrentImageUrl = (index: number) => {
    if (imageError[index]) {
      return PLACEHOLDER_IMAGE
    }
    return displayImages[index] || PLACEHOLDER_IMAGE
  }

  return (
    <Card className="border-0 shadow-sm bg-white overflow-hidden">
      <CardContent className="p-4">
        <div className="space-y-3">
          {/* 主图容器 - 使用 aspect-square */}
          <div 
            className="relative aspect-square bg-muted/30 rounded-lg overflow-hidden cursor-zoom-in group"
            onMouseEnter={() => setIsZoomed(true)}
            onMouseLeave={() => setIsZoomed(false)}
          >
            <div
              className={`relative w-full h-full transition-transform duration-300 ease-out ${
                isZoomed ? 'scale-110' : 'scale-100'
              }`}
            >
              <Image
                src={getCurrentImageUrl(selectedImage)}
                alt={name}
                fill
                sizes="(max-width: 768px) 100vw, 60vw"
                className="object-contain"
                priority
                onError={() => setImageError(prev => ({ ...prev, [selectedImage]: true }))}
              />
            </div>
            
            {/* 图片序号指示器 */}
            {displayImages.length > 1 && (
              <div className="absolute bottom-3 right-3 bg-black/60 text-white text-xs px-2.5 py-1 rounded-full font-medium">
                {selectedImage + 1} / {displayImages.length}
              </div>
            )}
            
            {/* 左右切换箭头 */}
            {displayImages.length > 1 && (
              <>
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    setSelectedImage(prev => prev === 0 ? displayImages.length - 1 : prev - 1)
                  }}
                  className="absolute left-2 top-1/2 -translate-y-1/2 w-9 h-9 bg-white/90 hover:bg-white rounded-full shadow-md flex items-center justify-center transition-all opacity-70 hover:opacity-100"
                  aria-label="上一张图片"
                >
                  <svg className="w-5 h-5 text-foreground" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                  </svg>
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    setSelectedImage(prev => prev === displayImages.length - 1 ? 0 : prev + 1)
                  }}
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 bg-white/90 hover:bg-white rounded-full shadow-md flex items-center justify-center transition-all opacity-70 hover:opacity-100"
                  aria-label="下一张图片"
                >
                  <svg className="w-5 h-5 text-foreground" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              </>
            )}
          </div>

          {/* 缩略图列表 */}
          {displayImages.length > 1 && (
            <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-thin scrollbar-thumb-muted">
              {displayImages.map((image, index) => (
                <button
                  key={index}
                  onClick={() => setSelectedImage(index)}
                  className={`relative w-16 h-16 flex-shrink-0 rounded-lg overflow-hidden transition-all ${
                    selectedImage === index
                      ? 'ring-2 ring-primary ring-offset-2'
                      : 'border border-border hover:border-muted-foreground'
                  }`}
                  aria-label={`查看图片 ${index + 1}`}
                >
                  <Image
                    src={imageError[index] ? PLACEHOLDER_IMAGE : image}
                    alt={`${name} - 图片 ${index + 1}`}
                    fill
                    sizes="64px"
                    className="object-cover"
                    onError={() => setImageError(prev => ({ ...prev, [index]: true }))}
                  />
                </button>
              ))}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
