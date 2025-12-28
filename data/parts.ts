// 配件数据模型和假数据

export type PartType = 'cpu' | 'gpu' | 'motherboard' | 'memory' | 'storage' | 'psu' | 'case'

// 配件规格接口（用于兼容性检查）
// 注意：不同配件类型共享某些字段名，但含义可能不同
export interface PartSpecs {
  // ========== CPU 规格 ==========
  socket?: string // CPU 插槽类型，如 'LGA1700', 'AM5'
  tdp?: number // 热设计功耗（瓦）
  generation?: string // 代次，如 '13th Gen', 'Ryzen 7000'
  supportsECC?: boolean // 是否支持 ECC 内存
  
  // ========== GPU 规格 ==========
  powerDraw?: number // 显卡功耗（瓦），优先使用此字段
  gpuWattage?: number // 显卡功耗（瓦），向后兼容（与 powerDraw 同义）
  lengthMM?: number // 显卡长度（毫米），优先使用此字段
  gpuLength?: number // 显卡长度（毫米），向后兼容（与 lengthMM 同义）
  powerConnectors?: string[] // 电源接口，如 ['8-pin', '8-pin']
  
  // ========== 主板规格 ==========
  mbSocket?: string // 主板 CPU 插槽类型（与 CPU 的 socket 对应）
  chipset?: string // 芯片组，如 'B760', 'Z790', 'B650', 'X670E'
  mbFormFactor?: string // 主板尺寸，如 'ATX', 'mATX', 'ITX'
  mbMemoryType?: string // 主板支持的内存类型，如 'DDR5', 'DDR4'
  pcieSlots?: number // PCIe 插槽数量
  m2Slots?: number // M.2 插槽数量
  memorySlots?: number // 内存插槽数量
  
  // ========== 内存规格 ==========
  memMemoryType?: string // 内存类型，如 'DDR5', 'DDR4'（优先使用）
  memoryType?: string // 内存类型，向后兼容
  speed?: number // 频率（MHz）
  capacityPerStick?: number // 单条容量（GB）
  capacity?: number // 容量（GB），保留向后兼容
  type?: string // 内存类型，保留向后兼容（与 memoryType 同义）
  
  // ========== 存储规格（SSD） ==========
  interface?: string // 接口类型，如 'NVMe', 'SATA'
  protocol?: string // 协议，如 'PCIe 4.0', 'PCIe 3.0', 'PCIe 5.0', 'SATA 3.0'
  capacityGB?: number // 容量（GB）
  
  // ========== 电源规格 ==========
  psuWattage?: number // 电源功率（瓦），优先使用此字段
  wattage?: number // 电源功率（瓦），向后兼容（与 psuWattage 同义）
  certification?: string // 认证等级，如 '80Plus Gold', '80Plus Platinum'
  efficiency?: string // 效率等级，保留向后兼容
  gpuConnectors?: string[] // GPU 电源接口，如 ['8-pin', '8-pin']
  
  // ========== 机箱规格 ==========
  caseFormFactor?: string[] // 机箱支持的主板尺寸，如 ['ATX', 'mATX', 'ITX']
  maxGPULength?: number // 最大显卡长度（毫米），优先使用此字段
  maxGpuLength?: number // 最大显卡长度（毫米），向后兼容（与 maxGPULength 同义）
  maxCoolerHeight?: number // 最大散热器高度（毫米）
  supportsRadiator?: boolean // 是否支持水冷散热器
  
  // ========== 向后兼容字段（保留旧字段名） ==========
  formFactor?: string | string[] // 通用 formFactor（可能是主板尺寸或机箱支持尺寸列表）
  length?: number // 通用长度字段（向后兼容）
}

// 配件数据接口
export interface Part {
  id: string
  type: PartType
  name: string
  brand: string
  price: number
  specs: PartSpecs
  image?: string
}

// 假数据 - CPU
export const cpuParts: Part[] = [
  {
    id: 'cpu-1',
    type: 'cpu',
    name: 'Intel Core i5-13400F',
    brand: 'Intel',
    price: 1299,
    specs: {
      socket: 'LGA1700',
      tdp: 65,
      generation: '13th Gen',
      supportsECC: false
    }
  },
  {
    id: 'cpu-2',
    type: 'cpu',
    name: 'Intel Core i7-13700K',
    brand: 'Intel',
    price: 2599,
    specs: {
      socket: 'LGA1700',
      tdp: 125,
      generation: '13th Gen',
      supportsECC: false
    }
  },
  {
    id: 'cpu-3',
    type: 'cpu',
    name: 'AMD Ryzen 5 7600X',
    brand: 'AMD',
    price: 1599,
    specs: {
      socket: 'AM5',
      tdp: 105,
      generation: 'Ryzen 7000',
      supportsECC: false
    }
  },
  {
    id: 'cpu-4',
    type: 'cpu',
    name: 'AMD Ryzen 7 7800X3D',
    brand: 'AMD',
    price: 3299,
    specs: {
      socket: 'AM5',
      tdp: 120,
      generation: 'Ryzen 7000',
      supportsECC: false
    }
  }
]

