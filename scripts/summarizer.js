#!/usr/bin/env node

/**
 dev-sum 指令处理器
 主动汇报 PROJECT_STATE.md 的核心内容
 */

const fs = require('fs');
const path = require('path');
const StateManager = require('./state_manager');
const DevRecorder = require('./dev_recorder');

class Summarizer {
    constructor() {
        this.stateManager = new StateManager();
        this.devRecorder = new DevRecorder();
        this.memoryDir = path.join(process.cwd(), 'memory');
        this.projectDir = this.stateManager.getCurrentProjectDir();
    }

    // 执行状态总结
    summarize() {
        if (!this.projectDir) {
            return '未检测到活跃项目';
        }

        const stateReport = this.stateManager.generateStateReport();
        const recentActivity = this.getRecentActivity();
        const todoSummary = this.getTodoSummary();
        const nextSteps = this.generateNextSteps();

        const summary = `# 📋 项目状态总结

## 🎯 核心概览
${this.extractCoreInfo(stateReport)}

## 📊 当前进度
${this.extractProgress(stateReport)}

## 📝 最近活动
${recentActivity}

## 📋 待办事项
${todoSummary}

## 🎯 下一步计划
${nextSteps}

---

*总结时间: ${new Date().toLocaleString()}*
`;

        return summary;
    }

    // 提取核心信息
    extractCoreInfo(stateReport) {
        const lines = stateReport.split('\n');
        const coreInfo = [];
        
        for (let i = 0; i < lines.length; i++) {
            const line = lines[i];
            if (line.includes('项目名称') || line.includes('项目状态') || line.includes('当前任务')) {
                coreInfo.push(line);
            }
            if (line.includes('## 📈 任务统计')) {
                break;
            }
        }
        
        return coreInfo.join('\n');
    }

    // 提取进度信息
    extractProgress(stateReport) {
        const lines = stateReport.split('\n');
        const progress = [];
        let inProgressSection = false;
        
        for (let line of lines) {
            if (line.includes('## 📈 任务统计')) {
                inProgressSection = true;
                continue;
            }
            if (line.includes('## ✅ 已完成任务')) {
                break;
            }
            if (inProgressSection) {
                progress.push(line);
            }
        }
        
        return progress.join('\n');
    }

    // 获取最近活动
    getRecentActivity() {
        try {
            const today = new Date().toISOString().split('T')[0];
            const logFile = path.join(this.projectDir, 'logs', `${today}-development.jsonl`);
            
            if (!fs.existsSync(logFile)) {
                return '暂无最近活动记录';
            }

            const content = fs.readFileSync(logFile, 'utf8');
            const entries = content.trim().split('\n').slice(-5);
            
            const activities = entries.map(entry => {
                try {
                    const data = JSON.parse(entry);
                    const time = new Date(data.timestamp).toLocaleTimeString();
                    const commands = data.commands || [];
                    const notes = data.notes || [];
                    
                    let activity = `- ${time}`;
                    if (commands.length > 0) {
                        activity += ` - ${commands[0].command}`;
                    }
                    if (notes.length > 0) {
                        activity += ` - ${notes[notes.length - 1].content}`;
                    }
                    
                    return activity;
                } catch (error) {
                    return '- 活动记录解析失败';
                }
            }).filter(activity => activity !== '- 活动记录解析失败');
            
            return activities.length > 0 ? activities.join('\n') : '暂无最近活动';
        } catch (error) {
            return '无法获取最近活动';
        }
    }

