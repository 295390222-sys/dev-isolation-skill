#!/usr/bin/env node

/**
 * 项目状态管理器
 * 实现状态优先原则，确保每次进入项目时优先恢复状态
 */

const fs = require('fs');
const path = require('path');

class StateManager {
    constructor() {
        this.memoryDir = path.join(process.cwd(), 'memory');
        this.projectDir = this.getCurrentProjectDir();
        this.stateFile = path.join(this.projectDir, 'PROJECT_STATE.md');
    }

    // 获取当前项目目录
    getCurrentProjectDir() {
        try {
            const projects = fs.readdirSync(path.join(this.memoryDir, 'projects'), { withFileTypes: true })
                .filter(dirent => dirent.isDirectory())
                .map(dirent => dirent.name);

            if (projects.length > 0) {
                const latestProject = projects[projects.length - 1];
                return path.join(this.memoryDir, 'projects', latestProject);
            }
        } catch (error) {
            console.log('未检测到活跃项目');
        }
        return null;
    }

    // 检查项目状态文件是否存在
    hasStateFile() {
        return this.projectDir && fs.existsSync(this.stateFile);
    }

    // 创建项目状态文件
    createStateFile() {
        if (!this.projectDir) {
            throw new Error('未检测到活跃项目');
        }

        const timestamp = new Date().toISOString();
        const stateContent = `# 项目状态文件 (PROJECT_STATE.md)

> **重要**: 此文件包含项目的核心状态信息，每次进入项目时优先读取

## 📊 项目基本信息

**项目名称**: ${this.getProjectName()}
**创建时间**: ${timestamp}
**最后更新**: ${timestamp}
**项目状态**: 🔄 初始化中

## 🎯 当前焦点

**主要目标**: 待明确
**当前任务**: 待开始
**优先级**: 高

## 📈 进度概览

### ✅ 已完成
- [ ] 项目初始化
- [ ] 基础架构搭建
- [ ] 核心功能开发

### 🔄 进行中
- [ ] 待开始

### ⏳ 待开始
- [ ] 待规划

## 📋 待办事项

### 🔥 高优先级
- [ ] 明确项目需求
- [ ] 设计技术架构

### 📋 开发任务
- [ ] 搭建开发环境
- [ ] 实现核心功能

### 🧪 测试任务
- [ ] 单元测试
- [ ] 集成测试

### 🚀 部署任务
- [ ] 环境配置
- [ ] 部署上线

## 💡 重要决策

### 技术选型
- 前端: 待确定
- 后端: 待确定
- 数据库: 待确定

### 架构模式
- 待确定

### 关键约束
- 待记录

## ⚠️ 注意事项

### 架构约束
- [ ] 尚未锁定架构

### 风险点
- [ ] 待识别

## 🔄 最近活动

**会话开始**: ${timestamp}
**当前状态**: 初始化阶段
**下次会话**: 预计继续项目初始化

---

## 📝 使用说明

1. **状态优先**: 每次进入项目时，系统会优先读取此文件恢复状态
2. **手动更新**: 使用 `/dev-sum` 命令手动更新状态
3. **自动记录**: 开发活动会自动更新相关状态
4. **版本控制**: 建议将此文件纳入Git版本控制

---

*最后更新: ${timestamp}*
`;

        fs.writeFileSync(this.stateFile, stateContent, 'utf8');
        console.log('✅ 项目状态文件已创建');
    }

    // 获取项目名称
    getProjectName() {
        if (!this.projectDir) return 'unknown';
        
        const projectName = path.basename(this.projectDir);
        const parentDir = path.basename(path.dirname(this.projectDir));
        
        // 如果项目目录在projects下，返回项目名
        if (parentDir === 'projects') {
            return projectName;
        }
        
        return projectName;
    }

    // 恢复项目状态
    restoreState() {
        if (!this.hasStateFile()) {
            console.log('⚠️ 未找到项目状态文件，创建新状态');
            this.createStateFile();
            return this.getCurrentState();
        }

        try {
            const state = this.getCurrentState();
            console.log('📂 已恢复项目状态');
            console.log(`📊 项目: ${state.projectName}`);
            console.log(`🔄 状态: ${state.status}`);
            console.log(`🎯 当前任务: ${state.currentTask || '待明确'}`);
            return state;
        } catch (error) {
            console.log('❌ 状态文件读取失败:', error.message);
            this.createStateFile();
            return this.getCurrentState();
        }
    }

