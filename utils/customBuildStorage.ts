// 自定义装机配置存储工具
// 用于在 localStorage 中存储自定义装机配置的详细信息

import { BuildConfig } from '@/types/buildConfig'

const CUSTOM_BUILD_STORAGE_KEY = 'diy-website-custom-builds'

export interface CustomBuildData {
  id: number // 购物车 ID
  name: string
  price: number
  parts: BuildConfig
  createdAt: number
}

/**
 * 保存自定义装机配置
 */
export function saveCustomBuild(data: CustomBuildData): void {
  try {
    const stored = localStorage.getItem(CUSTOM_BUILD_STORAGE_KEY)
    const builds: CustomBuildData[] = stored ? JSON.parse(stored) : []
    
    // 如果已存在相同 ID，更新；否则添加
    const existingIndex = builds.findIndex(b => b.id === data.id)
    if (existingIndex >= 0) {
      builds[existingIndex] = data
    } else {
      builds.push(data)
    }
    
    localStorage.setItem(CUSTOM_BUILD_STORAGE_KEY, JSON.stringify(builds))
  } catch (error) {
    console.error('Failed to save custom build:', error)
  }
}

/**
 * 获取自定义装机配置
 */
export function getCustomBuild(id: number): CustomBuildData | null {
  try {
    const stored = localStorage.getItem(CUSTOM_BUILD_STORAGE_KEY)
    if (!stored) return null
    
    const builds: CustomBuildData[] = JSON.parse(stored)
    return builds.find(b => b.id === id) || null
  } catch (error) {
    console.error('Failed to get custom build:', error)
    return null
  }
}

/**
 * 删除自定义装机配置
 */
export function removeCustomBuild(id: number): void {
  try {
    const stored = localStorage.getItem(CUSTOM_BUILD_STORAGE_KEY)
    if (!stored) return
    
    const builds: CustomBuildData[] = JSON.parse(stored)
    const filtered = builds.filter(b => b.id !== id)
    localStorage.setItem(CUSTOM_BUILD_STORAGE_KEY, JSON.stringify(filtered))
  } catch (error) {
    console.error('Failed to remove custom build:', error)
  }
}