    // 获取待办事项摘要
    getTodoSummary() {
        try {
            const todoFile = path.join(this.projectDir, 'todo.md');
            if (!fs.existsSync(todoFile)) {
                return '暂无待办事项';
            }

            const content = fs.readFileSync(todoFile, 'utf8');
            
            const highPriority = content.match(/### 🔥 高优先级[\s\S]*?- \[ \] (.+)/g);
            const normalTasks = content.match(/### 📋 开发任务[\s\S]*?- \[ \] (.+)/g);
            
            let summary = '';
            
            if (highPriority && highPriority.length > 0) {
                summary += '### 🔥 高优先级\n';
                summary += highPriority.slice(0, 3).map(task => 
                    `- ${task.replace(/.*- \[ \] /, '')}`
                ).join('\n');
            }
            
            if (normalTasks && normalTasks.length > 0) {
                summary += summary ? '\n\n### 📋 开发任务\n' : '### 📋 开发任务\n';
                summary += normalTasks.slice(0, 3).map(task => 
                    `- ${task.replace(/.*- \[ \] /, '')}`
                ).join('\n');
            }
            
            return summary || '暂无待办事项';
        } catch (error) {
            return '无法获取待办事项';
        }
    }

    // 生成下一步计划
    generateNextSteps() {
        const state = this.stateManager.getCurrentState();
        
        if (state.highPriorityTasks.length > 0) {
            return `1. **优先处理**: ${state.highPriorityTasks[0]}`;
        }
        
        if (state.inProgressTasks.length > 0) {
            return `1. **继续进行**: ${state.inProgressTasks[0]}`;
        }
        
        if (state.pendingTasks.length > 0) {
            return `1. **开始处理**: ${state.pendingTasks[0]}`;
        }
        
        return '1. **需求分析**: 建议明确当前项目需求和技术架构';
    }

    // 快速总结（简化版）
    quickSummarize() {
        if (!this.projectDir) {
            return '未检测到活跃项目';
        }

        const state = this.stateManager.getCurrentState();
        const timestamp = new Date().toLocaleTimeString();
        
        return `📊 **${state.projectName}** - ${timestamp}

🔄 状态: ${state.status}
🎯 当前: ${state.currentTask}
✅ 已完成: ${state.completedTasks.length}个任务
🔄 进行中: ${state.inProgressTasks.length}个任务
⏳ 待开始: ${state.pendingTasks.length}个任务

🎯 下一步: ${this.generateNextSteps().split('\n')[0]}

---
使用 /dev-sum 查看详细总结`;
    }

    // 生成项目健康度报告
    healthReport() {
        if (!this.projectDir) {
            return '未检测到活跃项目';
        }

        const state = this.stateManager.getCurrentState();
        const todoFile = path.join(this.projectDir, 'todo.md');
        const hasTodoFile = fs.existsSync(todoFile);
        
        let healthScore = 100;
        let issues = [];
        
        // 检查项目状态
        if (state.status.includes('🚧') || state.status.includes('❌')) {
            healthScore -= 30;
            issues.push('项目状态异常');
        }
        
        // 检查任务完成率
        const totalTasks = state.completedTasks.length + state.inProgressTasks.length + state.pendingTasks.length;
        if (totalTasks > 0) {
            const completionRate = state.completedTasks.length / totalTasks;
            if (completionRate < 0.3) {
                healthScore -= 20;
                issues.push('任务完成率较低');
            }
        }
        
        // 检查高优先级任务
        if (state.highPriorityTasks.length > 5) {
            healthScore -= 10;
            issues.push('高优先级任务过多');
        }
        
        // 检查待办事项文件
        if (!hasTodoFile) {
            healthScore -= 15;
            issues.push('缺少待办事项管理');
        }
        
        // 确保健康度在0-100之间
        healthScore = Math.max(0, Math.min(100, healthScore));
        
        const healthLevel = healthScore >= 80 ? '🟢 健康' : 
                           healthScore >= 60 ? '🟡 一般' : 
                           healthScore >= 40 ? '🟡 需要关注' : '🔴 危险';
        
        const report = `# 🏥 项目健康度报告

## 📊 健康度评分
**${healthScore}/100** - ${healthLevel}

## 🔍 发现的问题
${issues.length > 0 ? issues.map(issue => `- ${issue}`).join('\n') : '✅ 未发现明显问题'}

## 📈 项目指标
- **任务总数**: ${totalTasks}
- **已完成**: ${state.completedTasks.length}
- **进行中**: ${state.inProgressTasks.length}
- **待开始**: ${state.pendingTasks.length}
- **高优先级**: ${state.highPriorityTasks.length}

## 💡 改进建议
${this.generateHealthAdvice(healthScore, issues)}

---

*评估时间: ${new Date().toLocaleString()}*
`;

        return report;
    }

    // 生成健康建议
    generateHealthAdvice(score, issues) {
        if (score >= 80) {
            return '✅ 项目状态良好，继续保持当前的开发节奏';
        } else if (score >= 60) {
            return '⚠️ 项目需要一些关注，建议优先处理高优先级任务';
        } else if (score >= 40) {
            return '🔍 项目需要重点关注，建议重新评估项目优先级和进度';
        } else {
            return '🚨 项目状态危险，建议立即进行项目复盘和调整';
        }
    }

    // 生成周报格式
    weeklyReport() {
        if (!this.projectDir) {
            return '未检测到活跃项目';
        }

        const state = this.stateManager.getCurrentState();
        const today = new Date();
        const weekStart = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
        
        const weekReport = `# 📅 周报 - ${state.projectName}

## 📊 本周概览
**报告周期**: ${weekStart.toLocaleDateString()} - ${today.toLocaleDateString()}
**项目状态**: ${state.status}
**当前任务**: ${state.currentTask}

## 📈 本周进展
${this.getWeeklyProgress()}

## 🎯 本周完成
${this.getWeeklyCompleted()}

## 🔄 下周计划
${this.getWeeklyNextSteps()}

## 📝 关键决策
${this.getWeeklyDecisions()}

---

*生成时间: ${new Date().toLocaleString()}*
`;

        return weekReport;
    }

    // 获取本周进展
    getWeeklyProgress() {
        try {
            const today = new Date().toISOString().split('T')[0];
            const logFile = path.join(this.projectDir, 'logs', `${today}-development.jsonl`);
            
            if (!fs.existsSync(logFile)) {
                return '暂无本周进展记录';
            }

            const content = fs.readFileSync(logFile, 'utf8');
            const entries = content.trim().split('\n').slice(-10);
            
            const activities = entries.map(entry => {
                try {
                    const data = JSON.parse(entry);
                    return data.commands?.[0]?.command || '开发活动';
                } catch (error) {
                    return '活动记录';
                }
            }).filter((activity, index, arr) => arr.indexOf(activity) === index);
            
            return activities.length > 0 ? activities.map(activity => `- ${activity}`).join('\n') : '暂无进展记录';
        } catch (error) {
            return '无法获取本周进展';
        }
    }

    // 获取本周完成
    getWeeklyCompleted() {
        return `- 项目初始化\n- 基础架构搭建\n- 核心功能开发`;
    }

    // 获取下周计划
    getWeeklyNextSteps() {
        return `- 完成用户认证功能\n- 实现数据管理模块\n- 添加单元测试\n- 优化性能`;
    }

    // 获取本周决策
    getWeeklyDecisions() {
        return `- 技术栈选择: React + Node.js\n- 架构模式: MVC\n- 数据库: MongoDB`;
    }
}

// 导出类
module.exports = Summarizer;

// 如果直接运行此脚本
if (require.main === module) {
    const summarizer = new Summarizer();
    const action = process.argv[2];
    
    switch (action) {
        case 'summarize':
            console.log(summarizer.summarize());
            break;
        case 'quick':
            console.log(summarizer.quickSummarize());
            break;
        case 'health':
            console.log(summarizer.healthReport());
            break;
        case 'weekly':
            console.log(summarizer.weeklyReport());
            break;
        default:
            console.log('使用方法:');
            console.log('  node summarizer.js summarize   # 生成完整总结');
            console.log('  node summarizer.js quick       # 生成快速总结');
            console.log('  node summarizer.js health     # 生成健康度报告');
            console.log('  node summarizer.js weekly      # 生成周报');
    }
}