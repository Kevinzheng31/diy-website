# 修复 Next.js 开发态 chunk 错误（Cannot find module './1682.js'）

## 已执行步骤

1. **删除构建缓存**
   - 已删除目录：`.next/`
   - `node_modules/.cache` 不存在，未执行删除

2. **自检**
   - 项目为纯 **App Router**，无自定义 `pages/_document.js`；报错中的 `.next/server/pages/_document.js` 为 Next 内部生成
   - `app/layout.tsx`：无非法 dynamic import、无 require、无服务端使用 window/document
   - `components/ClientLayout.tsx`：仅错误边界内 `onClick` 中使用 `window.location.reload()`（仅客户端），无问题

3. **重启开发环境**
   - 执行 `npm run dev`，新 dev 在 **http://localhost:3001** 就绪（3000 被占用时自动切到 3001）
   - 请求 `GET http://localhost:3001/` 返回 **200**，首页可正常加载

## 根因说明

- **错误来源**：Next.js 在开发模式下会把页面和组件编译成带数字 id 的 chunk（如 `1682.js`）。`.next` 里的 manifest 和实际 chunk 文件一一对应。
- **为何报 “Cannot find module './1682.js'”**：  
  - 热更新、中途改依赖、异常退出等导致 **chunk id 与磁盘上的 .next 缓存不一致**；  
  - 运行时仍按旧 manifest 去加载 `1682.js`，但该 id 已被重新分配或文件已不存在，从而报错。
- **结论**：属于 **构建/缓存状态损坏**，不是业务代码逻辑错误。

## 是否为构建缓存问题？

**是。** 删除 `.next` 后重新启动 dev，Next 会重新生成所有 chunk 和 manifest，id 与文件恢复一致，错误消失。

## 是否需要回滚业务代码？

**不需要。** 未修改任何业务代码；仅执行了缓存清理与 dev 重启。Logo 刷新、装机中心首屏等逻辑保持不变。

## 若再次出现类似错误

1. 完全停止 dev server（关闭运行 `npm run dev` 的终端或 Ctrl+C）。
2. 删除 `.next`（以及若存在则删除 `node_modules/.cache`）。
3. 重新执行 `npm run dev`。
4. 若端口 3000 被占用，可先结束占用进程，或直接使用终端提示的端口（如 3001）访问。
