// 兼容性检查引擎
// 专业提醒，但不干预用户自由决策

import { BuildConfig } from '@/types/buildConfig'
import { Part } from '@/data/parts'

// 兼容性结果级别
export type CompatibilityLevel = 'info' | 'warning' | 'critical'

// 兼容性检查结果
export interface CompatibilityResult {
  level: CompatibilityLevel
  message: string
  relatedParts?: string[] // 相关配件名称，用于显示
}

// 自定义规则函数类型
export type CompatibilityRule = (build: BuildConfig) => CompatibilityResult | null

// 规则注册表（用于未来扩展）
const customRules: CompatibilityRule[] = []

/**
 * 添加自定义兼容性规则
 * @param rule 规则函数
 */
export function addRule(rule: CompatibilityRule): void {
  customRules.push(rule)
}

/**
 * 估算总功耗
 * @param build 装机配置
 * @returns 估算的总功耗（瓦）
 */
export function getPowerEstimate(build: BuildConfig): number {
  let totalPower = 0

  // CPU 功耗
  if (build.cpu?.specs.tdp) {
    totalPower += build.cpu.specs.tdp
  }

  // GPU 功耗
  if (build.gpu) {
    const gpuPower = build.gpu.specs.powerDraw || build.gpu.specs.gpuWattage || 0
    totalPower += gpuPower
  }

  // 其他组件基础功耗（主板、内存、存储等，约 50-100W）
  totalPower += 80

  return totalPower
}

/**
 * 检查装机配置的兼容性
 * @param build 装机配置
 * @returns 兼容性检查结果列表
 */
