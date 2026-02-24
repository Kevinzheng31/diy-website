# HeroCarouselSection 结构说明与高端 PC 官网标准

## 轮播即 Hero（最终结构）

- **[Header]** → **[HeroCarousel（80~90vh 全宽）]** → **[下方内容：今日特价 / 热门 / 新品 …]**
- 轮播区域即 Hero，无单独黑色背景层；section 无 `bg-zinc-950`，仅由 CarouselBackground 铺满。
- HeroContent 为 **absolute 覆盖层**（`inset-0 z-10`），固定左侧安全区。
- 首页**无第二屏轮播**：原 HomeSectionHero（banner 轮播）已移除，活动/商品区紧跟 HeroCarousel 之后。

---

## 一、HeroCarouselSection 组件结构

```
HeroCarouselSection（高度 80vh ~ 90vh，min-h-[calc(100vh-72px)]）
├── CarouselBackground（z-0）
│    ├── Slide 1：抽象科技感（智能装机主角）
│    ├── Slide 2：品牌 / 性能背书（ROG 风格）
│    └── Slide 3：成品整机 / 结果想象
│
├── Overlay / Mask（z-[1]）
│    └── 暗角 + 左侧聚光 + 渐变，保证 HeroContent 可读
│
├── HeroContent（z-10，固定层）
│    ├── 小标题：SMART BUILD
│    ├── 主标题：智能装机
│    ├── 副标题：一句解释核心价值
│    ├── 主 CTA：开始装机
│    └── 次 CTA：查看示例配置
│
└── 底部渐变（z-10）
     └── from-background to-transparent，与下方区块分割
```

- **HeroContent 始终固定在视觉安全区**，不随轮播移动或消失。
- **轮播只负责背景**，文案与 CTA 唯一且固定，智能装机始终是主角。

---

## 二、CarouselBackground 的实现方式

1. **状态**：`currentIndex`（0 / 1 / 2），由 `HeroCarouselSection` 管理。
2. **自动播放**：`setInterval(advance, CAROUSEL_INTERVAL_MS)`，`CAROUSEL_INTERVAL_MS = 7000`（约 7 秒），节奏偏慢。
3. **切换方式**：淡入淡出。每个 Slide 为 `absolute inset-0`，通过 `opacity-100` / `opacity-0` + `transition-opacity`（`FADE_DURATION_MS = 1200`）实现，禁止硬切。
4. **三幕内容**：
   - **Slide 1**：深色渐变 + 右下微光 + 极细竖线（抽象科技），无品牌、无商品、无价格，默认第一张。
   - **Slide 2**：深红/黑渐变 + 角向线条（ROG 风格）+ 角落弱化 “Republic of Gamers” 文字（opacity 约 6%），建立信任与档次。
   - **Slide 3**：深色渐变 + 紫/蓝光晕 + 抽象 PC 轮廓（PCSilhouetteRGB），成品整机 / RGB 联想，情绪收尾，无参数列表。

所有 Slide 均为 **纯 CSS / 内联 SVG**，无外部图片依赖，可直接运行。

---

## 三、HeroContent 的固定布局方案

1. **层级**：`relative z-10`，始终在 CarouselBackground 与 Overlay 之上，不被轮播遮挡。
2. **布局**：单列左对齐，`max-w-2xl`，在 `max-w-7xl` 容器内左侧排布；右侧留白由轮播背景填充，1920px 下不显空。
3. **内容**：小标题 → 主标题 → 副标题 → 主 CTA + 次 CTA；**文案与 CTA 不随轮播变化**，唯一一套文案。
4. **入场**：`mounted` 后 `opacity-0 translate-y-8` → `opacity-100 translate-y-0`，`transition-all duration-700 ease-out`，轻微动画。
5. **CTA**：主按钮白底黑字 + `hover:scale-[1.02]`；次按钮描边 + `hover:bg-zinc-800/80`，hover 状态明显。

---

## 四、为什么该结构符合高端 PC 官网首屏标准

1. **叙事单一**：首屏只讲一件事——智能装机是核心产品；轮播作为“背景舞台”烘托氛围，不抢主角，不出现多套文案或商品列表。
2. **视觉层级清晰**：固定 HeroContent（文案 + CTA）在安全区，Overlay 保证可读；背景轮播提供情绪与档次感，符合 DigitalStorm CORSA 式“产品发布页”首屏。
3. **三幕剧节奏**：先抽象科技（理解“能帮我装机”）→ 再品牌背书（信任与档次）→ 最后结果想象（得到什么），情绪递进，不做销售堆砌。
4. **无商城感**：无商品列表、无居中小卡片、无浅色网格裸露；深色背景 + 聚光/暗角 + 抽象/品牌/结果三幕，达到“主机品牌官网”级别而非普通商城。
5. **技术约束满足**：轮播自动播放、淡入淡出、HeroContent 固定、CTA 明显、首屏高度 80vh~90vh，禁止项均未触犯。
