# ADR 003: 移动端底部导航栏

**状态**: 提案 | **日期**: 2026-08-02

## 上下文

当前移动端仅通过汉堡菜单访问导航，无底部 Tab Bar。用户需要:
- 点击汉堡 → 菜单滑出 → 点击目标链接，至少 2 步操作
- 在手机上一只手操作困难

## 决策

在 `< 768px`(tablet) 屏幕宽度下添加底部固定导航栏:

```
[账号] [队伍] [配装] [榜单] [图鉴]
```

- 使用 `md:hidden` 控制显示
- 固定底部 `fixed bottom-0`，带 `safe-area-inset-bottom`
- 图标 + 标签(短文本) 布局
- 当前页面高亮
- 仅在非首页显示(首页已有完整导航)

## 影响

- 新增: `src/components/layout/MobileBottomNav.tsx`
- 修改: `src/components/layout/PageLayout.tsx` 集成底部导航 + 底部 padding
- 修改: `src/App.tsx` 布局容器增加 `pb-16` 以避免底部导航遮挡内容
- 所有页面自动受益，无需逐页修改

## 备选方案

- 使用浮动操作按钮(FAB)展开菜单: 发现成本高 → 拒绝
- 使用顶部 Tab Bar: 单手操作困难 → 拒绝