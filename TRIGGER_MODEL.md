# 双层触发模型 - 详细说明

## 🎯 概述

dev-isolation 技能采用双层触发模型，实现了安全、可控的开发记忆管理：

- **第一层**: 轻量检测（自动）- 检测开发行为，给出建议提示
- **第二层**: 明确触发（手动）- 用户确认后才真正进入隔离

这种设计既保证了智能检测的便利性，又确保了用户对系统的完全控制权。

---

## 📋 第一层：轻量检测（自动）

### 🎯 目标
- 检测开发活动
- 推测可能进入开发
- 给出建议提示
- **绝不自动执行**

### 🔍 检测机制

#### 1. 开发行为检测
```javascript
// 检测开发命令比例
commandAnalysis.devCommandRatio > 0.2  // 20%以上是开发命令

// 检测文件修改
recentDevFiles.length > 1  // 最近修改1个以上开发文件

// 综合条件
(commandAnalysis.devCommands > 2 && fileActivity.length > 0)
```

#### 2. 检测内容
- **命令历史**: bash/zsh 历史记录分析
- **文件活动**: 最近修改的文件类型和数量
- **项目识别**: package.json、.git、代码目录等
- **关键词匹配**: 中英文开发相关词汇

#### 3. 活动级别判断
```javascript
// 活动强度评分
- 命令评分 (0-3分)
- 文件活动评分 (0-3分)  
- 开发文件评分 (0-3分)

// 活动级别
score >= 7: 'high'     // 🔥 高强度开发
score >= 4: 'medium'   // 🔄 中等开发
score >= 2: 'low'      // 📝 轻度开发
score < 2: 'minimal'   // ⏸️ 最小开发
```

### 💡 建议提示

#### 提示格式
```
🔥 检测到高强度开发活动 - 建议进入 dev-isolation 模式

📊 活动统计：
- 开发命令: 5/10 个
- 文件修改: 3/4 个

📝 检测到的活动：
📜 命令活动：
  - npm run dev
  - git add .
  - npm install
📁 文件活动：
  - App.tsx (file)
  - package.json (file)

💡 建议：
是否进入 dev-isolation 模式？
这将创建独立的开发记忆，隔离上下文，记录项目进度。

确认请输入：/dev-isolate start [项目名称]
或输入：no 跳过
```

#### 提示策略
- **高强度活动**: 给出明确的建议
- **中等活动**: 给出提示选项
- **轻度活动**: 给出可选建议
- **最小活动**: 不打扰用户

### 🚫 绝不执行的操作

#### ❌ 不自动进入隔离
- 只给建议，不自动执行
- 等待用户确认
- 尊重用户选择

#### ❌ 不自动修改记忆
- 不自动创建项目状态文件
- 不自动备份或清理记忆
- 不自动记录开发活动

#### ❌ 不自动创建项目状态
- 不自动初始化 PROJECT_STATE.md
- 不自动设置项目配置
- 不自动生成项目档案

### 🔄 冷却机制

- **冷却时间**: 5分钟
- **目的**: 避免频繁打扰用户
- **逻辑**: 同一项目5分钟内只建议一次
- **例外**: 用户手动触发可覆盖冷却

---

## 📋 第二层：明确触发（手动）

### 🎯 目标
- 用户明确确认
- 真正进入隔离
- 开始记录开发
- 完全控制权

### ✅ 触发条件

#### 1. 手动命令确认
```bash
# 标准触发
/dev-isolate start my-project

# 简化触发
/dev-isolate start

# 项目名称确认
/dev-isolate start react-todo-app
```

#### 2. 意图表达确认
- 用户说"开始开发"
- 用户说"进入开发模式"
- 用户说"创建开发记忆"
- 用户明确表达开发意图

#### 3. 状态检查
- 确认当前不在隔离中
- 确认是开发项目目录
- 确认用户有执行权限

### 🚀 执行流程

#### 1. 隔离执行
```javascript
// 执行隔离流程
await isolateDev(projectName);

// 创建隔离环境
createProjectStructure(projectName);
createBlankMemory(projectName, projectDir);
createDevLogTemplate(projectDir);
createTodoManager(projectDir);

// 标记隔离完成
markIsolationComplete();
```

#### 2. 记录启动
```javascript
// 开始记录开发活动
startRecording();

// 监控文件变更
monitorFileChanges();

// 记录命令执行
recordCommands();

// 更新项目状态
updateProjectStatus();
```

#### 3. 状态反馈
```javascript
// 给用户反馈
console.log('🎉 开发记忆隔离完成！');
console.log('📝 提示: 现在可以开始开发工作，系统将自动记录进度');
console.log('🔄 使用 `/dev-status` 查看项目状态');
console.log('📋 使用 `/dev-todo` 查看待办事项');
```

---

## 🔄 完整触发流程

### 示例场景：React 开发项目

#### 步骤1: 进入项目
```bash
cd ~/projects/react-todo-app
```

