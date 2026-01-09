'use client'

import React, { Component, ErrorInfo, ReactNode } from 'react'

interface Props {
  children: ReactNode
  fallback?: ReactNode
  moduleName?: string
}

interface State {
  hasError: boolean
  error: Error | null
}

/**
 * 模块级 Error Boundary
 * 用于包裹单个首页模块，防止单个模块崩溃影响整页渲染
 */
export class ModuleErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props)
    this.state = {
      hasError: false,
      error: null
    }
  }

  static getDerivedStateFromError(error: Error): State {
    // 更新 state，下次渲染将显示 fallback UI
    return {
      hasError: true,
      error
    }
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    // 记录错误到控制台（生产环境可发送到错误追踪服务）
    console.error(`[ModuleErrorBoundary] ${this.props.moduleName || '模块'} 渲染错误:`, error, errorInfo)
  }

  render() {
    if (this.state.hasError) {
      // 如果有自定义 fallback，使用它；否则返回 null（隐藏模块）
      if (this.props.fallback) {
        return this.props.fallback
      }
      
      // 默认：返回 null，不显示任何内容（模块静默失败，不影响其他模块）
      return null
    }

    return this.props.children
  }
}

