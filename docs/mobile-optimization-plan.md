# GGArtifact 移动端优化方案

> 基于 `ggartifact.com` 前端分析 + 源码审计，逐页面梳理移动端缺口并给出优化方案。
> 源码仓库: https://github.com/Anyrainel/GenshinTools
> 架构审计: 参考 `docs/adr/005-architecture-audit-mobile-compatibility.md` (综合健康评分 6.2/10)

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

**问题**: 6 个不同断点分散在 5+ 组件中，无统一 token 管理。架构审计报告确认全项目有 74 处 `useMediaQuery` 调用，使用至少 10 种不同原始断点值(560/640/768/1000/1024/1280/1850/559/649/1023/1279px)，诊断为本项目最严重的架构腐烂风险(R4: 知识重复/DRY 违反)。

**方案**: 创建 `src/lib/breakpoints.ts` 统一管理断点 token:

```typescript
export const breakpoints = {
  touch: "(min-width: 0px)",
  phablet: "(min-width: 480px)",
  tablet: "(min-width: 768px)",
  laptop: "(min-width: 1024px)",
  desktop: "(min-width: 1280px)",
} as const;
```

组件中统一使用 `useMediaQuery(breakpoints.tablet)` 而非魔数字符串。

### 1.2 缺少 iOS safe-area 适配

`<main>` 容器使用 `h-dvh` 但未处理 `safe-area-inset-*`。

**问题**: 在 iPhone 刘海屏 / 底部 Home Indicator 区域，内容可能被遮挡。

**方案**: 在 `index.css` 和 `App.tsx` 的容器上添加:

```css
/* index.css */
@supports (padding: env(safe-area-inset-bottom)) {
  .safe-area-bottom { padding-bottom: env(safe-area-inset-bottom); }
  .safe-area-top { padding-top: env(safe-area-inset-top); }
}
```

### 1.3 缺少 viewport 触摸优化

```css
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

**方案**: 移动端 80ms，桌面端保持 150ms:
```typescript
const isMobile = useMediaQuery("(max-width: 768px)");
useSensor(TouchSensor, {
  activationConstraint: { delay: isMobile ? 80 : 150, tolerance: 8 }
})
```

---

## 2. 逐页面优化

### 2.1 首页 Home (`/`)

| 问题 | 严重度 | 方案 |
|------|--------|------|
| Hero 区域在 390px 手机上占据 2/3 屏 | 高 | 折叠 hero 为紧凑横幅，垂直排列卡片堆叠 |
| "Find a tool" 网格在手机单列文字过多 | 中 | 减少 padding，紧凑文字摘要 |
| 缺少底部导航 | 中 | 新增 MobileBottomNav 组件 |
| 更新日志弹窗遮罩不完整 | 低 | 确认使用 ResponsiveDialog 转为 Drawer |

### 2.2 账号数据 Account Data (`/account-data`)

| 问题 | 严重度 | 方案 |
|------|--------|------|
| Tab 导航在手机上隐藏，无法快速切换 | 高 | 移动端水平滚动 Tab (`overflow-x-auto scrollbar-none`) |
| 角色卡片网格间距过大 | 中 | `gap-2` + `grid-cols-2 sm:grid-cols-3` |
| Sidebar 筛选 Sheet 内容过长 | 中 | 使用 Accordion 分组折叠 |
| 角色详情轮播左右按钮触摸目标太小 | 中 | 增大到至少 44px |

### 2.3 配装 Builds (`/artifact-filter`)

| 问题 | 严重度 | 方案 |
|------|--------|------|
| Filters 页结果表格无法横向滚动 | 高 | `overflow-x-auto` + 滑动指示器 |
| AutoTune 页滑块难以微调 | 中 | 触摸区域增大到 44px 高度 |

### 2.4 队伍伤害 Team DMG (`/team-comp`)

| 问题 | 严重度 | 方案 |
|------|--------|------|
| 拖拽排序手柄太小(28px)，200ms 延迟 | 高 | 手柄 44px + 延迟 80ms |
| 卡片宽度 284px 在 390px 手机上溢出 | 中 | `w-full max-w-[320px]` |
| ItemPicker 在手机上使用 Popover 不合适 | 中 | 移动端 Drawer 替代 Popover |
| Weapon Choice 对比表格列太多 | 高 | 水平滚动 + 粘性首列 |

### 2.5 榜单 Tier List (`/tier-list`)

| 问题 | 严重度 | 方案 |
|------|--------|------|
| 拖拽跨 tier 在手机上困难 | 高 | 增加编辑模式，长按+菜单替代拖拽 |
| Tab 在手机上隐藏 | 中 | 水平滚动 Tab |
| Customize 弹窗内容过多 | 中 | Drawer + 分步表单 |
| Compact 模式 icon 太小(48px) | 中 | 增大到 56px(md) |

### 2.6 图鉴 Archive (`/archive`)

| 问题 | 严重度 | 方案 |
|------|--------|------|
| 筛选器无响应式 | 中 | 确保使用 SidebarLayout Sheet 模式 |
| BOSS 日程表横向滚动困难 | 中 | 简化为列表视图 |

### 2.7 账号 Account (`/account`)

| 问题 | 严重度 | 方案 |
|------|--------|------|
| 云备份表格展示困难 | 中 | 卡片式布局替代表格 |

---

## 3. 跨页面组件优化

### 3.1 底部导航栏 (新增)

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

### 3.2 移动端 Tab 导航

```tsx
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

当前: Popover(桌面) 或 Dialog。优化: `< 768px` 时 Drawer，内容区域 `max-h-[60vh]`。

### 3.4 全局触摸优化

```css
* { -webkit-tap-highlight-color: transparent; }
button, a, [role="button"] { min-height: 44px; }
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
| A. 降低 TouchSensor 延迟 + 增大手柄 | 低 | 改善明显 | ✅ P0 立即执行 |
| B. 长按菜单替代拖拽(compact+touch) | 中 | 最佳体验 | ✅ P1 二期执行 |
| C. 添加震动反馈 | 低 | 辅助效果 | 可选 P2 |

### 4.3 优先级建议

1. **P0**: 降低 TouchSensor 延迟到 80ms，增大拖拽手柄到 44px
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