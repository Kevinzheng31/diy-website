/**
 * Specs 格式化工具
 * 将商品的 specs 数据转换为用户友好的展示格式
 */

// specs 字段的中文标签映射
const SPECS_LABELS: Record<string, string> = {
  // 通用字段
  performance: '性能定位',
  usage: '使用场景',
  
  // CPU
  socket: 'CPU插槽',
  tdp: 'TDP功耗',
  igpu: '集成显卡',
  
  // GPU
  vram_level: '显存容量',
  power_draw: '功耗等级',
  
  // RAM
  ram_generation: '内存代数',
  ram_capacity: '内存容量',
  
  // SSD
  storage_type: '接口类型',
  storage_capacity: '存储容量',
  
  // 主板
  form_factor: '板型',
  chipset: '芯片组',
  
  // 电源
  wattage: '额定功率',
  efficiency: '转换效率',
  
  // 散热器
  cooler_type: '散热类型',
  tdp_support: '支持TDP',
  
  // 机箱
  gpu_length: '显卡限长',
  
  // 整机
  build_level: '配置等级',
  build_usage: '使用场景',
  target_resolution: '目标分辨率',
  
  // 外设-鼠标
  dpi_level: 'DPI等级',
  connect: '连接方式',
  
  // 外设-键盘
  key_type: '轴体类型',
  layout: '键盘配列',
  
  // 外设-显示器
  panel_type: '面板类型',
  resolution: '分辨率',
  refresh_rate: '刷新率',
};

// 枚举值的中文映射
const ENUM_LABELS: Record<string, Record<string, string>> = {
  performance: {
    entry: '入门级',
    mainstream: '主流级',
    high: '高端级',
    flagship: '旗舰级',
  },
  usage: {
    gaming: '游戏',
    productivity: '生产力',
    balanced: '均衡',
    office: '办公',
    creator: '创作',
  },
  power_draw: {
    low: '低功耗',
    medium: '中等',
    high: '高功耗',
  },
  cooler_type: {
    tower: '塔式风冷',
    aio_240: '240水冷',
    aio_280: '280水冷',
    aio_360: '360水冷',
  },
  form_factor: {
    ATX: 'ATX',
    mATX: 'Micro-ATX',
    ITX: 'Mini-ITX',
    full_tower: '全塔',
    mid_tower: '中塔',
    mini_tower: '迷你塔',
    itx: 'ITX机箱',
  },
  build_level: {
    entry: '入门级',
    mainstream: '主流级',
    high: '高端级',
    flagship: '旗舰级',
  },
  build_usage: {
    gaming: '游戏',
    office: '办公',
    creator: '创作',
  },
  dpi_level: {
    entry: '入门级',
    mainstream: '主流级',
    high: '高端级',
  },
  connect: {
    wired: '有线',
    wireless: '无线',
    both: '双模',
  },
  key_type: {
    mechanical: '机械轴',
    membrane: '薄膜',
    optical: '光轴',
  },
  layout: {
    full: '全尺寸',
    tkl: '87键',
    '75': '75%',
    '60': '60%',
  },
  panel_type: {
    IPS: 'IPS',
    VA: 'VA',
    OLED: 'OLED',
    TN: 'TN',
  },
};

// 按类型定义关键字段（用于摘要展示）
const KEY_SPECS_BY_TYPE: Record<string, string[]> = {
  cpu: ['performance', 'socket', 'tdp'],
  gpu: ['performance', 'vram_level', 'power_draw'],
  ram: ['ram_generation', 'ram_capacity'],
  ssd: ['storage_type', 'storage_capacity'],
  motherboard: ['socket', 'form_factor', 'chipset'],
  psu: ['wattage', 'efficiency'],
  cooler: ['cooler_type', 'tdp_support'],
  case: ['form_factor', 'gpu_length'],
  build: ['build_level', 'build_usage', 'target_resolution'],
  mouse: ['dpi_level', 'connect'],
  keyboard: ['key_type', 'layout', 'connect'],
  monitor: ['panel_type', 'resolution', 'refresh_rate'],
};

/**
 * 格式化单个 spec 值
 */
export function formatSpecValue(key: string, value: unknown): string {
  if (value === null || value === undefined) return '';
  
  // 布尔值
  if (typeof value === 'boolean') {
    return value ? '有' : '无';
  }
  
  // 数字值（添加单位）
  if (typeof value === 'number') {
    switch (key) {
      case 'tdp':
      case 'tdp_support':
      case 'wattage':
        return `${value}W`;
      case 'vram_level':
      case 'ram_capacity':
        return `${value}GB`;
      case 'gpu_length':
        return `${value}mm`;
      case 'refresh_rate':
        return `${value}Hz`;
      default:
        return String(value);
    }
  }
  
  // 字符串值（尝试映射枚举标签）
  const strValue = String(value);
  const enumMap = ENUM_LABELS[key];
  if (enumMap && enumMap[strValue]) {
    return enumMap[strValue];
  }
  
  return strValue;
}

/**
 * 获取 spec 字段的中文标签
 */
export function getSpecLabel(key: string): string {
  return SPECS_LABELS[key] || key;
}

/**
 * 将 specs 对象转换为用户友好的键值对数组
 */
export function formatSpecs(specs: Record<string, unknown> | null | undefined): Array<{ key: string; label: string; value: string }> {
  if (!specs || typeof specs !== 'object') return [];
  
  return Object.entries(specs)
    .filter(([, value]) => value !== null && value !== undefined && value !== '')
    .map(([key, value]) => ({
      key,
      label: getSpecLabel(key),
      value: formatSpecValue(key, value),
    }));
}

/**
 * 获取商品的关键 specs 摘要（2-4 条）
 * @param specs 商品的 specs 对象
 * @param typeCode 商品类型代码
 * @param maxCount 最大条数（默认 4）
 */
export function getSpecsSummary(
  specs: Record<string, unknown> | null | undefined,
  typeCode?: string,
  maxCount: number = 4
): Array<{ label: string; value: string }> {
  if (!specs || typeof specs !== 'object') return [];
  
  // 获取该类型的关键字段
  const keyFields = typeCode ? (KEY_SPECS_BY_TYPE[typeCode] || []) : [];
  
  // 优先展示关键字段
  const result: Array<{ label: string; value: string }> = [];
  
  for (const field of keyFields) {
    if (result.length >= maxCount) break;
    const value = specs[field];
    if (value !== null && value !== undefined && value !== '') {
      result.push({
        label: getSpecLabel(field),
        value: formatSpecValue(field, value),
      });
    }
  }
  
  // 如果关键字段不够，补充其他字段
  if (result.length < maxCount) {
    for (const [key, value] of Object.entries(specs)) {
      if (result.length >= maxCount) break;
      if (keyFields.includes(key)) continue; // 跳过已添加的
      if (value !== null && value !== undefined && value !== '') {
        result.push({
          label: getSpecLabel(key),
          value: formatSpecValue(key, value),
        });
      }
    }
  }
  
  return result;
}
