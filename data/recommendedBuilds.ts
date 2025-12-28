// 整机配置推荐数据

export interface Component {
  cpu: string
  gpu: string
  memory: string
  storage: string
  motherboard: string
  power: string
  case: string
}

export interface PCBuild {
  id: string
  name: string
  priceRange: string
  totalPrice: number
  scenario: string
  description: string
  components: Component
  image: string
}

// 假数据 - 四个价位配置
export const recommendedBuilds: PCBuild[] = [
  {
    id: 'entry',
    name: '入门级配置',
    priceRange: '$300-$500',
    totalPrice: 4299,
    scenario: '办公、学习、轻度娱乐、网页浏览',
    description: '适合日常办公和学习使用，能够流畅运行办公软件和浏览网页，轻度游戏也能胜任。',
    image: 'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=600&h=400&fit=crop',
    components: {
      cpu: 'Intel Core i3-13400F',
      gpu: '集成显卡 / RTX 4050',
      memory: '16GB DDR5',
      storage: '512GB M.2 NVMe SSD',
      motherboard: 'B760 主板',
      power: '650W 80Plus 电源',
      case: '标准机箱'
    }
  },
  {
    id: 'mainstream',
    name: '主流级配置',
    priceRange: '$500-$800',
    totalPrice: 6999,
    scenario: '游戏、设计、视频剪辑、多任务处理',
    description: '性能均衡，能够流畅运行主流游戏和设计软件，满足大多数用户的需求。',
    image: 'https://images.unsplash.com/photo-1591488320449-011701bb6704?w=600&h=400&fit=crop',
    components: {
      cpu: 'AMD Ryzen 5 7600X',
      gpu: 'RTX 4060 / RX 7600',
      memory: '16GB DDR5',
      storage: '512GB M.2 NVMe SSD',
      motherboard: 'B760 主板',
      power: '650W 80Plus 电源',
      case: '标准机箱'
    }
  },
  {
    id: 'high-end',
    name: '高端级配置',
    priceRange: '$800-$1,200',
    totalPrice: 10999,
    scenario: '高性能游戏、专业设计、3D渲染、4K视频处理',
    description: '高性能配置，能够流畅运行大型游戏和专业软件，满足专业用户的需求。',
    image: 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=600&h=400&fit=crop',
    components: {
      cpu: 'Intel Core i7-13700K',
      gpu: 'RTX 4070 / RX 7800 XT',
      memory: '32GB DDR5',
      storage: '1TB NVMe SSD + 2TB HDD',
      motherboard: 'Z790 主板',
      power: '750W 80Plus Gold 电源',
      case: '全塔机箱'
    }
  },
  {
    id: 'extreme',
    name: '发烧级配置',
    priceRange: '$1,200+',
    totalPrice: 18999,
    scenario: '4K游戏、专业工作站、极致性能、未来升级',
    description: '顶级配置，极致性能体验，能够满足所有游戏和专业应用的需求。',
    image: 'https://images.unsplash.com/photo-1587825140708-dfaf72ae4b04?w=600&h=400&fit=crop',
    components: {
      cpu: 'Intel Core i9-14900K',
      gpu: 'RTX 4090 / RX 7900 XTX',
      memory: '64GB DDR5',
      storage: '2TB NVMe SSD + 4TB HDD',
      motherboard: 'Z790 旗舰主板',
      power: '1000W 80Plus Platinum 电源',
      case: '全塔RGB机箱'
    }
  }
]

// 根据 ID 获取配置
export function getBuildById(id: string): PCBuild | undefined {
  return recommendedBuilds.find((build) => build.id === id)
}

// 获取所有配置
export function getAllBuilds(): PCBuild[] {
  return recommendedBuilds
}

