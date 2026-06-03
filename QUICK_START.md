# 快速开始指南

## 🚀 5分钟快速上手

### 1. 双层触发模式

#### 第一层：自动建议（轻量检测）
```bash
# 进入开发项目目录
cd ~/projects/my-project

# 开始编写代码、运行命令、修改文件
# 系统会自动检测开发活动并给出建议
# 例如：🔥 检测到开发活动，建议进入 dev-isolation 模式
```

#### 第二层：手动确认（明确触发）
```bash
# 看到建议后，用户确认
cd-dev-isolate start my-project

# 查看项目状态
cd-sum

# 锁定架构（可选）
/dev-adr lock "React + Node.js + MongoDB"
```

### 2. 开始开发
```bash
# 系统会自动创建空白记忆环境
# 现在可以开始编写代码

# 创建项目文件
mkdir -p src components
touch index.js App.js

# 安装依赖
npm install react react-dom
```

### 3. 查看状态
```bash
# 查看项目进度
/dev-status

# 添加任务
/dev-todo add "实现核心功能"

# 添加笔记
/dev-note "使用React Hooks管理状态"
```

### 4. 继续开发
```bash
# 下次进入项目时
cd ~/projects/my-project

# 系统自动加载记忆
/dev-status  # 显示上次进度和待办事项
```

## 📋 常用命令

| 命令 | 功能 | 使用场景 |
|------|------|----------|
| `/dev-isolate start [项目名]` | 启动隔离 | 第二层：手动确认进入隔离 |
| `/dev-status` | 查看状态 | 了解当前进度 |
| `/dev-sum` | 状态总结 | 主动汇报核心内容 |
| `/dev-todo add "任务"` | 添加任务 | 记录待办事项 |
| `/dev-todo complete "任务"` | 完成任务 | 标记任务完成 |
| `/dev-note "笔记"` | 添加笔记 | 记录重要信息 |
| `/dev-adr lock "架构描述"` | 锁定架构 | 强制架构约束 |
| `/dev-adr report` | 架构报告 | 查看架构状态 |
| `/dev-history` | 查看历史 | 回顾开发过程 |

## 🔧 检测工具

| 命令 | 功能 | 使用场景 |
|------|------|----------|
| `node auto_suggester.js detect` | 自动检测并建议 | 第一层：轻量检测 |
| `node auto_suggester.js manual` | 手动触发建议 | 手动检查是否需要建议 |
| `node auto_suggester.js stats` | 查看建议统计 | 分析建议效果 |
| `node trigger_detector.js check` | 检查隔离状态 | 查看隔离是否激活 |

## 🎯 自动触发机制

技能会在以下情况下自动启动：

### 触发条件
- 进行开发活动（编程、调试、构建等）
- 使用开发工具（git、npm、vscode等）
- 修改代码文件和配置文件
- 手动触发命令

### 手动触发
```bash
# 如果自动触发失败，可以手动启动
/dev-isolate start my-project
```

## 📁 记忆位置

项目记忆保存在：
```
memory/
├── projects/
│   └── my-project/
│       ├── project.md      # 项目档案
│       ├── memory.md      # 开发记忆
│       ├── todo.md        # 待办事项
│       └── logs/          # 开发日志
└── backup-[日期]/         # 备份目录
```

## 💡 使用技巧

### 1. 项目命名
```bash
# 好的命名
/dev-isolate start react-todo-app
/dev-isolate start node-api-server

# 避免的命名
/dev-isolate start 项目1
/dev-isolate start temp
```

### 2. 定期使用
```bash
# 每天开始工作时
/dev-status

# 添加重要信息
/dev-note "今天要完成用户认证"
/dev-todo add "修复登录bug"
```

### 3. 项目切换
```bash
# 自动处理记忆切换
cd ~/projects/project-a
# 系统自动加载project-a记忆

cd ~/projects/project-b  
# 系统自动隔离project-a，加载project-b
```

## ⚠️ 注意事项

1. **首次使用**: 确保在开发项目目录中运行
2. **记忆备份**: 之前的记忆会自动备份，不用担心丢失
3. **自动记录**: 系统会自动记录开发活动，无需手动记录
4. **定期检查**: 使用 `/dev-status` 了解项目状态

## 🔧 故障排除

### 常见问题
```bash
# 如果隔离不触发
# 1. 确认在开发项目目录
# 2. 手动触发: /dev-isolate start

# 如果记忆丢失
# 1. 检查 backup-[日期]/ 目录
# 2. 重新启动隔离

# 如果记录不准确
# 1. 检查文件权限
# 2. 重启技能
```

## 🎉 完成！

现在你已经掌握了开发记忆隔离技能的核心功能。开始享受无干扰的开发体验吧！

**下一步**: 
1. 尝试在项目中使用
2. 探索高级功能
3. 查看完整文档

---
**提示**: 技能会自动运行，你只需要专注于开发工作！