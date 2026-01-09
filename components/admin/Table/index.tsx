/**
 * 通用后台表格组件
 * 统一使用 UI 设计规范：
 * - 表头使用 text-muted
 * - 表格内容使用 text-primary
 * - hover 行必须保持可读
 */

'use client'

interface AdminTableProps {
  headers: Array<{ key: string; label: string; className?: string }>
  data: Array<Record<string, React.ReactNode>>
  emptyMessage?: string
  onRowClick?: (row: Record<string, React.ReactNode>, index: number) => void
}

export default function AdminTable({
  headers,
  data,
  emptyMessage = '暂无数据',
  onRowClick
}: AdminTableProps) {
  return (
    <div className="surface-elevated rounded-lg shadow-md border border-gray-200 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full">
          {/* 表头 - 使用 surface-variant 背景和 text-muted 文字 */}
          <thead className="surface-variant border-b border-gray-200">
            <tr>
              {headers.map((header) => (
                <th
                  key={header.key}
                  className={`px-6 py-3 text-left text-xs font-medium text-muted uppercase tracking-wider ${header.className || ''}`}
                >
                  {header.label}
                </th>
              ))}
            </tr>
          </thead>
          
          {/* 表格内容 - 使用 text-primary 确保对比度 ≥ 4.5:1 */}
          <tbody className="surface-elevated divide-y divide-gray-200">
            {data.length === 0 ? (
              <tr>
                <td colSpan={headers.length} className="px-6 py-4 text-center text-muted">
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              data.map((row, index) => (
                <tr
                  key={index}
                  className={`hover:bg-gray-50 transition-colors ${onRowClick ? 'cursor-pointer' : ''}`}
                  onClick={() => onRowClick?.(row, index)}
                >
                  {headers.map((header) => (
                    <td
                      key={header.key}
                      className={`px-6 py-4 text-sm text-primary ${header.className || ''}`}
                    >
                      {row[header.key]}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}

