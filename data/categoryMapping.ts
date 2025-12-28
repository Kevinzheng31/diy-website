// 分类名称映射

export interface CategoryInfo {
  routeParam: string      // 路由参数（小写）
  dataSourceName: string  // 数据源中的分类名称
  displayName: string     // 中文显示名称
  icon: string           // 图标
}

export const categoryMapping: CategoryInfo[] = [
  { routeParam: 'cpu', dataSourceName: 'CPU', displayName: 'CPU', icon: '💻' },
  { routeParam: 'gpu', dataSourceName: 'GPU', displayName: '显卡', icon: '🎮' },
  { routeParam: 'memory', dataSourceName: 'Memory', displayName: '内存', icon: '📦' },
  { routeParam: 'storage', dataSourceName: 'Storage', displayName: '硬盘/SSD', icon: '💾' },
  { routeParam: 'motherboard', dataSourceName: 'Motherboard', displayName: '主板', icon: '🔌' },
  { routeParam: 'power', dataSourceName: 'Power', displayName: '电源', icon: '⚡' },
  { routeParam: 'case', dataSourceName: 'Case', displayName: '机箱', icon: '📦' },
  { routeParam: 'cooler', dataSourceName: 'Cooler', displayName: '散热器', icon: '❄️' },
  { routeParam: 'monitor', dataSourceName: 'Monitor', displayName: '显示器', icon: '🖥️' },
  { routeParam: 'peripherals', dataSourceName: 'Peripherals', displayName: '外设', icon: '🖱️' }
]

// 根据路由参数获取分类信息
export function getCategoryByRoute(routeParam: string): CategoryInfo | undefined {
  return categoryMapping.find(cat => cat.routeParam === routeParam)
}

// 根据数据源名称获取分类信息
export function getCategoryByDataSourceName(name: string): CategoryInfo | undefined {
  return categoryMapping.find(cat => cat.dataSourceName === name)
}

// 获取所有分类信息
export function getAllCategories(): CategoryInfo[] {
  return categoryMapping
}

