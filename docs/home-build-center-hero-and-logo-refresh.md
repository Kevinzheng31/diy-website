# 首页结构级 UI/UX 升级 · 交付说明

## 一、首页新结构的组件划分说明

### 1. 首屏层级（从上到下）

| 层级 | 组件/来源 | 说明 |
|------|-----------|------|
| 1 | **Header** | 由 `ClientLayout` 渲染，固定 `sticky top-0`，高度 72px |
| 2 | **HomeSectionBuildCenterHero** | 装机中心首屏主视觉区，`min-h-[calc(100vh-72px)]`，Above the Fold |
| 3 | 其他推荐模块 | Hero、今日特价、热门、新品、场景导购、平台保障 |

### 2. 首页模块组件划分

- **`HomeSectionBuildCenterHero`**（新建）  
  - 路径：`components/home/HomeSectionBuildCenterHero.tsx`  
  - 职责：首屏装机入口、主/副 CTA、独立背景与圆角容器，不依赖异步数据  
  - 受 `DEFAULT_HOME_CONFIG.modules.buildCenterHero` 控制（`enabled` / `order`）

- **`HomeSectionHero`**  
  - 轮播横幅，首屏之下第一块内容

- **`HomeSectionTodayDeals` / HotProducts / NewArrivals / SceneGuide / TrustBadges**  
  - 顺序与原有一致，仅整体下移一位（在装机首屏之下）

### 3. 配置与类型

- **`types/homeModule.ts`**  
  - 新增 `HomeModuleId`: `'buildCenterHero'`  
  - `DEFAULT_HOME_CONFIG.modules` 新增：`{ id: 'buildCenterHero', enabled: true, order: 0 }`

- **`app/page.tsx`**  
  - 使用 `getModuleConfig('buildCenterHero')` 控制装机首屏是否展示  
  - 使用 `useHomeRefresh().isRefreshing` 控制刷新时首屏骨架

---

## 二、装机中心首屏区域对应组件代码

**文件位置：** `components/home/HomeSectionBuildCenterHero.tsx`

**要点：**

- 视觉：独立背景（`bg-gradient-to-b from-slate-50 via-blue-50/30 to-slate-50` + 网格纹理 + 光晕），圆角容器 + 阴影，与普通白底列表区分。
- 内容：主标题「装机中心」、副标题「根据需求推荐配置，新手友好 · 一键选配」、主 CTA「开始装机」→ `/build-center`、副 CTA「查看推荐配置」→ `/build-center/recommended`。
- 交互：主/副按钮 `active:scale-[0.98]`，点击进入现有装机中心页面；首屏不依赖异步数据，结构同步渲染。
- 刷新感知：当 `isRefreshing === true` 时展示首屏骨架（与进度条配合），避免“无反馈刷新”。

（完整实现见该文件，此处不重复贴代码。）

---

## 三、Logo 点击逻辑的实现代码

### 1. 逻辑封装：`HomeRefreshContext`

**文件位置：** `components/HomeRefreshContext.tsx`

- **`HomeRefreshProvider`**  
  - 提供 `isRefreshing` 与 `triggerHomeRefresh()`。  
  - 行为：  
    - **当前在首页**：调用 `router.refresh()`，置 `isRefreshing = true`，约 700ms 后置回 `false`。  
    - **当前不在首页**：先 `router.push('/')`，并设 `shouldRefreshOnHomeRef.current = true`；在 `useEffect` 中当 `pathname === '/'` 且该 ref 为 true 时执行 `router.refresh()`，同样约 700ms 后置 `isRefreshing = false`。  
  - 不破坏登录态、不清空必要缓存；移动端与 SEO 不受影响。

- **`RefreshProgressBar`**  
  - 刷新时：`isRefreshing === true` → 显示顶部进度条，宽度 0 → 90%；`isRefreshing === false` → 宽度 100% 后淡出隐藏。  
  - 作为“可感知反馈”与首屏骨架一起满足“禁止无反馈刷新”。

### 2. Header 中 Logo 的点击

**文件位置：** `components/Header/index.tsx`

- Logo 由原来的 `<Link href="/">` 改为 `<button>`，`onClick` 中 `e.preventDefault()` 并调用 `triggerHomeRefresh()`。  
- 保留无障碍：`aria-label` 为「{BRAND_NAME}，点击刷新首页」，并保留 `focus-visible:ring`。

### 3. ClientLayout 集成

**文件位置：** `components/ClientLayout.tsx`

- 在 `ToastProvider` 之下、`Header` 与 `children` 之上包裹 `<HomeRefreshProvider>`。  
- 进度条由 `HomeRefreshProvider` 内部渲染，无需在 layout 中单独挂载。

---

## 四、管理员是否可通过后台控制该模块展示

**结论：**  
**目前为「部分可控」：** 可通过前端配置开关控制是否展示，**暂无**独立后台界面专门控制“装机中心首屏”这一块。

**说明：**

1. **前端配置可控**  
   - `DEFAULT_HOME_CONFIG.modules` 中已有 `buildCenterHero` 的 `enabled` 与 `order`。  
   - 首页通过 `getModuleConfig('buildCenterHero')?.enabled ?? true` 决定是否渲染 `HomeSectionBuildCenterHero`。  
   - 若未来将 `DEFAULT_HOME_CONFIG` 改为从 CMS/API 拉取，则管理员在后台配置该模块的开关/顺序即可控制展示，**无需改组件代码**。

2. **为何当前没有独立后台**  
   - 现有后台（如 banners、daily-deals、hot-products 等）是按「数据内容」管理的（轮播图、商品列表等）。  
   - 装机中心首屏是**纯静态入口**（标题、副标题、两个 CTA 链接），没有可编辑的列表或媒体资源，因此没有为其单独做“后台配置页”。  
   - 若产品希望管理员可改文案或链接，可后续：  
     - 在现有「首页模块配置」或「站点设置」中增加「装机中心首屏」区块（标题、副标题、主/副 CTA 文案与链接）；或  
     - 将 `BUILD_CENTER_HERO` 常量改为从 API/CMS 读取。  

3. **小结**  
   - **展示开关**：已通过 `homeModule.buildCenterHero.enabled` 支持，接 CMS 后即可由后台控制。  
   - **文案/链接**：当前为代码内常量，若需后台可编辑，需新增配置接口与后台表单。
