'use client'

interface ProductDescriptionProps {
  description: string
  features: string[]
}

export default function ProductDescription({ description, features }: ProductDescriptionProps) {
  return (
    <div className="bg-white rounded-lg border border-gray-200 p-6">
      <h2 className="text-2xl font-bold text-gray-900 mb-4">产品描述</h2>
      <p className="text-gray-700 leading-relaxed mb-6">{description}</p>
      
      <h3 className="text-xl font-semibold text-gray-900 mb-4">产品特性</h3>
      <ul className="space-y-2">
        {features.map((feature, index) => (
          <li key={index} className="flex items-start">
            <svg className="w-5 h-5 text-blue-600 mr-2 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
            <span className="text-gray-700">{feature}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

