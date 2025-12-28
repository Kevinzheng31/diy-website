// 统一产品数据源

export interface Product {
  // 基础信息
  id: number
  name: string
  brand: string
  category: string
  
  // 图片
  image: string  // 列表页主图
  images: string[]  // 详情页多图
  
  // 价格
  originalPrice: number
  currentPrice: number
  
  // 评价
  rating: number
  reviews: number
  
  // 状态
  stock: number
  badge?: '特价' | '热销' | '新品'
  
  // 详情信息
  description: string
  features: string[]
  specs: { [key: string]: string }
  
  // 关联
  relatedProducts: number[]  // 相关产品ID
}

// 所有产品数据
const products: Product[] = [
  {
    id: 1,
    name: 'Intel Core i7-13700K 处理器',
    brand: 'Intel',
    category: 'CPU',
    image: 'https://images.unsplash.com/photo-1591488320449-011701bb6704?w=400&h=400&fit=crop',
    images: [
      'https://images.unsplash.com/photo-1591488320449-011701bb6704?w=800&h=800&fit=crop',
      'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=800&h=800&fit=crop',
      'https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=800&h=800&fit=crop'
    ],
    originalPrice: 399,
    currentPrice: 299,
    rating: 4.8,
    reviews: 256,
    stock: 50,
    badge: '特价',
    description: 'Intel Core i7-13700K 是一款高性能处理器，采用先进的混合架构设计，拥有16核心24线程，最高睿频可达5.4GHz。支持DDR5内存和PCIe 5.0，为游戏和专业应用提供强劲性能。',
    features: [
      '16核心24线程，性能强劲',
      '最高5.4GHz睿频频率',
      '支持DDR5-5600内存',
      '集成UHD 770显卡',
      '支持PCIe 5.0接口',
      '125W TDP功耗设计'
    ],
    specs: {
      '核心数': '16核',
      '线程数': '24线程',
      '基础频率': '3.4GHz',
      '最大睿频': '5.4GHz',
      'TDP': '125W',
      '插槽类型': 'LGA 1700',
      '支持内存': 'DDR5-5600, DDR4-3200',
      '集成显卡': 'UHD 770',
      '制程工艺': 'Intel 7'
    },
    relatedProducts: [2, 3, 4]
  },
  {
    id: 2,
    name: 'NVIDIA RTX 4070 显卡',
    brand: 'NVIDIA',
    category: 'GPU',
    image: 'https://images.unsplash.com/photo-1591488320449-011701bb6704?w=400&h=400&fit=crop',
    images: [
      'https://images.unsplash.com/photo-1591488320449-011701bb6704?w=800&h=800&fit=crop',
      'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=800&h=800&fit=crop'
    ],
    originalPrice: 111,
    currentPrice: 100,
    rating: 4.9,
    reviews: 189,
    stock: 30,
    badge: '特价',
    description: 'NVIDIA RTX 4070 基于Ada Lovelace架构，拥有5888个CUDA核心，12GB GDDR6X显存。支持DLSS 3技术和光线追踪，为游戏玩家提供流畅的4K游戏体验。',
    features: [
      '5888个CUDA核心',
      '12GB GDDR6X显存',
      '支持DLSS 3技术',
      '光线追踪加速',
      '4K游戏流畅运行',
      '低功耗高效能'
    ],
    specs: {
      'GPU架构': 'Ada Lovelace',
      'CUDA核心': '5888个',
      '显存容量': '12GB GDDR6X',
      '显存位宽': '192-bit',
      '基础频率': '1920MHz',
      '加速频率': '2475MHz',
      'TDP': '200W',
      '接口类型': 'PCIe 4.0 x16'
    },
    relatedProducts: [1, 3, 5]
  },
  {
    id: 3,
    name: '金士顿 32GB DDR5 内存条',
    brand: 'Kingston',
    category: 'Memory',
    image: 'https://images.unsplash.com/photo-1591488320449-011701bb6704?w=400&h=400&fit=crop',
    images: [
      'https://images.unsplash.com/photo-1591488320449-011701bb6704?w=800&h=800&fit=crop',
      'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=800&h=800&fit=crop'
    ],
    originalPrice: 1299,
    currentPrice: 999,
    rating: 4.7,
    reviews: 342,
    stock: 80,
    badge: '特价',
    description: '金士顿 32GB DDR5 内存条采用高品质颗粒，支持XMP 3.0超频，频率可达5600MHz。低延迟设计，为高性能系统提供稳定可靠的内存支持。',
    features: [
      '32GB大容量',
      'DDR5-5600高频',
      '支持XMP 3.0',
      '低延迟设计',
      '终身质保',
      '兼容主流主板'
    ],
    specs: {
      '容量': '32GB (16GB x2)',
      '频率': 'DDR5-5600',
      '时序': 'CL36',
      '电压': '1.25V',
      '支持XMP': 'XMP 3.0',
      '散热片': '铝合金散热片',
      '质保': '终身质保'
    },
    relatedProducts: [1, 2, 4]
  },
  {
    id: 4,
    name: '三星 1TB NVMe SSD',
    brand: 'Samsung',
    category: 'Storage',
    image: 'https://images.unsplash.com/photo-1591488320449-011701bb6704?w=400&h=400&fit=crop',
    images: [
      'https://images.unsplash.com/photo-1591488320449-011701bb6704?w=800&h=800&fit=crop',
      'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=800&h=800&fit=crop'
    ],
    originalPrice: 899,
    currentPrice: 699,
    rating: 4.6,
    reviews: 521,
    stock: 100,
    badge: '特价',
    description: '三星 1TB NVMe SSD 采用PCIe 4.0接口，读取速度高达7000MB/s，写入速度高达5000MB/s。适合作为系统盘和游戏盘，大幅提升系统响应速度。',
    features: [
      '1TB大容量',
      'PCIe 4.0接口',
      '读取7000MB/s',
      '写入5000MB/s',
      '5年质保',
      '低功耗设计'
    ],
    specs: {
      '容量': '1TB',
      '接口': 'PCIe 4.0 x4 NVMe',
      '读取速度': '7000MB/s',
      '写入速度': '5000MB/s',
      '随机读取': '1000K IOPS',
      '随机写入': '1000K IOPS',
      '质保': '5年质保',
      'TBW': '600TBW'
    },
    relatedProducts: [1, 3, 11]
  },
  {
    id: 5,
    name: 'AMD Ryzen 7 7800X3D 处理器',
    brand: 'AMD',
    category: 'CPU',
    image: 'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=400&h=400&fit=crop',
    images: [
      'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=800&h=800&fit=crop',
      'https://images.unsplash.com/photo-1591488320449-011701bb6704?w=800&h=800&fit=crop'
    ],
    originalPrice: 399,
    currentPrice: 299,
    rating: 4.9,
    reviews: 445,
    stock: 40,
    badge: '热销',
    description: 'AMD Ryzen 7 7800X3D 采用3D V-Cache技术，拥有8核心16线程，游戏性能强劲。专为游戏玩家设计，在游戏场景下性能表现优异。',
    features: [
      '8核心16线程',
      '3D V-Cache技术',
      '最高5.0GHz频率',
      '游戏性能强劲',
      '支持DDR5内存',
      '低功耗设计'
    ],
    specs: {
      '核心数': '8核',
      '线程数': '16线程',
      '基础频率': '4.2GHz',
      '最大频率': '5.0GHz',
      'TDP': '120W',
      '插槽类型': 'AM5',
      '支持内存': 'DDR5-5200',
      '制程工艺': 'TSMC 5nm'
    },
    relatedProducts: [2, 6, 7]
  },
  {
    id: 6,
    name: '华硕 ROG STRIX B650E 主板',
    brand: 'ASUS',
    category: 'Motherboard',
    image: 'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=400&h=400&fit=crop',
    images: [
      'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=800&h=800&fit=crop',
      'https://images.unsplash.com/photo-1591488320449-011701bb6704?w=800&h=800&fit=crop'
    ],
    originalPrice: 2499,
    currentPrice: 2499,
    rating: 4.8,
    reviews: 312,
    stock: 25,
    badge: '热销',
    description: '华硕 ROG STRIX B650E 主板支持AMD AM5平台，采用16+2相供电设计，支持PCIe 5.0和DDR5内存。丰富的接口和扩展性，适合高性能游戏平台。',
    features: [
      '支持AM5平台',
      '16+2相供电',
      '支持PCIe 5.0',
      '支持DDR5内存',
      'WiFi 6E无线',
      '2.5G网卡'
    ],
    specs: {
      '芯片组': 'AMD B650E',
      'CPU插槽': 'AM5',
      '内存插槽': '4x DDR5',
      'PCIe插槽': 'PCIe 5.0 x16',
      'M.2接口': '3x M.2',
      'SATA接口': '4x SATA 6Gb/s',
      '网卡': '2.5G以太网',
      '无线': 'WiFi 6E'
    },
    relatedProducts: [5, 7, 8]
  },
  {
    id: 7,
    name: 'NVIDIA RTX 4080 显卡',
    brand: 'NVIDIA',
    category: 'GPU',
    image: 'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=400&h=400&fit=crop',
    images: [
      'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=800&h=800&fit=crop',
      'https://images.unsplash.com/photo-1591488320449-011701bb6704?w=800&h=800&fit=crop'
    ],
    originalPrice: 100,
    currentPrice: 99,
    rating: 5.0,
    reviews: 198,
    stock: 15,
    badge: '热销',
    description: 'NVIDIA RTX 4080 拥有9728个CUDA核心，16GB GDDR6X显存。支持DLSS 3技术和光线追踪，为4K游戏和专业创作提供极致性能。',
    features: [
      '9728个CUDA核心',
      '16GB GDDR6X显存',
      '支持DLSS 3技术',
      '光线追踪加速',
      '4K游戏极致体验',
      '专业创作加速'
    ],
    specs: {
      'GPU架构': 'Ada Lovelace',
      'CUDA核心': '9728个',
      '显存容量': '16GB GDDR6X',
      '显存位宽': '256-bit',
      '基础频率': '2210MHz',
      '加速频率': '2505MHz',
      'TDP': '320W',
      '接口类型': 'PCIe 4.0 x16'
    },
    relatedProducts: [2, 5, 10]
  },
  {
    id: 8,
    name: '海盗船 850W 80Plus Gold 电源',
    brand: 'Corsair',
    category: 'Power',
    image: 'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=400&h=400&fit=crop',
    images: [
      'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=800&h=800&fit=crop',
      'https://images.unsplash.com/photo-1591488320449-011701bb6704?w=800&h=800&fit=crop'
    ],
    originalPrice: 199,
    currentPrice: 189,
    rating: 4.7,
    reviews: 267,
    stock: 60,
    badge: '热销',
    description: '海盗船 850W 80Plus Gold 电源采用全模组设计，80Plus Gold认证，转换效率高达90%。静音风扇设计，为高性能系统提供稳定可靠的电力支持。',
    features: [
      '850W额定功率',
      '80Plus Gold认证',
      '全模组设计',
      '静音风扇',
      '10年质保',
      '过载保护'
    ],
    specs: {
      '额定功率': '850W',
      '认证': '80Plus Gold',
      '模组化': '全模组',
      '12V输出': '70.8A',
      '风扇尺寸': '140mm',
      '质保': '10年质保',
      '尺寸': '150mm x 86mm x 160mm'
    },
    relatedProducts: [5, 6, 7]
  },
  {
    id: 9,
    name: 'Intel Core i9-14900K 处理器',
    brand: 'Intel',
    category: 'CPU',
    image: 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=400&h=400&fit=crop',
    images: [
      'https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=800&h=800&fit=crop',
      'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=800&h=800&fit=crop'
    ],
    originalPrice: 100,
    currentPrice: 49,
    rating: 4.9,
    reviews: 89,
    stock: 20,
    badge: '新品',
    description: 'Intel Core i9-14900K 是Intel最新旗舰处理器，拥有24核心32线程，最高睿频可达6.0GHz。极致性能表现，适合专业创作和高性能游戏。',
    features: [
      '24核心32线程',
      '最高6.0GHz睿频',
      '支持DDR5-5600',
      '集成UHD 770显卡',
      '支持PCIe 5.0',
      '极致性能表现'
    ],
    specs: {
      '核心数': '24核',
      '线程数': '32线程',
      '基础频率': '3.2GHz',
      '最大睿频': '6.0GHz',
      'TDP': '125W',
      '插槽类型': 'LGA 1700',
      '支持内存': 'DDR5-5600, DDR4-3200',
      '集成显卡': 'UHD 770',
      '制程工艺': 'Intel 7'
    },
    relatedProducts: [1, 7, 10]
  },
  {
    id: 10,
    name: 'NVIDIA RTX 4090 显卡',
    brand: 'NVIDIA',
    category: 'GPU',
    image: 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=400&h=400&fit=crop',
    images: [
      'https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=800&h=800&fit=crop',
      'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=800&h=800&fit=crop'
    ],
    originalPrice: 12,
    currentPrice: 11,
    rating: 5.0,
    reviews: 156,
    stock: 10,
    badge: '新品',
    description: 'NVIDIA RTX 4090 是目前最强大的消费级显卡，拥有16384个CUDA核心，24GB GDDR6X显存。支持DLSS 3技术和光线追踪，为8K游戏和专业创作提供极致性能。',
    features: [
      '16384个CUDA核心',
      '24GB GDDR6X显存',
      '支持DLSS 3技术',
      '光线追踪加速',
      '8K游戏极致体验',
      '专业创作加速'
    ],
    specs: {
      'GPU架构': 'Ada Lovelace',
      'CUDA核心': '16384个',
      '显存容量': '24GB GDDR6X',
      '显存位宽': '384-bit',
      '基础频率': '2230MHz',
      '加速频率': '2520MHz',
      'TDP': '450W',
      '接口类型': 'PCIe 4.0 x16'
    },
    relatedProducts: [7, 9, 11]
  },
  {
    id: 11,
    name: '芝奇 64GB DDR5-6000 内存条',
    brand: 'G.Skill',
    category: 'Memory',
    image: 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=400&h=400&fit=crop',
    images: [
      'https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=800&h=800&fit=crop',
      'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=800&h=800&fit=crop'
    ],
    originalPrice: 29,
    currentPrice: 24,
    rating: 4.8,
    reviews: 234,
    stock: 35,
    badge: '新品',
    description: '芝奇 64GB DDR5-6000 内存条采用高品质颗粒，支持XMP 3.0超频，频率可达6000MHz。RGB灯效设计，为高性能系统提供稳定可靠的内存支持。',
    features: [
      '64GB大容量',
      'DDR5-6000高频',
      '支持XMP 3.0',
      'RGB灯效',
      '终身质保',
      '低延迟设计'
    ],
    specs: {
      '容量': '64GB (32GB x2)',
      '频率': 'DDR5-6000',
      '时序': 'CL30',
      '电压': '1.35V',
      '支持XMP': 'XMP 3.0',
      '散热片': 'RGB铝合金散热片',
      '质保': '终身质保'
    },
    relatedProducts: [3, 9, 10]
  },
  {
    id: 12,
    name: '西部数据 2TB NVMe SSD',
    brand: 'Western Digital',
    category: 'Storage',
    image: 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=400&h=400&fit=crop',
    images: [
      'https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=800&h=800&fit=crop',
      'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=800&h=800&fit=crop'
    ],
    originalPrice: 19,
    currentPrice: 12,
    rating: 4.7,
    reviews: 178,
    stock: 45,
    badge: '新品',
    description: '西部数据 2TB NVMe SSD 采用PCIe 4.0接口，读取速度高达7300MB/s，写入速度高达6400MB/s。大容量设计，适合作为系统盘和游戏盘。',
    features: [
      '2TB大容量',
      'PCIe 4.0接口',
      '读取7300MB/s',
      '写入6400MB/s',
      '5年质保',
      '低功耗设计'
    ],
    specs: {
      '容量': '2TB',
      '接口': 'PCIe 4.0 x4 NVMe',
      '读取速度': '7300MB/s',
      '写入速度': '6400MB/s',
      '随机读取': '1000K IOPS',
      '随机写入': '1000K IOPS',
      '质保': '5年质保',
      'TBW': '1200TBW'
    },
    relatedProducts: [4, 9, 10]
  },
  // ========== 最新一代硬件产品 ==========
  // NVIDIA RTX 5090
  {
    id: 13,
    name: 'NVIDIA RTX 5090 24GB GDDR7 显卡',
    brand: 'NVIDIA',
    category: 'GPU',
    image: 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=400&h=400&fit=crop',
    images: [
      'https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=800&h=800&fit=crop',
      'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=800&h=800&fit=crop',
      'https://images.unsplash.com/photo-1591488320449-011701bb6704?w=800&h=800&fit=crop'
    ],
    originalPrice: 29,
    currentPrice: 23,
    rating: 5.0,
    reviews: 45,
    stock: 15,
    badge: '新品',
    description: 'NVIDIA RTX 5090 是新一代旗舰显卡，采用Blackwell架构，拥有21760个CUDA核心，24GB GDDR7显存。支持DLSS 4技术和光线追踪，为8K游戏和专业创作提供极致性能。',
    features: [
      '21760个CUDA核心',
      '24GB GDDR7显存',
      '支持DLSS 4技术',
      '光线追踪加速',
      '8K游戏极致体验',
      'AI加速性能提升'
    ],
    specs: {
      'GPU架构': 'Blackwell',
      'CUDA核心': '21760个',
      '显存容量': '24GB GDDR7',
      '显存位宽': '512-bit',
      '基础频率': '2400MHz',
      '加速频率': '2700MHz',
      'TDP': '575W',
      '接口类型': 'PCIe 5.0 x16'
    },
    relatedProducts: [10, 14, 15]
  },
  // AMD Ryzen 9000 系列
  {
    id: 14,
    name: 'AMD Ryzen 9 9950X 处理器',
    brand: 'AMD',
    category: 'CPU',
    image: 'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=400&h=400&fit=crop',
    images: [
      'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=800&h=800&fit=crop',
      'https://images.unsplash.com/photo-1591488320449-011701bb6704?w=800&h=800&fit=crop',
      'https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=800&h=800&fit=crop'
    ],
    originalPrice: 69,
    currentPrice: 69,
    rating: 4.9,
    reviews: 128,
    stock: 25,
    badge: '新品',
    description: 'AMD Ryzen 9 9950X 是AMD最新旗舰处理器，采用Zen 5架构，拥有16核心32线程。最高加速频率可达5.7GHz，为高性能游戏和专业创作提供强劲性能。',
    features: [
      '16核心32线程',
      'Zen 5架构',
      '最高5.7GHz频率',
      '支持DDR5-6000',
      '低功耗高效能',
      '游戏性能强劲'
    ],
    specs: {
      '核心数': '16核',
      '线程数': '32线程',
      '基础频率': '4.3GHz',
      '最大频率': '5.7GHz',
      'TDP': '170W',
      '插槽类型': 'AM5',
      '支持内存': 'DDR5-6000',
      '制程工艺': 'TSMC 4nm',
      'core': '16',
      'thread': '32',
      'baseClock': '4.3GHz',
      'boostClock': '5.7GHz'
    },
    relatedProducts: [13, 15, 16]
  },
  {
    id: 15,
    name: 'AMD Ryzen 9 9900X 处理器',
    brand: 'AMD',
    category: 'CPU',
    image: 'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=400&h=400&fit=crop',
    images: [
      'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=800&h=800&fit=crop',
      'https://images.unsplash.com/photo-1591488320449-011701bb6704?w=800&h=800&fit=crop'
    ],
    originalPrice: 59,
    currentPrice: 59,
    rating: 4.8,
    reviews: 95,
    stock: 30,
    badge: '新品',
    description: 'AMD Ryzen 9 9900X 采用Zen 5架构，拥有12核心24线程。最高加速频率可达5.6GHz，性能与功耗平衡，适合高性能游戏和专业应用。',
    features: [
      '12核心24线程',
      'Zen 5架构',
      '最高5.6GHz频率',
      '支持DDR5-6000',
      '低功耗设计',
      '游戏性能优异'
    ],
    specs: {
      '核心数': '12核',
      '线程数': '24线程',
      '基础频率': '4.4GHz',
      '最大频率': '5.6GHz',
      'TDP': '120W',
      '插槽类型': 'AM5',
      '支持内存': 'DDR5-6000',
      '制程工艺': 'TSMC 4nm',
      'core': '12',
      'thread': '24',
      'baseClock': '4.4GHz',
      'boostClock': '5.6GHz'
    },
    relatedProducts: [14, 16, 17]
  },
  {
    id: 16,
    name: 'AMD Ryzen 7 9700X 处理器',
    brand: 'AMD',
    category: 'CPU',
    image: 'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=400&h=400&fit=crop',
    images: [
      'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=800&h=800&fit=crop',
      'https://images.unsplash.com/photo-1591488320449-011701bb6704?w=800&h=800&fit=crop'
    ],
    originalPrice: 39,
    currentPrice: 39,
    rating: 4.7,
    reviews: 156,
    stock: 40,
    badge: '新品',
    description: 'AMD Ryzen 7 9700X 采用Zen 5架构，拥有8核心16线程。最高加速频率可达5.5GHz，为游戏玩家提供出色的性能表现。',
    features: [
      '8核心16线程',
      'Zen 5架构',
      '最高5.5GHz频率',
      '支持DDR5-6000',
      '低功耗设计',
      '游戏性能强劲'
    ],
    specs: {
      '核心数': '8核',
      '线程数': '16线程',
      '基础频率': '4.5GHz',
      '最大频率': '5.5GHz',
      'TDP': '65W',
      '插槽类型': 'AM5',
      '支持内存': 'DDR5-6000',
      '制程工艺': 'TSMC 4nm',
      'core': '8',
      'thread': '16',
      'baseClock': '4.5GHz',
      'boostClock': '5.5GHz'
    },
    relatedProducts: [15, 17, 5]
  },
  {
    id: 17,
    name: 'AMD Ryzen 5 9600X 处理器',
    brand: 'AMD',
    category: 'CPU',
    image: 'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=400&h=400&fit=crop',
    images: [
      'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=800&h=800&fit=crop',
      'https://images.unsplash.com/photo-1591488320449-011701bb6704?w=800&h=800&fit=crop'
    ],
    originalPrice: 29,
    currentPrice: 29,
    rating: 4.6,
    reviews: 203,
    stock: 50,
    badge: '新品',
    description: 'AMD Ryzen 5 9600X 采用Zen 5架构，拥有6核心12线程。最高加速频率可达5.4GHz，性价比突出，适合主流游戏和日常应用。',
    features: [
      '6核心12线程',
      'Zen 5架构',
      '最高5.4GHz频率',
      '支持DDR5-6000',
      '低功耗设计',
      '性价比突出'
    ],
    specs: {
      '核心数': '6核',
      '线程数': '12线程',
      '基础频率': '4.6GHz',
      '最大频率': '5.4GHz',
      'TDP': '65W',
      '插槽类型': 'AM5',
      '支持内存': 'DDR5-6000',
      '制程工艺': 'TSMC 4nm',
      'core': '6',
      'thread': '12',
      'baseClock': '4.6GHz',
      'boostClock': '5.4GHz'
    },
    relatedProducts: [16, 5, 1]
  },
  // Intel Core Ultra 9 系列
  {
    id: 18,
    name: 'Intel Core Ultra 9 285K 处理器',
    brand: 'Intel',
    category: 'CPU',
    image: 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=400&h=400&fit=crop',
    images: [
      'https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=800&h=800&fit=crop',
      'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=800&h=800&fit=crop',
      'https://images.unsplash.com/photo-1591488320449-011701bb6704?w=800&h=800&fit=crop'
    ],
    originalPrice: 69,
    currentPrice: 69,
    rating: 4.9,
    reviews: 87,
    stock: 20,
    badge: '新品',
    description: 'Intel Core Ultra 9 285K 是Intel最新旗舰处理器，采用Arrow Lake架构，拥有24核心32线程。集成NPU AI加速单元，最高睿频可达6.0GHz，为AI应用和专业创作提供极致性能。',
    features: [
      '24核心32线程',
      'Arrow Lake架构',
      '最高6.0GHz睿频',
      '集成NPU AI加速',
      '支持DDR5-6400',
      'AI性能提升显著'
    ],
    specs: {
      '核心数': '24核',
      '线程数': '32线程',
      '基础频率': '3.5GHz',
      '最大睿频': '6.0GHz',
      'TDP': '125W',
      '插槽类型': 'LGA 1851',
      '支持内存': 'DDR5-6400',
      '集成显卡': 'Arc Graphics',
      '制程工艺': 'Intel 20A',
      'aiBoost': 'true'
    },
    relatedProducts: [13, 19, 20]
  },
  {
    id: 19,
    name: 'Intel Core Ultra 9 275K 处理器',
    brand: 'Intel',
    category: 'CPU',
    image: 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=400&h=400&fit=crop',
    images: [
      'https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=800&h=800&fit=crop',
      'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=800&h=800&fit=crop'
    ],
    originalPrice: 59,
    currentPrice: 59,
    rating: 4.8,
    reviews: 112,
    stock: 28,
    badge: '新品',
    description: 'Intel Core Ultra 9 275K 采用Arrow Lake架构，拥有20核心28线程。集成NPU AI加速单元，最高睿频可达5.8GHz，为AI应用和高性能游戏提供强劲性能。',
    features: [
      '20核心28线程',
      'Arrow Lake架构',
      '最高5.8GHz睿频',
      '集成NPU AI加速',
      '支持DDR5-6400',
      'AI性能提升显著'
    ],
    specs: {
      '核心数': '20核',
      '线程数': '28线程',
      '基础频率': '3.6GHz',
      '最大睿频': '5.8GHz',
      'TDP': '125W',
      '插槽类型': 'LGA 1851',
      '支持内存': 'DDR5-6400',
      '集成显卡': 'Arc Graphics',
      '制程工艺': 'Intel 20A',
      'aiBoost': 'true'
    },
    relatedProducts: [18, 20, 9]
  },
  {
    id: 20,
    name: 'Intel Core Ultra 7 265K 处理器',
    brand: 'Intel',
    category: 'CPU',
    image: 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=400&h=400&fit=crop',
    images: [
      'https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=800&h=800&fit=crop',
      'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=800&h=800&fit=crop'
    ],
    originalPrice: 449,
    currentPrice: 49,
    rating: 4.7,
    reviews: 134,
    stock: 35,
    badge: '新品',
    description: 'Intel Core Ultra 7 265K 采用Arrow Lake架构，拥有16核心24线程。集成NPU AI加速单元，最高睿频可达5.8GHz，为AI应用和主流游戏提供出色性能。',
    features: [
      '16核心24线程',
      'Arrow Lake架构',
      '最高5.6GHz睿频',
      '集成NPU AI加速',
      '支持DDR5-6400',
      'AI性能提升显著'
    ],
    specs: {
      '核心数': '16核',
      '线程数': '24线程',
      '基础频率': '3.7GHz',
      '最大睿频': '5.6GHz',
      'TDP': '125W',
      '插槽类型': 'LGA 1851',
      '支持内存': 'DDR5-6400',
      '集成显卡': 'Arc Graphics',
      '制程工艺': 'Intel 20A',
      'aiBoost': 'true'
    },
    relatedProducts: [19, 18, 1]
  }
]

// 辅助函数：获取所有产品
export function getAllProducts(): Product[] {
  return products
}

// 辅助函数：根据ID获取产品
export function getProductById(id: number): Product | undefined {
  return products.find(product => product.id === id)
}

// 辅助函数：根据分类获取产品
export function getProductsByCategory(category: string): Product[] {
  return products.filter(product => product.category === category)
}

// 辅助函数：根据标签获取产品
export function getProductsByBadge(badge: '特价' | '热销' | '新品'): Product[] {
  return products.filter(product => product.badge === badge)
}

// 辅助函数：获取相关产品
export function getRelatedProducts(ids: number[]): Product[] {
  return ids
    .map(id => getProductById(id))
    .filter((product): product is Product => product !== undefined)
}

// 辅助函数：根据ID字符串获取产品（用于路由参数）
export function getProductByIdString(id: string): Product | undefined {
  const productId = parseInt(id, 10)
  if (isNaN(productId)) return undefined
  return getProductById(productId)
}

