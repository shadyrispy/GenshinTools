# GGArtifact 移动端优化方案

> 基于 `ggartifact.com` 前端分析 + 源码审计，逐页面梳理移动端缺口并给出优化方案。
> 源码仓库: https://github.com/Anyrainel/GenshinTools (当前 fork)

---

## 1. 全局架构问题

### 1.1 断点体系凌乱，缺少统一规划

当前断点分布:

| 断点 | 用途 | 文件 |
|------|------|------|
| `< 560px` | TierTable compact 模式 | `TierTable.tsx` |
| `< 640px` | ActionBar 折叠判定 | `AppBar.tsx` |
| `< 768px` | Tabs 隐藏 / Drawer 切换 | `AppBar.tsx`, `responsive-dialog.tsx` |
| `< 1000px` | TierTable tablet 模式 | `TierTable.tsx` |
| `< 1024px` (lg) | SidebarLayout 切换 Sheet | `SidebarLayout.tsx` |
| `< 1280px` (xl) | 桌面导航链接隐藏 | `AppBar.tsx` |
| `>= 1280px` (xl) | 桌面导航链接显示 | `AppBar.tsx` |
| `>= 1850px` | 宽屏 icon size 放大 | `TierTable.tsx` |

**问题**: 6 个不同断点分散在 5+ 组件中，无统一 token 管理。

**方案**: 抽取 `tailwind.config.ts` 中定义语义化断点 token:

```typescript
// tailwind 预设断点
screens: {
  'touch': '0px',     // 手机默认
  'phablet': '480px', // 大屏手机
  'tablet': '768px',  // 平板
  'laptop': '1024px', // 小桌面
  'desktop': '1280px', // 大桌面
}
```

组件中统一使用语义化命名，避免魔数。

### 1.2 缺少 iOS safe-area 适配

`<main>` 容器使用 `h-dvh` 但未处理 `safe-area-inset-*`。

**问题**: 在 iPhone 刘海屏 / 底部 Home Indicator 区域，内容可能被遮挡。

**方案**: 在 `index.css` 和 `App.tsx` 的容器上添加:

```css
/* index.css */
@supports (padding: env(safe-area-inset-bottom)) {
  .safe-area-bottom {
    padding-bottom: env(safe-area-inset-bottom);
  }
  .safe-area-top {
    padding-top: env(safe-area-inset-top);
  }
}
```

### 1.3 缺少 viewport 触摸优化

```
/* index.css - 需要添加 */
html {
  -webkit-tap-highlight-color: transparent;
  touch-action: manipulation;
}
```

### 1.4 拖拽操作 TouchSensor 延迟过高

`TouchSensor` 配置:
```typescript
useSensor(TouchSensor, {
  activationConstraint: { delay: 200, tolerance: 5 }
})
```

**问题**: 200ms 延迟在手机上感觉明显卡顿，用户期望立即响应。

**方案**: 降低到 100ms，同时增加 tolerance 避免误触:
```typescript
useSensor(TouchSensor, {
  activationConstraint: { delay: 100, tolerance: 8 }
})
```

---

## 2. 逐页面优化

### 2.1 首页 Home (`/`)