export function checkCompatibility(build: BuildConfig): CompatibilityResult[] {
  const results: CompatibilityResult[] = []

  // ========== 规则 1: CPU 和主板插槽匹配 ==========
  if (build.cpu && build.motherboard) {
    const cpuSocket = build.cpu.specs.socket
    const mbSocket = build.motherboard.specs.socket

    if (cpuSocket && mbSocket && cpuSocket !== mbSocket) {
      results.push({
        level: 'critical',
        message: `CPU 与主板插槽不匹配：CPU 使用 ${cpuSocket}，主板支持 ${mbSocket}，系统无法正常启动`,
        relatedParts: [build.cpu.name, build.motherboard.name]
      })
    }
  }

  // ========== 规则 2: 内存类型兼容性 ==========
  if (build.memory && build.motherboard) {
    const memType = build.memory.specs.memMemoryType || build.memory.specs.memoryType || build.memory.specs.type
    const mbMemType = build.motherboard.specs.mbMemoryType || build.motherboard.specs.memoryType

    if (memType && mbMemType && memType !== mbMemType) {
      results.push({
        level: 'critical',
        message: `内存类型不匹配：内存为 ${memType}，主板仅支持 ${mbMemType}，无法使用`,
        relatedParts: [build.memory.name, build.motherboard.name]
      })
    } else if (memType && mbMemType && memType === mbMemType) {
      // 内存频率可能受限（info 级别）
      const memSpeed = build.memory.specs.speed
      if (memSpeed && memSpeed > 6000) {
        results.push({
          level: 'info',
          message: `内存频率较高（${memSpeed}MHz），部分性能可能受限，建议确认主板支持`,
          relatedParts: [build.memory.name, build.motherboard.name]
        })
      }
    }
  }

  // ========== 规则 3: 电源功率检查 ==========
  if (build.psu) {
    const estimatedPower = getPowerEstimate(build)
    const psuWattage = build.psu.specs.psuWattage || build.psu.specs.wattage || 0

    if (psuWattage > 0) {
      if (estimatedPower > psuWattage) {
        results.push({
          level: 'critical',
          message: `电源功率不足：预估总功耗 ${Math.ceil(estimatedPower)}W，电源仅 ${psuWattage}W，可能导致系统不稳定或无法启动`,
          relatedParts: [build.psu.name]
        })
      } else if (estimatedPower + 150 > psuWattage) {
        results.push({
          level: 'warning',
          message: `电源冗余偏小：预估总功耗 ${Math.ceil(estimatedPower)}W，电源 ${psuWattage}W，可能在高负载下不稳定，建议升级到 ${Math.ceil(estimatedPower + 200)}W 或更高`,
          relatedParts: [build.psu.name]
        })
      }
    }
  }

  // ========== 规则 4: 显卡长度 vs 机箱 ==========
  if (build.gpu && build.case) {
    const gpuLength = build.gpu.specs.lengthMM || build.gpu.specs.gpuLength || build.gpu.specs.length || 0
    const maxGpuLength = build.case.specs.maxGPULength || build.case.specs.maxGpuLength || 0

    if (gpuLength > 0 && maxGpuLength > 0 && gpuLength > maxGpuLength) {
      results.push({
        level: 'critical',
        message: `显卡长度超过机箱限制：显卡长度 ${gpuLength}mm，机箱最大支持 ${maxGpuLength}mm，无法安装`,
        relatedParts: [build.gpu.name, build.case.name]
      })
    }
  }

  // ========== 规则 5: 主板尺寸 vs 机箱 ==========
  if (build.motherboard && build.case) {
    const mbFormFactor = build.motherboard.specs.mbFormFactor || (typeof build.motherboard.specs.formFactor === 'string' ? build.motherboard.specs.formFactor : undefined)
    const caseFormFactors = build.case.specs.caseFormFactor || (Array.isArray(build.case.specs.formFactor) ? build.case.specs.formFactor : [])

    if (mbFormFactor && caseFormFactors.length > 0) {
      if (!caseFormFactors.includes(mbFormFactor)) {
        results.push({
          level: 'critical',
          message: `主板尺寸与机箱不兼容：主板为 ${mbFormFactor}，机箱支持 ${caseFormFactors.join('、')}，无法安装`,
          relatedParts: [build.motherboard.name, build.case.name]
        })
      }
    }
  }

  // ========== 规则 6: SSD 接口兼容性 ==========
  if (build.storage && build.motherboard) {
    const ssdInterface = build.storage.specs.interface
    const mbM2Slots = build.motherboard.specs.m2Slots || 0

    if (ssdInterface === 'NVMe' && mbM2Slots === 0) {
      results.push({
        level: 'critical',
        message: `SSD 接口不兼容：SSD 为 NVMe 接口，但主板没有 M.2 插槽，无法使用`,
        relatedParts: [build.storage.name, build.motherboard.name]
      })
    } else if (ssdInterface === 'SATA' && mbM2Slots > 0) {
      results.push({
        level: 'info',
        message: `SSD 为 SATA 接口，可以使用但性能可能不如 NVMe SSD`,
        relatedParts: [build.storage.name]
      })
    }
  }

  // ========== 规则 7: GPU 电源接口检查 ==========
  if (build.gpu && build.psu) {
    const gpuConnectors = build.gpu.specs.powerConnectors || []
    const psuConnectors = build.psu.specs.gpuConnectors || []

    if (gpuConnectors.length > 0 && psuConnectors.length > 0) {
      // 检查是否有足够的接口
      const required8Pin = gpuConnectors.filter(c => c.includes('8-pin')).length
      const required16Pin = gpuConnectors.filter(c => c.includes('16-pin')).length
      const available8Pin = psuConnectors.filter(c => c.includes('8-pin')).length
      const available16Pin = psuConnectors.filter(c => c.includes('16-pin')).length

      if (required16Pin > 0 && available16Pin === 0) {
        results.push({
          level: 'critical',
          message: `显卡需要 16-pin 电源接口，但电源不提供，无法使用`,
          relatedParts: [build.gpu.name, build.psu.name]
        })
      } else if (required8Pin > available8Pin) {
        results.push({
          level: 'critical',
          message: `显卡需要 ${required8Pin} 个 8-pin 电源接口，但电源仅提供 ${available8Pin} 个，无法使用`,
          relatedParts: [build.gpu.name, build.psu.name]
        })
      }
    }
  }

  // ========== 规则 8: 检查必要组件 ==========
  if (!build.cpu) {
    results.push({
      level: 'warning',
      message: '缺少 CPU，请选择 CPU',
      relatedParts: []
    })
  }
  if (!build.motherboard) {
    results.push({
      level: 'warning',
      message: '缺少主板，请选择主板',
      relatedParts: []
    })
  }
  if (!build.memory) {
    results.push({
      level: 'warning',
      message: '缺少内存，请选择内存',
      relatedParts: []
    })
  }
  if (!build.storage) {
    results.push({
      level: 'warning',
      message: '缺少存储设备，请选择存储设备',
      relatedParts: []
    })
  }
  if (!build.psu) {
    results.push({
      level: 'warning',
      message: '缺少电源，请选择电源',
      relatedParts: []
    })
  }
  if (!build.case) {
    results.push({
      level: 'warning',
      message: '缺少机箱，请选择机箱',
      relatedParts: []
    })
  }

  // ========== 执行自定义规则 ==========
  for (const rule of customRules) {
    const result = rule(build)
    if (result) {
      results.push(result)
    }
  }

  return results
}

