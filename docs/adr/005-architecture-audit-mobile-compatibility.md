# ADR 005: 架构审计 — 移动端兼容性分析

**状态**: 已审计 | **日期**: 2026-08-02

## 架构审计报告

**模式**: Architecture Audit
**范围**: 全项目 (src/ 目录, ~250 文件)
**审计目标**: 确保移动端优化方案在整体架构上的合理性，兼容 Android 和 iOS

---

## 模块依赖图

```mermaid
graph TD
  subgraph Pages["pages/ — 页面层"]
    Home
    AccountData
    TeamComp
    ArtifactBuilds
    TierList
    Archive
    Account
  end

  subgraph Components["components/ — UI 组件层"]
    layout["layout/ (AppBar, PageLayout, Nav)"]
    domain["account-data/, archive/, artifact-builds/, team-comp/, tier-list/, home/"]
    shared["shared/ (ItemPicker, ArtifactDataHoverCard, ...)"]
    ui["ui/ (dialog, drawer, sheet, responsive-dialog, ...)"]
  end

  subgraph Hooks["hooks/ — 共享 Hooks"]
    useMediaQuery
    useActiveAccount
    useCanonicalTabRoute
    HooksOthers["... (20 hooks)"]
  end

  subgraph Stores["stores/ — 状态管理 (Zustand)"]
    useAccountStore
    useTeamStore
    useTierStore
    useBuildsStore
    StoresOthers["... (20 stores)"]
  end

  subgraph Lib["lib/ — 纯业务逻辑"]
    dmgcalc["dmgcalc/ (伤害计算引擎)"]
    ercalc["ercalc/ (充能计算)"]
    artifact["artifact/ (圣遗物计算)"]
    account["account-data/ (账号数据)"]
    builds["artifact-builds/ (配装)"]
    team["team-comp/ (队伍分析)"]
    LibUtils["utils, search, base64, ..."]
  end

  subgraph Data["data/ — 游戏数据 & i18n"]
    GameData["game/ (JSON 数据文件)"]
    i18n["i18n-ui, i18n-app, i18n-game"]
    Types["types, enums, constants"]
    Resources["gameResources, gameDataLoader"]
  end

  subgraph Cloud["cloud/ — 认证 & 同步"]
    apiClient
    authConfig
    syncClient
    Adapters["adapters/"]
  end

  subgraph Contexts["contexts/ — React Context"]
    ThemeContext
    LanguageContext
    AppSessionContext
  end

  %% 依赖边
  Pages --> Components
  Pages --> Hooks
  Pages --> Stores
  Pages --> Contexts

  Components --> Hooks
  Components --> Stores
  Components --> Contexts
  Components --> Lib
  Components --> Data

  Hooks --> Stores
  Hooks --> Lib
  Hooks --> Data

  Stores --> Lib
  Stores --> Data

  Lib --> Data
  Lib -.->|跨模块| Lib

  Cloud --> Data

  classDef critical fill:#ff6b6b,stroke:#c92a2a,color:#fff
  classDef warning fill:#ffd43b,stroke:#e67700
  classDef clean fill:#51cf66,stroke:#2b8a3e,color:#fff

  class layout critical
  class useMediaQuery critical
  class ui warning
  class shared warning
```

---

## 六项腐烂风险扫描

### R1: 认知过载 — 🟡 Warning

**发现**: 断点体系不统一，开发者在不同组件中使用不同魔数

**症状**: 74 处 `useMediaQuery` 调用，使用了至少 10 种不同的原始断点值 (560, 640, 768, 1000, 1024, 1280, 1850, 559, 649, 1023, 1279px)

**来源**: Fowler — Refactoring (Magic Number)、McConnell — Code Complete (Ch. 12: 基本数据类型)

**后果**: 开发者在不同组件中使用不同断点值，导致：
- 相同屏幕宽度下不同组件表现不一致
- 修改断点策略需要搜索替换 30+ 文件
- 新开发者不知道应该使用哪个断点

**补救**: 创建 `src/lib/breakpoints.ts` 统一管理语义化断点 token，所有组件统一引用

**涉及文件**: `src/hooks/useMediaQuery.ts`, `src/components/layout/AppBar.tsx`, `src/components/tier-list/TierTable.tsx`, `src/components/team-comp/TeamGrid.tsx`, `src/components/ui/responsive-dialog.tsx`, `src/components/shared/ItemPicker.tsx`, `src/components/shared/ArtifactDataHoverCard.tsx`, `src/pages/account-data/CharacterView.tsx`, `src/pages/artifact-builds/CharacterBuildView.tsx`, `src/pages/archive/ArtifactArchiveView.tsx`, 等 30+ 文件

