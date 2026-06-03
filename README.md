# 开发记忆隔离技能 (Dev-Isolation)

一个被动触发的OpenClaw技能，用于实现开发记忆的完全隔离和智能记录。

## 🎯 核心功能

### 1. 记忆隔离
- **完全隔离**: 创建全新的空白记忆环境，隔离之前的所有记忆和聊天记录
- **防止污染**: 避免其他项目记忆干扰当前开发工作
- **自动备份**: 将之前的记忆自动备份到安全位置

### 2. 智能记录
- **实时监控**: 自动监控文件变更、命令执行和开发活动
- **进度跟踪**: 记录开发进度、任务完成情况和重要决策
- **上下文保持**: 保持项目连贯性，避免重复工作

### 3. 智能恢复
- **自动加载**: 下次进入项目时自动加载记忆和进度
- **状态提醒**: 显示上次工作进度和待办事项
- **建议生成**: 基于历史进度提供下一步建议

## 🚀 触发机制

### 自动触发
技能会在以下情况下自动触发隔离：
- 检测到开发相关关键词（开发、编程、调试、构建等）
- 监控到文件操作、代码编辑、项目构建等活动
- 分析命令历史中的开发工具使用
- 检测Git仓库、package.json等开发项目标识

### 触发条件
- 开发命令占比 > 30%
- 最近修改 > 2个开发文件
- 多个开发命令 + 文件活动
- 手动触发命令

### 手动触发
```bash
# 启动开发隔离
/dev-isolate start [项目名称]

# 重置记忆
/dev-isolate reset

# 查看项目状态
/dev-status

# 管理待办事项
/dev-todo [add|list|complete]

# 添加开发笔记
/dev-note "笔记内容"

# 查看开发历史
/dev-history
```

## 📁 目录结构

```
skills/dev-isolation/
├── SKILL.md                 # 技能定义
├── README.md                # 说明文档
├── scripts/                 # 核心脚本
│   ├── isolate_dev.js       # 隔离执行脚本
│   ├── dev_recorder.js      # 开发记录脚本
│   └── trigger_detector.js  # 触发检测脚本
├── references/              # 参考资料
│   └── implementation-guide.md  # 实现指南
└── assets/                  # 模板和资源
    ├── isolation-complete.md     # 隔离完成通知
    ├── project-template.md      # 项目模板
    └── isolation-checklist.md   # 检查清单
```

## 🛠️ 使用方法

### 1. 首次使用
```bash
# 进入开发项目目录
cd ~/projects/my-project

# 手动启动隔离
/dev-isolate start my-project

# 或等待自动触发（进行开发活动时会自动检测）
```

### 2. 开发过程中
```bash
# 查看项目状态
/dev-status

# 添加任务
/dev-todo add "实现用户登录功能"

# 添加开发笔记
/dev-note "使用JWT进行身份验证"

# 记录文件变更（自动进行）
# 系统会自动监控Git操作和文件修改
```

### 3. 继续开发
```bash
# 下次进入项目时
cd ~/projects/my-project

# 系统会自动加载记忆
/dev-status  # 显示上次进度和待办事项
```

## 📊 记忆结构

### 项目记忆目录
```
memory/
├── projects/
│   └── [项目名称]/
│       ├── project.md          # 项目档案
│       ├── memory.md          # 开发记忆
│       ├── todo.md            # 待办事项
│       └── logs/
│           ├── [日期]-development.jsonl  # 开发日志
│           └── [日期]-progress.md        # 进度报告
└── backup-[日期]/             # 备份目录
```

### 项目档案示例
```markdown
# 项目档案 - my-project
## 项目概述
- 创建时间: 2026-06-02
- 状态: 🔄 开发中
- 技术栈: React, Node.js, MongoDB

## 项目需求
- 用户注册和登录
- 数据管理和展示
- 权限控制系统

## 开发进度
- ✅ 环境搭建
- 🔄 用户认证
- ⏳ 数据管理
```

## ⚙️ 配置选项

### 全局配置
```json5
{
  "dev-isolation": {
    "autoTrigger": true,        // 自动触发隔离
    "memoryRetention": 30,      // 保留最近30天的记录
    "projectRoots": ["~/projects", "~/.openclaw/workspace"],
    "recordLevel": "detailed",  // detailed | summary | minimal
    "autoReminders": true,      // 自动提醒
    "backupRetention": 90      // 备份保留天数
  }
}
```

### 项目配置
```json5
{
  "dev-isolation": {
    "project": {
      "name": "my-project",
      "techStack": ["React", "Node.js", "MongoDB"],
      "autoBackup": true,
      "notificationLevel": "normal"
    }
  }
}
```

## 🔧 技术实现

### 核心脚本

#### isolate_dev.js
- 执行记忆隔离
- 创建项目目录结构
- 初始化记忆文件
- 备份之前的记忆

#### dev_recorder.js
- 实时记录开发活动
- 监控文件变更
- 跟踪命令执行
- 生成进度报告

#### trigger_detector.js
- 检测开发活动
- 分析触发条件
- 生成检测报告
- 提供建议

### 触发检测
- **关键词检测**: 开发、编程、调试、构建等
- **文件监控**: 代码文件、配置文件修改
- **命令分析**: Git、npm、构建工具使用
- **环境检测**: Git仓库、package.json等

## 📈 使用场景

### 场景1: 新项目开发
```
用户: 我要开发一个React应用
技能: 自动触发隔离，创建空白记忆
     开始记录项目需求和技术栈

用户: 创建了基础组件结构
技能: 记录文件结构变化
     更新项目进度状态

用户: 实现了用户登录功能
技能: 记录功能实现细节
     标记任务完成状态
     添加后续测试提醒
```

### 场景2: 继续开发
```
用户: 继续开发那个React应用
技能: 加载项目记忆
     显示上次进度: "已完成用户认证，需要实现权限管理"
     提供下一步建议
```

### 场景3: 多项目管理
```
用户: 切换到另一个项目
技能: 检测到项目切换
     自动隔离当前项目记忆
     加载目标项目记忆
     显示目标项目状态
```

## 🛡️ 安全特性

### 记忆保护
- 自动备份重要记忆
- 防止意外丢失
- 版本控制和追踪

### 隔离保证
- 完全隔离不同项目记忆
- 防止上下文污染
- 独立的开发环境

### 权限控制
- 文件访问权限检查
- 敏感信息保护
- 操作日志记录

## 🔍 故障排除

### 常见问题
1. **隔离不触发**: 检查开发关键词和文件活动
2. **记忆丢失**: 确认备份配置正确
3. **记录不准确**: 检查文件权限和路径
4. **恢复失败**: 验证项目名称和记忆完整性

### 调试方法
```bash
# 检测触发条件
node trigger_detector.js detect

# 生成检测报告
node trigger_detector.js report

# 测试隔离功能
node isolate_dev.js test-project

# 检查记录状态
node dev_recorder.js status
```

## 📞 支持和反馈

如果遇到问题或有改进建议，请：
1. 查看实现指南
2. 检查故障排除
3. 运行调试脚本
4. 提供反馈信息

## 📝 更新日志

### v1.0.0
- 初始版本发布
- 基础隔离功能
- 自动记录功能
- 项目进度跟踪
- 触发检测机制

---

**注意**: 这是一个被动触发的技能，在开发过程中会自动运行。如有特殊需求，请手动触发相应的功能。