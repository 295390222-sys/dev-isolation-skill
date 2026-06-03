# Dev-Isolation 技能配置文件

## 📁 文件说明

这是一个完整的 dev-isolation 技能配置文件备份，保存在桌面用于安全存储。

## 🎯 技能功能

dev-isolation 是一个开发记忆隔离技能，用于长期项目的开发记忆管理：

- **记忆隔离**: 创建独立的开发记忆，避免上下文污染
- **项目记录**: 自动记录开发进度、命令执行、文件变更
- **状态管理**: 维护项目状态，支持恢复和回滚
- **架构锁定**: 防止重大技术栈变更
- **双层触发**: 智能检测 + 用户确认的安全触发机制

## 📂 文件结构

```
dev-isolation/
├── SKILL.md                    # 技能核心文档
├── README.md                   # 详细说明文档
├── QUICK_START.md             # 快速上手指南
├── TRIGGER_MODEL.md           # 双层触发模型说明
├── UPGRADE_NOTES.md           # 升级说明文档
├── usage-demo.md              # 使用演示
├── assets/                    # 资源文件
├── references/                # 参考文档
└── scripts/                   # 核心脚本
    ├── isolate_dev.js         # 记忆隔离主脚本
    ├── dev_recorder.js        # 开发进度记录脚本
    ├── state_manager.js       # 项目状态管理器
    ├── architect_lock.js      # 架构决策记录检查器
    ├── auto_suggester.js      # 自动建议器（第一层）
    ├── trigger_detector.js    # 触发检测器
    ├── summarizer.js          # 总结指令处理器
    ├── git_snapshot_manager.js # Git快照管理
    ├── danger_guard.js        # 危险操作防护
    ├── project_compressor.js  # 项目压缩
    ├── rollback_engine.js     # 回滚引擎
    └── trigger_detector.js    # 触发检测器
```

## 🚀 核心特性

### 双层触发模型
1. **第一层（自动）**: 检测开发活动，给出建议提示
2. **第二层（手动）**: 用户确认后才真正进入隔离

### 安全保障
- ❌ 不自动进入隔离
- ❌ 不自动修改记忆
- ❌ 不自动创建项目状态
- ✅ 完全用户控制权

### 状态管理
- PROJECT_STATE.md 维护项目状态
- 自动备份和恢复机制
- 支持项目压缩和回滚

## 📊 使用统计

- **文件大小**: 248KB
- **脚本数量**: 10个核心脚本
- **文档数量**: 6个主要文档
- **触发模型**: 双层安全触发

## 🔧 检测工具

```bash
# 第一层：轻量检测
node auto_suggester.js detect   # 自动检测并建议
node auto_suggester.js manual   # 手动触发建议
node auto_suggester.js stats     # 查看建议统计

# 第二层：明确触发
/dev-isolate start [项目名]      # 手动进入隔离

# 状态检查
node trigger_detector.js check  # 检查隔离状态
```

## 📅 备份信息

- **备份时间**: 2026-06-03 21:08 GMT+8
- **原始位置**: ~/.openclaw/workspace/claw-agent/skills/dev-isolation/
- **备份目的**: 安全存储，防止数据丢失
- **完整性**: 完整技能配置，包含所有脚本和文档

## 🎯 版本信息

- **版本**: v2.0
- **升级内容**: 双层触发模型、状态优先原则、架构锁定、Anti-Patterns
- **最后更新**: 2026-06-03

---

*此文件为 dev-isolation 技能的完整配置备份*