---

### R2: 依赖紊乱 — 🟡 Warning

**发现**: 
1. `lib/` 内部模块存在跨模块引用 (`lib/artifact-builds` → `lib/dmgcalc`, `lib/artifact`)
2. 部分组件直接引用 stores 而非 hooks 层

**症状**: 
- `lib/artifact-builds/auto-tune/pipeline.ts` 直接引用 `lib/dmgcalc/core/teamBuild`
- `lib/artifact-builds/auto-tune/autoTune.ts` 引用 `lib/team-comp/generator/constrainedGreedy`
- 组件如 `TeamGrid.tsx` 直接引用 `stores/useFreezeStore`、`stores/useSessionNavStore`

**来源**: Martin — Clean Architecture (依赖倒置原则)、Ousterhout — A Philosophy of Software Design (信息隐藏)

**后果**: `lib/dmgcalc` 的变更可能影响 `lib/artifact-builds`，造成非预期的级联变化

**补救**: 
- `lib/dmgcalc` 暴露稳定的接口，`lib/artifact-builds` 通过接口而非内部实现引用
- 短期：接受现状，因为这是领域驱动的合理耦合（伤害计算是配装优化的基础）
- 长期：考虑将 `lib/dmgcalc` 的部分接口抽象为独立包

**关键文件**: `src/lib/dmgcalc/`, `src/lib/artifact-builds/`, `src/lib/team-comp/`

---

### R3: 领域模型失真 — 🟢 Suggestion

**发现**: 整体领域模型清晰，但 `lib/account-data/` 模块过大（15+ 文件，4 个子目录）

**症状**: 
- `lib/account-data/` 包含 import、manager、triage 三个子域，耦合在同一模块中
- `lib/account-data/types.ts` 定义了多种跨子域的类型

**来源**: Evans — Domain-Driven Design (有界上下文)

**后果**: 修改 triage 逻辑可能需要理解 import 和 manager 的细节

**补救**: 如果未来 account-data 逻辑继续增长，考虑将 `manager/` 和 `triage/` 提升为独立模块

**关键文件**: `src/lib/account-data/`

---

### R4: 知识重复 — 🔴 Critical

**发现**: 断点值在 30+ 组件中重复声明，没有任何统一管理

**症状**: 10 个不同的原始断点值分散在 30+ 文件中，相同的概念（如"桌面端"）在不同组件中对应不同断点值（768px / 1000px / 1024px）

**来源**: Hunt & Thomas — The Pragmatic Programmer (DRY 原则)、Ousterhout — A Philosophy of Software Design (信息泄露)

**后果**: 
- 修改一个断点需要搜索替换 30+ 文件
- 不同页面在相同屏幕宽度下行为不一致
- 移动端优化工作量大且容易遗漏

**补救**: 创建 `src/lib/breakpoints.ts` 统一管理断点 token，搭配 `tailwind.config.ts` 定义 Tailwind 断点

**涉及文件**: 全局 30+ 文件

---

### R5: 意外复杂度 — 🟢 Suggestion

**发现**: `ResponsiveDialog` 组件已经实现了桌面 Dialog + 移动端 Drawer 的自动切换模式，但未在所有适用场景中推广使用

**症状**: 
- `ItemPicker.tsx` 使用 `useMediaQuery("(min-width: 768px)")` 自行判断移动端，而非复用统一模式
- 部分 Dialog 使用场景没有 Drawer 回退

**来源**: Ousterhout — A Philosophy of Software Design (深度模块)

**后果**: 移动端用户在不同页面体验不一致

**补救**: 推广 `ResponsiveDialog` 模式，在 `ItemPicker` 等组件中复用

**关键文件**: `src/components/ui/responsive-dialog.tsx`, `src/components/shared/ItemPicker.tsx`

---

### R6: 变更传播 — 🔴 Critical

**发现**: 以下变更影响范围过大：

1. **断点策略变更**: 影响 30+ 文件，74 处调用点
2. **Safe-area 适配**: 需要修改 `index.css`、`App.tsx`、`drawer.tsx`、`sheet.tsx`、`PageLayout.tsx`
3. **导航结构调整**: 影响 `AppBar.tsx`、`appNavigation.tsx`、`PageLayout.tsx`、`App.tsx`

**来源**: Brooks — The Mythical Man-Month (沟通开销)、Fowler — Refactoring (Shotgun Surgery)

