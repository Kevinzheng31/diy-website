'use client'

interface ProductSpecsProps {
  specs: { [key: string]: string }
}

export default function ProductSpecs({ specs }: ProductSpecsProps) {
  return (
    <div className="bg-white rounded-lg border border-gray-200 p-6">
      <h2 className="text-2xl font-bold text-gray-900 mb-6">产品规格</h2>
      <div className="space-y-3">
        {Object.entries(specs).map(([key, value]) => (
          <div key={key} className="flex border-b border-gray-100 pb-3 last:border-0">
            <div className="w-32 flex-shrink-0 text-gray-600 font-medium">{key}</div>
            <div className="flex-1 text-gray-900">{value}</div>
          </div>
        ))}
      </div>
    </div>
  )
}

