# ADR 002: 移动端拖拽交互优化

**状态**: 提案 | **日期**: 2026-08-02

## 上下文

两个拖拽场景在手机上体验不佳:
1. **Tier List (榜单)**: 跨 tier 拖拽角色，compact 模式下 icon 仅 48px
2. **Team Grid (队伍)**: 拖拽排序，手柄仅 28px，TouchSensor 延迟 200ms

## 决策

### 方案 A (P0): 降低延迟 + 增大触摸目标

- TouchSensor 延迟: 200ms → 移动端 80ms，桌面端保持 150ms
- 拖拽手柄: 28px → 44px (iOS HIG 最小触摸目标)
- 通过 `useMediaQuery("(pointer: coarse)")` 检测触屏设备

### 方案 B (P1): 移动端长按菜单替代拖拽

在 compact 模式 + 触屏设备上:
- 长按角色弹出操作菜单: "移动到 S/A/B/C/D tier"
- 点击目标 tier 完成移动
- 保留拖拽作为桌面端主要交互方式

### 方案 C (P2): 震动反馈

- `navigator.vibrate(10)` 在拖拽开始/结束时触发
- 需要用户手势交互后才能生效(浏览器限制)

## 影响

- TierTable.tsx / TeamGrid.tsx / TeamCard.tsx 共 3 个文件需修改
- 新增 `TierTableMobile.tsx` 组件(方案 B)
- 拖拽逻辑不变，感知延迟降低 60%

## 备选方案

- 完全移除拖拽，纯按钮操作: 桌面端体验降级 → 拒绝
- 使用 `react-beautiful-dnd` 替代 `@dnd-kit`: 迁移成本高，@dnd-kit 已满足需求