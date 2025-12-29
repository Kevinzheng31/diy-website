// 自定义装机兼容性检查规则

import { BuildConfig } from '@/types/buildConfig'
import { CompatibilityWarning, CompatibilityLevel } from '@/types/buildConfig'

/**
 * 检查装机配置的兼容性
 * @param config 装机配置
 * @returns 兼容性警告列表
 */
export function checkCompatibility(config: BuildConfig): CompatibilityWarning[] {
  const warnings: CompatibilityWarning[] = []

  // 规则 1: CPU 和主板 socket 必须一致
  if (config.cpu && config.motherboard) {
    const cpuSocket = config.cpu.specs.socket
    const mbSocket = config.motherboard.specs.socket
    
    if (cpuSocket && mbSocket && cpuSocket !== mbSocket) {
      warnings.push({
        message: `CPU 插槽类型 (${cpuSocket}) 与主板插槽类型 (${mbSocket}) 不匹配`,
        level: 'error'
      })
    }
  }

  // 规则 2: GPU 功耗不能超过电源瓦数
  if (config.gpu && config.psu) {
    const gpuWattage = config.gpu.specs.wattage || 0
    const psuWattage = config.psu.specs.wattage || 0
    
    // 计算总功耗（GPU + CPU + 其他组件，预留 20% 余量）
    const cpuTdp = config.cpu?.specs.tdp || 0
    const estimatedTotalWattage = (gpuWattage + cpuTdp) * 1.2
    
    if (estimatedTotalWattage > psuWattage) {
      warnings.push({
        message: `电源功率 (${psuWattage}W) 可能不足以支持当前配置（预估需要 ${Math.ceil(estimatedTotalWattage)}W）`,
        level: 'error'
      })
    } else if (estimatedTotalWattage > psuWattage * 0.8) {
      warnings.push({
        message: `电源功率接近满载，建议使用更大功率的电源以获得更好的稳定性`,
        level: 'warning'
      })
    }
  }

  // 规则 3: 主板尺寸必须小于等于机箱支持的尺寸
  if (config.motherboard && config.case) {
    const mbFormFactorRaw = config.motherboard.specs.formFactor
    const caseFormFactorsRaw = config.case.specs.formFactor || []
    
    // 规范化主板尺寸为 string 类型
    const mbFormFactor: string | undefined = Array.isArray(mbFormFactorRaw) 
      ? mbFormFactorRaw[0] 
      : mbFormFactorRaw
    
    // 规范化机箱支持的尺寸为 string[] 类型
    const caseFormFactors: string[] = Array.isArray(caseFormFactorsRaw)
      ? caseFormFactorsRaw
      : caseFormFactorsRaw ? [caseFormFactorsRaw] : []
    
    if (mbFormFactor && caseFormFactors.length > 0) {
      if (!caseFormFactors.includes(mbFormFactor)) {
        warnings.push({
          message: `主板尺寸 (${mbFormFactor}) 与机箱不兼容（机箱支持: ${caseFormFactors.join(', ')}）`,
          level: 'error'
        })
      }
    }
  }

  // 规则 4: GPU 长度不能超过机箱支持的最大长度
  if (config.gpu && config.case) {
    const gpuLength = config.gpu.specs.length || 0
    const maxGpuLength = config.case.specs.maxGpuLength || 0
    
    if (gpuLength > 0 && maxGpuLength > 0 && gpuLength > maxGpuLength) {
      warnings.push({
        message: `显卡长度 (${gpuLength}mm) 超过机箱支持的最大长度 (${maxGpuLength}mm)`,
        level: 'error'
      })
    }
  }

  // 规则 5: 内存类型必须与主板兼容
  if (config.memory && config.motherboard) {
    const memType = config.memory.specs.type
    const mbMemType = config.motherboard.specs.memoryType
    
    if (memType && mbMemType && memType !== mbMemType) {
      warnings.push({
        message: `内存类型 (${memType}) 与主板支持的类型 (${mbMemType}) 不匹配`,
        level: 'error'
      })
    }
  }

  // 规则 6: 检查是否缺少必要组件
  if (!config.cpu) {
    warnings.push({
      message: '请选择 CPU',
      level: 'warning'
    })
  }
  if (!config.motherboard) {
    warnings.push({
      message: '请选择主板',
      level: 'warning'
    })
  }
  if (!config.memory) {
    warnings.push({
      message: '请选择内存',
      level: 'warning'
    })
  }
  if (!config.storage) {
    warnings.push({
      message: '请选择存储设备',
      level: 'warning'
    })
  }
  if (!config.psu) {
    warnings.push({
      message: '请选择电源',
      level: 'warning'
    })
  }
  if (!config.case) {
    warnings.push({
      message: '请选择机箱',
      level: 'warning'
    })
  }

  return warnings
}