    // 获取当前状态
    getCurrentState() {
        if (!this.hasStateFile()) {
            throw new Error('状态文件不存在');
        }

        const content = fs.readFileSync(this.stateFile, 'utf8');
        
        return {
            projectName: this.getProjectName(),
            status: this.extractStatus(content),
            currentTask: this.extractCurrentTask(content),
            completedTasks: this.extractCompletedTasks(content),
            inProgressTasks: this.extractInProgressTasks(content),
            pendingTasks: this.extractPendingTasks(content),
            highPriorityTasks: this.extractHighPriorityTasks(content),
            lastUpdate: this.extractLastUpdate(content),
            sessionStart: this.extractSessionStart(content)
        };
    }

    // 提取项目状态
    extractStatus(content) {
        const statusMatch = content.match(/项目状态.*: (.+)/);
        return statusMatch ? statusMatch[1].trim() : '未知';
    }

    // 提取当前任务
    extractCurrentTask(content) {
        const taskMatch = content.match(/当前任务.*: (.+)/);
        return taskMatch ? taskMatch[1].trim() : '待明确';
    }

    // 提取已完成任务
    extractCompletedTasks(content) {
        const matches = content.match(/### ✅ 已完成\s*- \[ \] (.+)/g);
        return matches ? matches.map(m => m.replace(/### ✅ 已完成\s*- \[ \] /, '').trim()) : [];
    }

    // 提取进行中任务
    extractInProgressTasks(content) {
        const matches = content.match(/### 🔄 进行中\s*- \[ \] (.+)/g);
        return matches ? matches.map(m => m.replace(/### 🔄 进行中\s*- \[ \] /, '').trim()) : [];
    }

    // 提取待办任务
    extractPendingTasks(content) {
        const matches = content.match(/### ⏳ 待开始\s*- \[ \] (.+)/g);
        return matches ? matches.map(m => m.replace(/### ⏳ 待开始\s*- \[ \] /, '').trim()) : [];
    }

    // 提取高优先级任务
    extractHighPriorityTasks(content) {
        const matches = content.match(/### 🔥 高优先级\s*- \[ \] (.+)/g);
        return matches ? matches.map(m => m.replace(/### 🔥 高优先级\s*- \[ \] /, '').trim()) : [];
    }

    // 提取最后更新时间
    extractLastUpdate(content) {
        const match = content.match(/最后更新.*: (.+)/);
        return match ? match[1].trim() : '未知';
    }

    // 提取会话开始时间
    extractSessionStart(content) {
        const match = content.match(/会话开始.*: (.+)/);
        return match ? match[1].trim() : '未知';
    }

    // 更新项目状态
    updateState(updates) {
        if (!this.hasStateFile()) {
            this.createStateFile();
        }

        try {
            let content = fs.readFileSync(this.stateFile, 'utf8');
            const timestamp = new Date().toISOString();
            
            // 更新基本信息
            if (updates.projectName) {
                content = content.replace(/项目名称.*: .+/, `项目名称: ${updates.projectName}`);
            }
            
            if (updates.status) {
                content = content.replace(/项目状态.*: .+/, `项目状态: ${updates.status}`);
            }
            
            if (updates.currentTask) {
                content = content.replace(/当前任务.*: .+/, `当前任务: ${updates.currentTask}`);
            }
            
            // 更新最后更新时间
            content = content.replace(/最后更新.*: .+/, `最后更新: ${timestamp}`);
            
            // 更新会话开始时间（如果是新的会话）
            if (updates.newSession) {
                content = content.replace(/会话开始.*: .+/, `会话开始: ${timestamp}`);
            }
            
            // 更新任务状态
            if (updates.task) {
                this.updateTaskStatus(content, updates.task, updates.taskStatus);
            }
            
            fs.writeFileSync(this.stateFile, content, 'utf8');
            console.log('✅ 项目状态已更新');
            
        } catch (error) {
            console.log('❌ 状态更新失败:', error.message);
        }
    }

    // 更新任务状态
    updateTaskStatus(content, task, status) {
        const taskRegex = new RegExp(`- \\[ \\] ${task}`);
        const completedRegex = new RegExp(`- \\[x\\] ${task}`);
        
        switch (status) {
            case 'completed':
                content = content.replace(taskRegex, `- [x] ${task}`);
                break;
            case 'in_progress':
                content = content.replace(taskRegex, `- [🔄] ${task}`);
                break;
            case 'pending':
                content = content.replace(completedRegex, `- [ ] ${task}`);
                break;
        }
        
        return content;
    }

    // 生成状态报告
    generateStateReport() {
        if (!this.hasStateFile()) {
            return '未找到项目状态文件';
        }

        const state = this.getCurrentState();
        const timestamp = new Date().toISOString();
        
        const report = `# 项目状态报告 - ${state.projectName}

## 📊 基本信息
- **项目名称**: ${state.projectName}
- **项目状态**: ${state.status}
- **最后更新**: ${state.lastUpdate}
- **当前任务**: ${state.currentTask}

## 📈 任务统计
- **已完成**: ${state.completedTasks.length}
- **进行中**: ${state.inProgressTasks.length}
- **待开始**: ${state.pendingTasks.length}
- **高优先级**: ${state.highPriorityTasks.length}

## ✅ 已完成任务
${state.completedTasks.length > 0 ? state.completedTasks.map(task => `- ✅ ${task}`).join('\n') : '暂无'}

## 🔄 进行中任务
${state.inProgressTasks.length > 0 ? state.inProgressTasks.map(task => `- 🔄 ${task}`).join('\n') : '暂无'}

## ⏳ 待开始任务
${state.pendingTasks.length > 0 ? state.pendingTasks.map(task => `- ⏳ ${task}`).join('\n') : '暂无'}

## 🔥 高优先级任务
${state.highPriorityTasks.length > 0 ? state.highPriorityTasks.map(task => `- 🔥 ${task}`).join('\n') : '暂无'}

## 💡 下一步建议
${this.generateNextSteps(state)}

## 📅 会话信息
- **开始时间**: ${state.sessionStart}
- **当前时间**: ${timestamp}
- **运行时长**: ${this.calculateDuration(state.sessionStart, timestamp)}
`;

        return report;
    }

    // 生成下一步建议
    generateNextSteps(state) {
        if (state.highPriorityTasks.length > 0) {
            return `1. 优先处理高优先级任务: ${state.highPriorityTasks[0]}`;
        }
        
        if (state.inProgressTasks.length > 0) {
            return `1. 继续进行中的任务: ${state.inProgressTasks[0]}`;
        }
        
        if (state.pendingTasks.length > 0) {
            return `1. 开始待处理任务: ${state.pendingTasks[0]}`;
        }
        
        return '暂无明确任务，建议进行需求分析或技术调研';
    }

    // 计算时长
    calculateDuration(start, end) {
        const startTime = new Date(start);
        const endTime = new Date(end);
        const duration = endTime - startTime;
        
        const hours = Math.floor(duration / 3600000);
        const minutes = Math.floor((duration % 3600000) / 60000);
        
        return `${hours}小时${minutes}分钟`;
    }

    // 检查是否需要状态恢复
    shouldRestoreState() {
        return this.hasStateFile();
    }

    // 强制状态恢复
    forceRestore() {
        console.log('🔄 强制恢复项目状态...');
        const state = this.restoreState();
        console.log('✅ 状态恢复完成');
        return state;
    }
}

// 导出类
module.exports = StateManager;

// 如果直接运行此脚本
if (require.main === module) {
    const stateManager = new StateManager();
    const action = process.argv[2];
    
    switch (action) {
        case 'restore':
            stateManager.restoreState();
            break;
        case 'report':
            console.log(stateManager.generateStateReport());
            break;
        case 'update':
            const updates = process.argv[3] ? JSON.parse(process.argv[3]) : {};
            stateManager.updateState(updates);
            break;
        case 'force-restore':
            stateManager.forceRestore();
            break;
        case 'check':
            console.log(stateManager.shouldRestoreState() ? '需要状态恢复' : '无需状态恢复');
            break;
        default:
            console.log('使用方法:');
            console.log('  node state_manager.js restore     # 恢复项目状态');
            console.log('  node state_manager.js report     # 生成状态报告');
            console.log('  node state_manager.js update \'{"status": "🔄 开发中"}\'  # 更新状态');
            console.log('  node state_manager.js force-restore  # 强制恢复状态');
            console.log('  node state_manager.js check      # 检查是否需要恢复');
    }
}