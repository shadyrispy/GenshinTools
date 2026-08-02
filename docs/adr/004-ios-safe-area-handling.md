# ADR 004: iOS Safe Area 适配

**状态**: 提案 | **日期**: 2026-08-02

## 上下文

在 iPhone 刘海屏机型上:
- 底部 Home Indicator 区域可能遮挡底部导航栏
- 顶部 Dynamic Island 区域可能遮挡状态栏内容
- 当前使用 `h-dvh` 但未处理 `env(safe-area-inset-*)`

## 决策

1. 全局 CSS 添加 safe-area 变量:
```css
:root {
  --safe-area-top: env(safe-area-inset-top, 0px);
  --safe-area-bottom: env(safe-area-inset-bottom, 0px);
}
```

2. 底部导航栏使用 `pb-safe`:
```tsx
className="pb-[env(safe-area-inset-bottom,0px)]"
```

3. 所有 Drawer/Sheet 内容区添加 `safe-area-bottom` 类

4. 在 `index.css` 中定义 `.safe-area-bottom` / `.safe-area-top` 工具类

## 影响

- 修改: `src/index.css` 新增 safe-area 工具类
- 修改: `src/components/ui/drawer.tsx` 内容区增加 safe-area padding
- 修改: `src/components/ui/sheet.tsx` 内容区增加 safe-area padding
- 修改: 底部导航栏组件

## 备选方案

- 忽略 safe-area: 部分机型 UI 被遮挡 → 拒绝
- 使用 `constant()` 回退: iOS 11 已弃用，仅需 `env()`