// 假数据 - 显卡
export const gpuParts: Part[] = [
  {
    id: 'gpu-1',
    type: 'gpu',
    name: 'NVIDIA RTX 4060',
    brand: 'NVIDIA',
    price: 2299,
    specs: {
      powerDraw: 115,
      wattage: 115, // 向后兼容
      lengthMM: 240,
      length: 240, // 向后兼容
      powerConnectors: ['8-pin']
    }
  },
  {
    id: 'gpu-2',
    type: 'gpu',
    name: 'NVIDIA RTX 4070',
    brand: 'NVIDIA',
    price: 4299,
    specs: {
      powerDraw: 200,
      wattage: 200,
      lengthMM: 300,
      length: 300,
      powerConnectors: ['8-pin']
    }
  },
  {
    id: 'gpu-3',
    type: 'gpu',
    name: 'AMD RX 7600',
    brand: 'AMD',
    price: 2199,
    specs: {
      powerDraw: 165,
      wattage: 165,
      lengthMM: 250,
      length: 250,
      powerConnectors: ['8-pin']
    }
  },
  {
    id: 'gpu-4',
    type: 'gpu',
    name: 'NVIDIA RTX 4090',
    brand: 'NVIDIA',
    price: 12999,
    specs: {
      powerDraw: 450,
      wattage: 450,
      lengthMM: 340,
      length: 340,
      powerConnectors: ['16-pin']
    }
  }
]

// 假数据 - 主板
export const motherboardParts: Part[] = [
  {
    id: 'mb-1',
    type: 'motherboard',
    name: 'ASUS B760M-PLUS',
    brand: 'ASUS',
    price: 999,
    specs: {
      mbSocket: 'LGA1700',
      socket: 'LGA1700', // 向后兼容
      chipset: 'B760',
      mbFormFactor: 'mATX',
      formFactor: 'mATX', // 向后兼容
      mbMemoryType: 'DDR5',
      memoryType: 'DDR5', // 向后兼容
      memorySlots: 4,
      pcieSlots: 2,
      m2Slots: 2
    }
  },
  {
    id: 'mb-2',
    type: 'motherboard',
    name: 'MSI Z790-A PRO',
    brand: 'MSI',
    price: 1899,
    specs: {
      mbSocket: 'LGA1700',
      socket: 'LGA1700',
      chipset: 'Z790',
      mbFormFactor: 'ATX',
      formFactor: 'ATX',
      mbMemoryType: 'DDR5',
      memoryType: 'DDR5',
      memorySlots: 4,
      pcieSlots: 3,
      m2Slots: 3
    }
  },
  {
    id: 'mb-3',
    type: 'motherboard',
    name: 'ASUS B650M-A',
    brand: 'ASUS',
    price: 1199,
    specs: {
      mbSocket: 'AM5',
      socket: 'AM5',
      chipset: 'B650',
      mbFormFactor: 'mATX',
      formFactor: 'mATX',
      mbMemoryType: 'DDR5',
      memoryType: 'DDR5',
      memorySlots: 4,
      pcieSlots: 2,
      m2Slots: 2
    }
  },
  {
    id: 'mb-4',
    type: 'motherboard',
    name: 'Gigabyte X670E AORUS',
    brand: 'Gigabyte',
    price: 2999,
    specs: {
      mbSocket: 'AM5',
      socket: 'AM5',
      chipset: 'X670E',
      mbFormFactor: 'ATX',
      formFactor: 'ATX',
      mbMemoryType: 'DDR5',
      memoryType: 'DDR5',
      memorySlots: 4,
      pcieSlots: 3,
      m2Slots: 4
    }
  }
]

// 假数据 - 内存
export const memoryParts: Part[] = [
  {
    id: 'mem-1',
    type: 'memory',
    name: 'Kingston FURY Beast 16GB DDR5',
    brand: 'Kingston',
    price: 599,
    specs: {
      memMemoryType: 'DDR5',
      memoryType: 'DDR5',
      type: 'DDR5', // 向后兼容
      speed: 5600,
      capacityPerStick: 16,
      capacity: 16 // 向后兼容
    }
  },
  {
    id: 'mem-2',
    type: 'memory',
    name: 'Corsair Vengeance 32GB DDR5',
    brand: 'Corsair',
    price: 1199,
    specs: {
      memMemoryType: 'DDR5',
      memoryType: 'DDR5',
      type: 'DDR5',
      speed: 6000,
      capacityPerStick: 16,
      capacity: 32
    }
  },
  {
    id: 'mem-3',
    type: 'memory',
    name: 'G.Skill Trident Z5 32GB DDR5',
    brand: 'G.Skill',
    price: 1299,
    specs: {
      memMemoryType: 'DDR5',
      memoryType: 'DDR5',
      type: 'DDR5',
      speed: 6400,
      capacityPerStick: 16,
      capacity: 32
    }
  }
]

