# 今日特价卡片 UI 规范文档

## 组件结构层级说明

### 1. 图片区域（Image Layer）
**位置**: 卡片顶部，`aspect-[4/3]` 比例

**组件**:
- `div.relative.bg-muted` - 图片容器
- `div` (背景图片) - 商品图片，使用 `bg-cover bg-center`
- `Badge variant="destructive"` - **左上角"限时特价"红色标签**
  - 位置: `absolute top-3 left-3 z-10`
  - 颜色: `variant="destructive"` (红色)
  - 文字: "限时特价"

**视觉要求**:
- 图片不叠任何文字（除了左上角 Badge）
- 悬停时图片放大效果: `group-hover:scale-105`

---

### 2. 商品名称（Title Layer）
**位置**: CardContent 顶部

**组件**:
- `h3.font-semibold.text-foreground` - 商品名称
  - 样式: `line-clamp-2` (最多 2 行)
  - 悬停效果: `group-hover:text-primary`

**视觉要求**:
- 最多显示 2 行，超出部分 ellipsis
- 最小高度: `min-h-[2.5rem]`

---

### 3. 折扣信息层（Discount Info Layer）
**位置**: 商品名称下方，价格区域上方（形成"解释层"）

**组件**:
- `div.flex.items-center.justify-between` - 容器
  - **左侧**: `Badge variant="destructive"` - **折扣百分比**
    - 颜色: `variant="destructive"` (红色)
    - 文字: `-{discountPercent}%`
    - 最小宽度: `min-w-[48px]`
    - 视觉权重: 高于普通文本
  
  - **右侧**: `div.flex.items-center.gap-1.text-emerald-600` - **节省金额**
    - 颜色: `text-emerald-600` (绿色)
    - Icon: `TrendingDown` (下降趋势图标)
    - 文字: `节省 {formatPriceUSD(savedAmount)}`

**视觉要求**:
- 折扣信息不与商品名、价格混在同一行
- 使用 shadcn/ui 的 Badge 组件，不是自定义 div
- 禁止使用 opacity 弱化折扣信息

---

### 4. 价格区域（Price Block）
**位置**: CardContent 底部（`mt-auto`）

**组件**:
- `div.flex.flex-col.gap-1` - 价格容器
  - **折后价**: `div.text-3xl.font-bold.text-foreground`
    - 字号: `text-3xl` (最大字号)
    - 字重: `font-bold`
    - 颜色: `text-foreground`
    - **这是卡片中字号最大的元素**
  
  - **原价**: `div.text-sm.text-muted-foreground.line-through`
    - 字号: `text-sm`
    - 颜色: `text-muted-foreground` (灰色)
    - 样式: `line-through` (删除线)

**视觉要求**:
- 折后价必须是卡片中字号最大的元素
- 原价必须使用灰色 + 删除线
- 价格信息必须 100% 完整可读

---

### 5. CTA 按钮区域（Action Layer）
**位置**: CardFooter

**组件**:
- `Button` - 加入购物车按钮
  - 变体: `variant="default"` (可购买) 或 `variant="secondary"` (缺货)
  - 文字: "立即抢购" 或 "暂时缺货"
  - 宽度: `w-full`

**视觉要求**:
- 这是唯一的 primary accent（CTA Button）

---

## 颜色规范

### 使用的 shadcn/Tailwind 语义色

1. **红色 (destructive)**:
   - `Badge variant="destructive"` - 折扣百分比
   - `Badge variant="destructive"` - 左上角"限时特价"标签

2. **绿色 (emerald)**:
   - `text-emerald-600` - 节省金额文字

3. **灰色 (muted)**:
   - `text-muted-foreground` - 原价文字
   - `bg-muted` - 图片容器背景

4. **前景色 (foreground)**:
   - `text-foreground` - 商品名称、折后价

---

## 布局规范

### 垂直布局顺序（从上到下）

1. **图片区域** (aspect-[4/3])
   - 左上角: "限时特价"红色 Badge

2. **CardContent** (p-4)
   - 商品名称 (h3, line-clamp-2)
   - 折扣信息层 (flex, justify-between)
     - 左侧: 折扣百分比 Badge (红色)
     - 右侧: 节省金额 (绿色 + TrendingDown icon)
   - 价格区域 (mt-auto)
     - 折后价 (text-3xl, font-bold)
     - 原价 (text-sm, muted, line-through)

3. **CardFooter** (pt-0, px-4, pb-4)
   - CTA 按钮 (w-full)

---

## 验收标准

✅ **用户在 1 秒内能分辨**:
- 这是特价商品（左上角红色 Badge）
- 打了多少折（红色折扣百分比 Badge）
- 现在多少钱（最大字号折后价）
- 便宜了多少（绿色节省金额 + TrendingDown icon）

✅ **价格信息 100% 完整可读**:
- 折后价: text-3xl + font-bold（最大字号）
- 原价: text-sm + muted + line-through（灰色删除线）
- 节省金额: emerald-600 + TrendingDown icon（绿色）

✅ **组件规范**:
- 使用 shadcn/ui 的 Badge，不是 Button 或自定义 div
- 所有颜色来自 shadcn/Tailwind 语义色
- 禁止使用 opacity 弱化折扣信息

---

## 代码位置

**文件**: `components/home/TodayDealCard.tsx`

**关键代码行**:
- 第 103-107 行: 左上角"限时特价"红色 Badge
- 第 127-138 行: 折扣信息层（折扣百分比 + 节省金额）
- 第 141-151 行: 价格区域（折后价 + 原价）