| 问题 | 严重度 | 方案 |
|------|--------|------|
| 桌面端风格的 hero 区域在 390px 手机上占据 2/3 屏，实际内容需要滚动很多 | 高 | 折叠 hero 为更紧凑的横幅，或使用垂直排列的卡片堆叠 |
| "Find a tool" 网格在手机上显示为单列，但每个卡片内文字过多 | 中 | 减少卡片 padding，使用更紧凑的文字摘要 |
| 导航栏 6 个链接在手机上全部显示为汉堡菜单，缺少底部导航 | 中 | 添加底部 Tab Bar (5 个主入口)，使用 `h-16 pb-safe` |
| 更新日志(What's New)弹窗在手机上遮罩不完整 | 低 | 确认使用 `ResponsiveDialog` 转为 Drawer |

**优化方案**:
- 添加移动端底部导航栏 `MobileBottomNav` 组件
- Hero 区域在 `< 768px` 时使用 `flex-col` 垂直布局，减少高度
- "Find a tool" 网格在 `< 480px` 时使用 `grid-cols-1`，`< 768px` 时使用 `grid-cols-2`

### 2.2 账号数据 Account Data (`/account-data`)

| 问题 | 严重度 | 方案 |
|------|--------|------|
| Tab 导航在手机上隐藏，用户无法快速切换子页面 | 高 | 添加移动端 `TabBar` 水平滚动条 (`overflow-x-auto scrollbar-none`) |
| 角色卡片网格在手机上间距过大 | 中 | 减小 `gap` 和 `padding`，使用 `touch` 断点下的紧凑模式 |
| Sidebar 筛选器在手机上通过 Sheet 打开，但 Sheet 内容过长 | 中 | 对 Sheet 内容分组，使用手风琴折叠 |
| 角色详情轮的左右滑动按钮在手机上太小 | 中 | 增大触摸目标到至少 44px |

**优化方案**:
- 移动端 Tab 使用 `overflow-x-auto` + `scrollbar-none` 水平滚动标签
- 角色卡片网格: `grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5`
- 筛选 Sheet 内容使用 `Accordion` 组件分组

### 2.3 配装 Builds (`/artifact-filter`)

| 问题 | 严重度 | 方案 |
|------|--------|------|
| Configure 页角色列表搜索框在手机上可以，但点击角色后弹窗不适合移动 | 中 | 确认弹窗使用 `ResponsiveDialog` 转为 Drawer |
| Filters 页(Compute Filters)结果表格在手机上无法横向滚动 | 高 | 添加 `overflow-x-auto` 和 `min-w-[600px]` 内部容器 + 横向滚动提示 |
| AutoTune 页权重滑块在手机上难以微调 | 中 | 滑块触摸区域增大到 44px 高度，使用 `step` 细化 |

**优化方案**:
- 所有表格类视图在移动端添加横向滚动容器 + 滑动指示器
- 滑块组件触摸区域增大: `h-11` + `touch-action: none`

### 2.4 队伍伤害 Team DMG (`/team-comp`)

| 问题 | 严重度 | 方案 |
|------|--------|------|
| **拖拽排序在手机上体验差** - 拖拽手柄太小(28px)，200ms 延迟 | **高** | 见下方详细方案 |
| Damage 页队伍卡片网格在手机上为单列，但卡片宽度 284px 在 390px 手机上溢出 | 中 | 使用 `w-full` + `max-w-[320px]` 替代固定宽度 |
| 角色选择器(ItemPicker)在手机上使用 Popover 不合适 | 中 | 小于 768px 时使用 Drawer 替代 Popover |
| Weapon Choice 页对比表格列太多 | 高 | 水平滚动 + 粘性首列 |

**拖拽排序优化方案**:

当前:
```typescript
// TeamGrid.tsx
useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 5 } })
```

优化:
```typescript
// 1. 移动端使用更短的延迟
const isMobile = useMediaQuery("(max-width: 768px)");
const sensors = useSensors(
  useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
  useSensor(TouchSensor, {
    activationConstraint: { delay: isMobile ? 80 : 200, tolerance: 8 }
  }),
  useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
);
```

```typescript
// 2. 拖拽手柄增大触摸目标
// TeamCard.tsx - 当前
className="text-muted-foreground w-4 xl:w-5 shrink-0 flex items-center justify-center cursor-grab active:cursor-grabbing touch-none"
// 改为
className="text-muted-foreground w-8 h-8 shrink-0 flex items-center justify-center cursor-grab active:cursor-grabbing touch-none rounded-lg hover:bg-accent/20"
```

```typescript
// 3. 添加拖拽震动反馈(可选)
// 在 handleDragStart 中
if (navigator.vibrate) navigator.vibrate(10);
```

### 2.5 榜单 Tier List (`/tier-list`)

| 问题 | 严重度 | 方案 |
|------|--------|------|
| **拖拽排序在手机上体验差** - 小屏幕内拖拽跨行困难 | **高** | 见下方详细方案 |
| 角色/武器/圣遗物三 tab 在手机上隐藏，需点击汉堡菜单 | 中 | 使用水平滚动 Tab |
| Customize 弹窗在手机上内容过多 | 中 | 使用 Drawer + 分步表单 |
| Tier 表格在 compact 模式下 icon 太小(sm=48px) | 中 | 增大到 md=56px |

**Tier 拖拽优化方案**:

当前:
```typescript
// TierTable.tsx
const layoutMode: LayoutMode = isDesktop ? "desktop" : isTablet ? "tablet" : "compact";
```

问题: `compact` 模式下所有角色 icon 挤在小屏内，拖拽时 DragOverlay 预览太小，且跨 tier 拖拽需要精确操作。

方案:
1. 在 compact 模式下增加"编辑模式"切换开关，进入编辑模式后 icon 放大
2. 或使用 `长按 + 菜单` 替代拖拽:
   - 长按角色弹出操作菜单: "移动到 S/A/B/C tier"
   - 点击目标 tier 完成移动
3. 保留拖拽作为辅助方式，添加 `pointer: coarse` 媒体查询检测触屏设备

```typescript
// 新增: 触屏设备检测
const isTouchDevice = useMediaQuery("(pointer: coarse)");

// 在 compact + touch 模式下使用菜单替代拖拽
if (layoutMode === "compact" && isTouchDevice) {
  return <TierTableMobile items={items} ... />;
}
```

### 2.6 图鉴 Archive (`/archive`)

| 问题 | 严重度 | 方案 |
|------|--------|------|
| 角色列表在手机上搜索框位置合理，但筛选器在手机上无响应式 | 中 | 确保筛选器使用 `SidebarLayout` 的 Sheet 模式 |
| 武器/圣遗物列表网格在手机上间距过大 | 低 | 使用 `grid-cols-2 sm:grid-cols-3` |
| 角色详情弹窗在手机上使用 Dialog 而非 Drawer | 中 | 确认使用 `ResponsiveDialog` |
| BOSS 列表的日程表在手机上横向滚动困难 | 中 | 简化日程表为列表视图 |

### 2.7 账号 Account (`/account`)

| 问题 | 严重度 | 方案 |
|------|--------|------|
| 云备份页面表格在手机上展示困难 | 中 | 卡片式布局替代表格 |
| 登录弹窗在手机上可能被缩放 | 低 | 确认 Logto 弹窗在移动端表现 |

---

## 3. 跨页面组件优化

### 3.1 底部导航栏 (新增)

所有非首页页面添加底部导航栏:

```tsx
// src/components/layout/MobileBottomNav.tsx
const NAV_ITEMS = [
  { href: "/account-data", icon: Users, label: "账号" },
  { href: "/team-comp", icon: Swords, label: "队伍" },
  { href: "/artifact-filter", icon: Filter, label: "配装" },
  { href: "/tier-list", icon: Crown, label: "榜单" },
  { href: "/archive", icon: Book, label: "图鉴" },
];
```

仅在 `md:hidden` 时显示，固定在底部，带 `safe-area-inset-bottom`。

### 3.2 移动端 Tab 导航

为所有多 Tab 页面添加移动端可滚动的 Tab 栏:

```tsx
// 通用 MobileTabBar 组件
<div className="md:hidden overflow-x-auto scrollbar-none -mx-4 px-4">
  <div className="flex gap-1 min-w-0">
    {tabs.map(tab => (
      <button key={tab.value} className="whitespace-nowrap px-3 py-2 ...">
        {tab.label}
      </button>
    ))}
  </div>
</div>
```

### 3.3 ItemPicker 移动端适配

当前: 使用 Popover(桌面) 或 Dialog。
优化: `< 768px` 时使用 Drawer(底部弹出)，内容区域限制 `max-h-[60vh]`。

### 3.4 全局触摸优化

```css
/* index.css 添加 */
* {
  -webkit-tap-highlight-color: transparent;
}

/* 所有可点击元素增大触摸目标 */
button, a, [role="button"] {
  min-height: 44px; /* iOS HIG 建议 */
}
```

---

## 4. 拖拽操作专项优化

### 4.1 当前拖拽场景

| 场景 | 组件 | 拖拽类型 | 当前问题 |
|------|------|----------|----------|
| 榜单排序 | TierTable | 跨容器拖拽 | compact 模式下 icon 太小，200ms 延迟 |
| 队伍排序 | TeamGrid | 同容器排序 | 拖拽手柄 28px 太小 |

### 4.2 优化方案对比

| 方案 | 复杂度 | 效果 | 推荐 |
|------|--------|------|------|
| A. 降低 TouchSensor 延迟 + 增大手柄 | 低 | 改善明显 | ✅ 立即执行 |
| B. 长按菜单替代拖拽(compact+touch) | 中 | 最佳体验 | ✅ 二期执行 |
| C. 添加震动反馈 | 低 | 辅助效果 | 可选 |
| D. 使用 `useDraggable` 替代 `useSortable` | 高 | 灵活度更高 | 不推荐 |

### 4.3 优先级建议

1. **P0** (立即执行): 降低 TouchSensor 延迟到 80ms，增大拖拽手柄到 44px
2. **P0**: 为 TierTable 添加移动端"编辑模式"
3. **P1**: TeamGrid 长按 + 菜单排序
4. **P2**: 震动反馈、拖拽动画优化

---

## 5. 实施优先级

| 优先级 | 页面/组件 | 改动量 | 影响 |
|--------|-----------|--------|------|
| P0 | 全局 TouchSensor 优化 | 2 文件 | 所有拖拽体验 |
| P0 | 移动端底部导航 | 新增组件 | 全站导航 |
| P0 | iOS safe-area 适配 | 2 文件 | 全站布局 |
| P1 | TierTable 移动端编辑模式 | 1 文件 | 榜单页 |
| P1 | 移动端 Tab 导航 | 新增组件 + 5 页面 | 多 Tab 页面 |
| P1 | ItemPicker Drawer 模式 | 1 文件 | 角色选择 |
| P1 | 表格横向滚动 | 3 文件 | Filters/Weapon/BOSS |
| P2 | 队伍卡片网格响应式 | 1 文件 | Team Comp |
| P2 | 首页 Hero 压缩 | 1 文件 | Home |
| P2 | 角色详情轮触摸目标 | 1 文件 | Account Data |

---

## 6. 关键源代码位置

| 文件 | 相关功能 |
|------|----------|
| `src/components/layout/AppBar.tsx` | 导航栏、汉堡菜单、Tab 折叠 |
| `src/components/layout/SidebarLayout.tsx` | 响应式侧边栏/Sheet |
| `src/components/tier-list/TierTable.tsx` | 榜单拖拽、TouchSensor |
| `src/components/tier-list/TierLayout.tsx` | 榜单响应式布局 |
| `src/components/team-comp/TeamGrid.tsx` | 队伍拖拽排序 |
| `src/components/team-comp/TeamCard.tsx` | 拖拽手柄 |
| `src/components/ui/responsive-dialog.tsx` | Dialog/Drawer 切换 |
| `src/components/ui/drawer.tsx` | Vaul Drawer |
| `src/components/ui/sheet.tsx` | Sheet 侧边栏 |
| `src/hooks/useMediaQuery.ts` | 媒体查询 Hook |
| `src/App.tsx` | 路由布局、容器 |
| `src/index.css` | 全局样式、CSS 变量 |
| `src/components/shared/ItemIcon.tsx` | 图标尺寸配置 |
| `src/components/shared/ItemPicker.tsx` | 角色选择器 |