#### 步骤2: 开发活动（第一层）
```bash
# 用户开始开发
npm install react react-dom
mkdir -p src components
touch App.js index.js
git add .
npm run dev
```

#### 步骤3: 系统建议（第一层）
```
🔥 检测到高强度开发活动 - 建议进入 dev-isolation 模式

📊 活动统计：
- 开发命令: 4/5 个
- 文件修改: 3/3 个

📝 检测到的活动：
📜 命令活动：
  - npm install react react-dom
  - mkdir -p src components
  - touch App.js index.js
  - git add .
📁 文件活动：
  - App.js (file)
  - index.js (file)
  - package.json (file)

💡 建议：
是否进入 dev-isolation 模式？
这将创建独立的开发记忆，隔离上下文，记录项目进度。

确认请输入：/dev-isolate start [项目名称]
或输入：no 跳过
```

#### 步骤4: 用户确认（第二层）
```bash
/dev-isolate start react-todo-app
```

#### 步骤5: 系统执行（第二层）
```
🚀 开始开发记忆隔离...
📁 项目名称: react-todo-app
🕒 时间戳: 2026-06-03
✅ 之前的记忆已备份到: memory/backup-2026-06-03/
✅ 创建项目目录: memory/projects/react-todo-app/2026-06-03/
✅ 创建项目记忆文件
✅ 创建开发日志模板
✅ 创建待办事项管理
🎉 开发记忆隔离完成！
📝 提示: 现在可以开始开发工作，系统将自动记录进度
🔄 使用 `/dev-status` 查看项目状态
📋 使用 `/dev-todo` 查看待办事项
```

#### 步骤6: 持续记录（第二层）
```bash
# 用户继续开发
# 系统自动记录
# 实时更新状态
```

---

## 🛡️ 安全保障

### 1. 用户控制权
- ✅ 用户始终有最终决定权
- ✅ 可以随时跳过建议
- ✅ 可以手动控制触发时机

### 2. 防误操作
- ✅ 5分钟冷却避免频繁打扰
- ✅ 只有开发项目才建议
- ✅ 明确的确认机制

### 3. 记忆安全
- ✅ 不自动修改记忆
- ✅ 不自动创建状态
- ✅ 完整的备份机制

### 4. 状态透明
- ✅ 清晰的建议提示
- ✅ 明确的执行反馈
- ✅ 完整的日志记录

---

## 📊 效果对比

### 传统触发模式
- ❌ 自动触发，用户无控制
- ❌ 可能误触发
- ❌ 上下文污染风险
- ❌ 用户可能不想要隔离

### 双层触发模式
- ✅ 智能检测 + 用户确认
- ✅ 避免误触发
- ✅ 完全用户控制
- ✅ 安全可靠

### 用户体验
- **传统**: "突然就被隔离了"
- **双层**: "系统建议我，我选择是否隔离"

---

## 🔧 配置选项

### 建议阈值调整
```javascript
// trigger_detector.js
const shouldSuggest = 
    commandAnalysis.devCommandRatio > 0.2 || // 调整命令比例阈值
    recentDevFiles.length > 1 ||            // 调整文件数量阈值
    (commandAnalysis.devCommands > 2 && fileActivity.length > 0);
```

### 冷却时间调整
```javascript
// auto_suggester.js
this.suggestionCooldown = 5 * 60 * 1000; // 调整冷却时间（毫秒）
```

### 活动级别调整
```javascript
// 活动强度评分标准
if (commandAnalysis.devCommandRatio > 0.5) score += 3;
else if (commandAnalysis.devCommandRatio > 0.3) score += 2;
else if (commandAnalysis.devCommandRatio > 0.1) score += 1;
```

---

## 🎯 最佳实践

### 1. 用户层面
- **观察建议**: 关注系统给出的建议
- **及时确认**: 看到建议后及时确认或跳过
- **定期检查**: 使用 `/dev-status` 了解项目状态

### 2. 开发层面
- **合理设置**: 根据项目类型调整触发阈值
- **监控效果**: 使用统计工具分析建议效果
- **持续优化**: 根据使用情况优化检测逻辑

### 3. 安全层面
- **保持警惕**: 注意建议的合理性
- **及时备份**: 定期检查备份状态
- **控制权限**: 确保只有授权用户能执行隔离

---

## 📈 总结

双层触发模型实现了：

- 🎯 **智能检测**: 自动识别开发活动
- 🛡️ **用户控制**: 完全由用户决定是否隔离
- 🔒 **安全保障**: 防止误操作和记忆污染
- 📊 **透明反馈**: 清晰的状态和建议提示
- 🚀 **高效开发**: 减少手动记录负担

这种设计既保证了AI系统的智能性，又确保了用户对系统的完全控制权，是AI辅助开发的最佳实践。

---

*文档版本: v2.0*  
*最后更新: 2026-06-03*