**后果**: 
- 实施移动端优化需要协调多个模块的同步修改
- 容易遗漏某些调用点导致适配不一致

**补救**: 
- 断点 token 化后，变更传播从 30+ 文件降为 1 个文件（`breakpoints.ts`）
- 导航抽离为独立配置后，变更只需修改 `appNavigation.tsx`

---

## 测试性接缝评估 (Step 5)

**整体评估**: 🟡 Warning

积极发现:
- `lib/` 目录下的纯函数具有天然的可测试性，依赖注入点清晰
- Zustand stores 通过 `use*Store` hooks 引用，可替换为 mock stores
- `data/` 层是纯数据，不依赖外部环境

需关注:
- 组件层直接依赖 React Context (`LanguageContext`, `ThemeContext`, `AppSessionContext`)，测试时需要 Provider 包装
- `cloud/` 层的 API 客户端未提供测试接缝接口（无法直接替换为 mock adapter）
- 部分组件内部使用了 `useMediaQuery`，测试时难以模拟屏幕尺寸

**补救**: 为 `useMediaQuery` 提供测试辅助函数，允许在测试中注入 mock 媒体查询结果

---

## Conway's Law 检查 (Step 6)

**状态**: 不适用 — 单团队项目

**说明**: 当前项目由单一团队维护，模块结构主要反映领域划分而非组织架构。无跨团队协调问题。

---

## 移动端兼容性专项分析

### Android 兼容性

| 问题 | 严重程度 | 影响 |
|------|----------|------|
| 触摸目标 < 44px 的拖拽手柄 | 🔴 Critical | 用户难以精确操作 |
| TouchSensor 延迟 200ms | 🟡 Warning | 拖拽响应迟钝 |
| 无 `-webkit-tap-highlight-color` | 🟢 Suggestion | 点击高亮闪烁 |
| 无 `touch-action: manipulation` | 🟢 Suggestion | 双指缩放可能触发页面缩放 |

### iOS 兼容性

| 问题 | 严重程度 | 影响 |
|------|----------|------|
| 无 `safe-area-inset-*` 适配 | 🔴 Critical | 底部导航被 Home Indicator 遮挡 |
| 无 `safe-area-inset-top` 适配 | 🟡 Warning | 顶部内容被 Dynamic Island 遮挡 |
| 底部导航栏无 `pb-safe` | 🔴 Critical | Drawer/Sheet 内容被遮挡 |

### 跨平台架构问题

| 问题 | 严重程度 | 影响范围 |
|------|----------|----------|
| 断点体系碎片化 | 🔴 Critical | 全局 30+ 文件 |
| 导航在移动端不可见 | 🔴 Critical | 所有内页 |
| 拖拽交互未优化 | 🟡 Warning | TierList, TeamComp |
| 响应式组件未统一 | 🟡 Warning | ItemPicker 等 |

---

## 健康评分

| 维度 | 评分 | 说明 |
|------|------|------|
| 架构完整性 | 🟡 7/10 | 分层清晰，但断点体系碎片化严重 |
| 移动端适配 | 🔴 4/10 | 缺少 safe-area、触摸优化、底部导航 |
| 可测试性 | 🟡 7/10 | 纯函数层优秀，UI 层需改进 |
| 变更弹性 | 🟡 6/10 | 断点 token 化后大幅改善 |
| 认知负载 | 🟡 7/10 | 断点魔数增加认知负担 |

**综合评分**: 🟡 6.2/10

---

## 实施建议

### 优先级 P0 (安全 & 兼容性)
1. 统一断点体系 → 解决 R1/R4/R6 三重复合风险
2. iOS safe-area 适配 → 解决 iPhone 兼容性问题
3. 全局触摸优化 CSS → 解决 Android 触摸体验

### 优先级 P1 (用户体验)
4. 移动端底部导航栏 → 解决导航可见性问题
5. TouchSensor 延迟优化 → 解决拖拽响应问题
6. 拖拽手柄增大 → 解决触摸目标问题

### 优先级 P2 (一致性)
7. 推广 ResponsiveDialog 模式 → 解决移动端 Drawer 一致性
8. TierTable 移动端编辑模式 → 解决触屏拖拽替代方案

---

## 参考

- ADR 001: 移动端优先响应式断点体系
- ADR 002: 移动端拖拽交互优化
- ADR 003: 移动端底部导航栏
- ADR 004: iOS Safe Area 适配
- mobile-optimization-plan.md: 逐页面优化方案