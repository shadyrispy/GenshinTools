# 移动端优化开发任务

> 参考: ADR 001 (断点体系), ADR 002 (拖拽优化), ADR 003 (底部导航), ADR 004 (Safe Area), ADR 005 (架构审计)

## Phase 0: 基础设施 (P0, 预估 3-4 天)

### Task 0.1: 统一断点体系
- [ ] 创建 `src/lib/breakpoints.ts` 语义化断点 token
- [ ] 更新 `tailwind.config.ts` 添加语义化断点
- [ ] 迁移所有 `useMediaQuery` 调用点(74 处, 30+ 文件)使用 token
- **文件**: `src/lib/breakpoints.ts`(新), `tailwind.config.ts`, `src/hooks/useMediaQuery.ts`, 以及 30+ 组件/页面文件

### Task 0.2: iOS safe-area 适配
- [ ] `index.css` 添加 `.safe-area-bottom` / `.safe-area-top` 工具类
- [ ] `App.tsx` 主容器添加 safe-area padding
- [ ] `drawer.tsx` 内容区添加 `safe-area-bottom`
- [ ] `sheet.tsx` 内容区添加 `safe-area-bottom`
- **文件**: `src/index.css`, `src/App.tsx`, `src/components/ui/drawer.tsx`, `src/components/ui/sheet.tsx`

### Task 0.3: 全局触摸优化
- [ ] `index.css` 添加 `-webkit-tap-highlight-color` 和 `touch-action`
- [ ] 确保所有可点击元素最小触摸目标 44px
- **文件**: `src/index.css`

### Task 0.4: 推广 ResponsiveDialog 模式 (P1, 架构审计 R5 修复)
- [ ] `ItemPicker.tsx` 改用 ResponsiveDialog 替代手动 useMediaQuery 判断
- [ ] 审计所有 Dialog 使用场景，确保移动端有 Drawer 回退
- **文件**: `src/components/shared/ItemPicker.tsx`, `src/components/ui/responsive-dialog.tsx`

### Task 0.5: useMediaQuery 测试辅助函数 (P2, 架构审计 Step 5 修复)
- [ ] 创建 `src/hooks/useMediaQuery.test.ts` 测试辅助
- [ ] 提供 mock 媒体查询注入能力
- **文件**: `src/hooks/useMediaQuery.ts`(修改), `src/hooks/useMediaQuery.test.ts`(新)

## Phase 1: 导航 (P0, 预估 2-3 天)

### Task 1.1: 移动端底部导航栏
- [ ] 创建 `MobileBottomNav.tsx` 组件
- [ ] 集成到 `PageLayout.tsx`
- [ ] `App.tsx` 主容器增加底部 padding
- **文件**: `src/components/layout/MobileBottomNav.tsx`(新), `src/components/layout/PageLayout.tsx`, `src/App.tsx`

### Task 1.2: 移动端 Tab 导航
- [ ] 创建 `MobileTabBar.tsx` 通用组件
- [ ] 集成到 AccountData, TeamComp, ArtifactBuilds, TierList, Archive 五个页面
- **文件**: `src/components/layout/MobileTabBar.tsx`(新), 5 个页面 shell 组件

## Phase 2: 拖拽优化 (P0-P1, 预估 2-3 天)

### Task 2.1: TouchSensor 延迟优化 (P0)
- [ ] TierTable.tsx: 添加 `useMediaQuery` 检测移动端，动态调整延迟
- [ ] TeamGrid.tsx: 同步调整 TouchSensor 延迟
- **文件**: `src/components/tier-list/TierTable.tsx`, `src/components/team-comp/TeamGrid.tsx`

### Task 2.2: 拖拽手柄增大 (P0)
- [ ] TeamCard.tsx: 拖拽手柄从 28px 增大到 44px
- **文件**: `src/components/team-comp/TeamCard.tsx`

### Task 2.3: TierTable 移动端编辑模式 (P1)
- [ ] 创建 `TierTableMobile.tsx`: 长按+菜单替代拖拽
- [ ] 在 `TierTable.tsx` 中根据 `pointer: coarse` 媒体查询路由
- **文件**: `src/components/tier-list/TierTableMobile.tsx`(新), `src/components/tier-list/TierTable.tsx`

## Phase 3: 页面细节优化 (P1-P2, 预估 3-5 天)

### Task 3.1: Filters 表格横向滚动 (P1)
- [ ] 添加 `overflow-x-auto` 容器 + 滑动指示器
- **文件**: `src/pages/artifact-builds/ArtifactBuildsView.tsx`

### Task 3.2: ItemPicker Drawer 模式 (P1)
- [ ] 移动端 `< 768px` 时使用 Drawer 替代 Popover/Dialog
- **文件**: `src/components/shared/ItemPicker.tsx`

### Task 3.3: 角色卡片网格响应式 (P2)
- [ ] Account Data 角色网格: `grid-cols-2 sm:grid-cols-3`
- **文件**: `src/pages/account-data/CharacterView.tsx`

### Task 3.4: 首页 Hero 压缩 (P2)
- [ ] 移动端 `< 768px` 时折叠 hero 为紧凑横幅
- **文件**: `src/pages/Home.tsx`

### Task 3.5: 队伍卡片网格响应式 (P2)
- [ ] 卡片宽度: `w-full max-w-[320px]` 替代固定 284px
- **文件**: `src/components/team-comp/TeamGrid.tsx`

## 总工作量预估

| Phase | 任务数 | 预估天数 | 文件改动 |
|-------|--------|----------|----------|
| Phase 0: 基础设施 | 5 | 3-4 | 30+ 文件 (断点迁移量大) |
| Phase 1: 导航 | 2 | 2-3 | 2 新建 + 6 修改 |
| Phase 2: 拖拽优化 | 3 | 2-3 | 1 新建 + 3 修改 |
| Phase 3: 页面细节 | 5 | 3-5 | 5-6 文件 |
| **合计** | **15** | **10-15** | **~40 文件** |