// 假数据 - 存储
export const storageParts: Part[] = [
  {
    id: 'ssd-1',
    type: 'storage',
    name: 'Samsung 980 PRO 1TB',
    brand: 'Samsung',
    price: 699,
    specs: {
      interface: 'NVMe',
      protocol: 'PCIe 4.0',
      capacityGB: 1000
    }
  },
  {
    id: 'ssd-2',
    type: 'storage',
    name: 'WD Black SN850X 2TB',
    brand: 'Western Digital',
    price: 1299,
    specs: {
      interface: 'NVMe',
      protocol: 'PCIe 4.0',
      capacityGB: 2000
    }
  },
  {
    id: 'ssd-3',
    type: 'storage',
    name: 'Crucial MX4 1TB',
    brand: 'Crucial',
    price: 499,
    specs: {
      interface: 'SATA',
      protocol: 'SATA 3.0',
      capacityGB: 1000
    }
  },
  {
    id: 'ssd-4',
    type: 'storage',
    name: 'Samsung 990 PRO 2TB',
    brand: 'Samsung',
    price: 1599,
    specs: {
      interface: 'NVMe',
      protocol: 'PCIe 5.0',
      capacityGB: 2000
    }
  }
]

// 假数据 - 电源
export const psuParts: Part[] = [
  {
    id: 'psu-1',
    type: 'psu',
    name: 'Corsair RM650 650W',
    brand: 'Corsair',
    price: 699,
    specs: {
      psuWattage: 650,
      wattage: 650, // 向后兼容
      certification: '80Plus Gold',
      efficiency: '80Plus Gold', // 向后兼容
      gpuConnectors: ['8-pin', '8-pin']
    }
  },
  {
    id: 'psu-2',
    type: 'psu',
    name: 'Seasonic Focus GX-750 750W',
    brand: 'Seasonic',
    price: 899,
    specs: {
      psuWattage: 750,
      wattage: 750,
      certification: '80Plus Gold',
      efficiency: '80Plus Gold',
      gpuConnectors: ['8-pin', '8-pin']
    }
  },
  {
    id: 'psu-3',
    type: 'psu',
    name: 'Corsair RM1000e 1000W',
    brand: 'Corsair',
    price: 1499,
    specs: {
      psuWattage: 1000,
      wattage: 1000,
      certification: '80Plus Gold',
      efficiency: '80Plus Gold',
      gpuConnectors: ['16-pin', '8-pin', '8-pin']
    }
  }
]

// 假数据 - 机箱
export const caseParts: Part[] = [
  {
    id: 'case-1',
    type: 'case',
    name: 'NZXT H5 Flow',
    brand: 'NZXT',
    price: 599,
    specs: {
      caseFormFactor: ['ATX', 'mATX', 'ITX'],
      formFactor: ['ATX', 'mATX', 'ITX'], // 向后兼容
      maxGPULength: 365,
      maxGpuLength: 365, // 向后兼容
      maxCoolerHeight: 165,
      supportsRadiator: true
    }
  },
  {
    id: 'case-2',
    type: 'case',
    name: 'Fractal Design Define 7',
    brand: 'Fractal Design',
    price: 899,
    specs: {
      caseFormFactor: ['ATX', 'mATX', 'ITX'],
      formFactor: ['ATX', 'mATX', 'ITX'],
      maxGPULength: 400,
      maxGpuLength: 400,
      maxCoolerHeight: 185,
      supportsRadiator: true
    }
  },
  {
    id: 'case-3',
    type: 'case',
    name: 'Cooler Master MasterBox Q300L',
    brand: 'Cooler Master',
    price: 399,
    specs: {
      caseFormFactor: ['mATX', 'ITX'],
      formFactor: ['mATX', 'ITX'],
      maxGPULength: 320,
      maxGpuLength: 320,
      maxCoolerHeight: 150,
      supportsRadiator: false
    }
  }
]

// 所有配件数据
export const allParts: Part[] = [
  ...cpuParts,
  ...gpuParts,
  ...motherboardParts,
  ...memoryParts,
  ...storageParts,
  ...psuParts,
  ...caseParts
]

// 根据类型获取配件列表
export function getPartsByType(type: PartType): Part[] {
  return allParts.filter(part => part.type === type)
}

// 根据 ID 获取配件
export function getPartById(id: string): Part | undefined {
  return allParts.find(part => part.id === id)
}

