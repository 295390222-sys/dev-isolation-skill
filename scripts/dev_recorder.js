#!/usr/bin/env node

/**
 * 开发进度记录脚本
 * 实时记录开发活动和项目进度
 */

const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');
const util = require('util');

const execAsync = util.promisify(exec);

class DevRecorder {
    constructor() {
        this.workspace = process.cwd();
        this.memoryDir = path.join(this.workspace, 'memory');
        this.currentProject = this.detectCurrentProject();
        this.sessionStart = new Date();
    }

    // 检测当前项目
    detectCurrentProject() {
        try {
            const projects = fs.readdirSync(path.join(this.memoryDir, 'projects'), { withFileTypes: true })
                .filter(dirent => dirent.isDirectory())
                .map(dirent => dirent.name);

            if (projects.length > 0) {
                // 获取最新的项目
                return projects[projects.length - 1];
            }
        } catch (error) {
            console.log('未检测到活跃项目');
        }
        return null;
    }

    // 记录文件变更
    async recordFileChanges() {
        try {
            const { stdout } = await execAsync('git status --porcelain');
            const changes = stdout.trim().split('\n').filter(line => line);
            
            if (changes.length > 0) {
                const logEntry = this.getLogEntry();
                logEntry.fileChanges = changes;
                this.saveLogEntry(logEntry);
            }
        } catch (error) {
            // 如果不是git仓库，尝试监控文件系统
            this.recordFileSystemChanges();
        }
    }

    // 记录文件系统变更
    recordFileSystemChanges() {
        try {
            const files = fs.readdirSync(this.workspace, { withFileTypes: true });
            const recentFiles = files.filter(file => {
                const stat = fs.statSync(path.join(this.workspace, file.name));
                return stat.mtime > new Date(Date.now() - 60000); // 最近1分钟
            });

            if (recentFiles.length > 0) {
                const logEntry = this.getLogEntry();
                logEntry.recentFiles = recentFiles.map(f => ({
                    name: f.name,
                    type: f.isDirectory() ? 'directory' : 'file',
                    modified: f.mtime
                }));
                this.saveLogEntry(logEntry);
            }
        } catch (error) {
            console.log('无法监控文件变更:', error.message);
        }
    }

    // 获取日志条目
    getLogEntry() {
        return {
            timestamp: new Date().toISOString(),
            sessionStart: this.sessionStart.toISOString(),
            project: this.currentProject,
            fileChanges: [],
            recentFiles: [],
            commands: [],
            notes: []
        };
    }

    // 保存日志条目
    saveLogEntry(logEntry) {
        if (!this.currentProject) return;

        const projectDir = path.join(this.memoryDir, 'projects', this.currentProject);
        const today = new Date().toISOString().split('T')[0];
        const logFile = path.join(projectDir, 'logs', `${today}-development.jsonl`);

        const logLine = JSON.stringify(logEntry) + '\n';
        
        fs.appendFileSync(logFile, logLine, 'utf8');
        console.log(`📝 已记录开发活动: ${logEntry.timestamp}`);
    }

    // 记录命令执行
    recordCommand(command) {
        if (!this.currentProject) return;

        const logEntry = this.getLogEntry();
        logEntry.commands.push({
            command: command,
            timestamp: new Date().toISOString()
        });

        this.saveLogEntry(logEntry);
    }

    // 添加开发笔记
    addNote(note, type = 'general') {
        if (!this.currentProject) return;

        const logEntry = this.getLogEntry();
        logEntry.notes.push({
            type: type,
            content: note,
            timestamp: new Date().toISOString()
        });

        this.saveLogEntry(logEntry);
        console.log(`📝 已添加笔记: ${note}`);
    }

    // 更新项目状态
    updateProjectStatus(status) {
        if (!this.currentProject) return;

        const projectFile = path.join(this.memoryDir, 'projects', this.currentProject, 'project.md');
        
        try {
            let content = fs.readFileSync(projectFile, 'utf8');
            content = content.replace(/## 项目状态.*$/, `## 项目状态\n${status}`);
            fs.writeFileSync(projectFile, content);
            
            console.log(`📊 项目状态已更新: ${status}`);
        } catch (error) {
            console.log('无法更新项目状态:', error.message);
        }
    }

    // 记录任务完成
    recordTaskCompletion(taskName) {
        if (!this.currentProject) return;

        const todoFile = path.join(this.memoryDir, 'projects', this.currentProject, 'todo.md');
        
        try {
            let content = fs.readFileSync(todoFile, 'utf8');
            content = content.replace(/- \[ \] ${taskName}/g, `- [x] ${taskName}`);
            fs.writeFileSync(todoFile, content);
            
            this.addNote(`✅ 任务完成: ${taskName}`, 'completion');
            this.updateProjectStatus('🔄 开发中');
            
            console.log(`✅ 任务已标记完成: ${taskName}`);
        } catch (error) {
            console.log('无法更新任务状态:', error.message);
        }
    }

    // 添加新任务
    addTask(taskName, priority = 'normal') {
        if (!this.currentProject) return;

        const todoFile = path.join(this.memoryDir, 'projects', this.currentProject, 'todo.md');
        
        try {
            let content = fs.readFileSync(todoFile, 'utf8');
            const priorityMap = {
                'high': '🔥 高优先级',
                'normal': '📋 开发任务',
                'low': '📚 学习任务'
            };
            
            const prioritySection = priorityMap[priority] || '📋 开发任务';
            content = content.replace(
                new RegExp(`## ${prioritySection}`),
                `## ${prioritySection}\n- [ ] ${taskName}`
            );
            
            fs.writeFileSync(todoFile, content);
            
            this.addNote(`📋 新任务添加: ${taskName}`, 'task');
            console.log(`📋 新任务已添加: ${taskName}`);
        } catch (error) {
            console.log('无法添加任务:', error.message);
        }
    }

    // 生成项目进度报告
    generateProgressReport() {
        if (!this.currentProject) {
            return '未检测到活跃项目';
        }

        const projectDir = path.join(this.memoryDir, 'projects', this.currentProject);
        const todoFile = path.join(projectDir, 'todo.md');
        const projectFile = path.join(projectDir, 'project.md');
        
        try {
            const todoContent = fs.readFileSync(todoFile, 'utf8');
            const projectContent = fs.readFileSync(projectFile, 'utf8');
            
            const report = `# 项目进度报告 - ${this.currentProject}

## 📊 项目状态
${this.extractProjectStatus(projectContent)}

## ✅ 已完成任务
${this.extractCompletedTasks(todoContent)}

## 🔄 进行中任务
${this.extractPendingTasks(todoContent)}

## 📝 最近活动
${this.extractRecentActivity()}

## 📅 开发统计
- 会话开始: ${this.sessionStart.toLocaleString()}
- 当前时间: ${new Date().toLocaleString()}
- 运行时长: ${this.getDuration()}

## 🎯 下一步建议
${this.generateNextSteps(todoContent)}
`;

            return report;
        } catch (error) {
            return `生成报告时出错: ${error.message}`;
        }
    }

    // 提取项目状态
    extractProjectStatus(content) {
        const statusMatch = content.match(/## 项目状态\s*\n(.+?)(?=\n##|\n\*|$)/);
        return statusMatch ? statusMatch[1].trim() : '未知状态';
    }

    // 提取已完成任务
    extractCompletedTasks(content) {
        const completedMatches = content.match(/- \[x\] (.+)/g);
        return completedMatches ? completedMatches.map(task => `- ${task.replace('- [x] ', '')}`).join('\n') : '暂无已完成任务';
    }

    // 提取待办任务
    extractPendingTasks(content) {
        const pendingMatches = content.match(/- \[ \] (.+)/g);
        return pendingMatches ? pendingMatches.map(task => `- ${task.replace('- [ ] ', '')}`).join('\n') : '暂无待办任务';
    }

    // 提取最近活动
    extractRecentActivity() {
        const logFile = path.join(this.memoryDir, 'projects', this.currentProject, 'logs', 
            new Date().toISOString().split('T')[0] + '-development.jsonl');
        
        try {
            const content = fs.readFileSync(logFile, 'utf8');
            const entries = content.trim().split('\n').slice(-5);
            
            return entries.map(entry => {
                const data = JSON.parse(entry);
                return `- ${new Date(data.timestamp).toLocaleTimeString()}: ${data.commands?.[0]?.command || '开发活动'}`;
            }).join('\n');
        } catch (error) {
            return '暂无最近活动记录';
        }
    }

    // 获取运行时长
    getDuration() {
        const duration = new Date() - this.sessionStart;
        const hours = Math.floor(duration / 3600000);
        const minutes = Math.floor((duration % 3600000) / 60000);
        return `${hours}小时${minutes}分钟`;
    }

    // 生成下一步建议
    generateNextSteps(todoContent) {
        const highPriorityMatches = todoContent.match(/🔥 高优先级[\s\S]*?- \[ \] (.+)/g);
        if (highPriorityMatches && highPriorityMatches.length > 0) {
            return '1. 优先处理高优先级任务\n' + highPriorityMatches.slice(0, 3).map((task, index) => 
                `${index + 2}. ${task.replace(/.*- \[ \] /, '')}`).join('\n');
        }
        
        const pendingMatches = todoContent.match(/- \[ \] (.+)/g);
        if (pendingMatches && pendingMatches.length > 0) {
            return '1. ' + pendingMatches[0].replace(/- \[ \] /, '');
        }
        
        return '暂无明确任务，建议进行需求分析或技术调研';
    }
}

// 导出类
module.exports = DevRecorder;

// 如果直接运行此脚本
if (require.main === module) {
    const recorder = new DevRecorder();
    const action = process.argv[2];
    
    switch (action) {
        case 'record':
            recorder.recordFileChanges();
            break;
        case 'note':
            const note = process.argv[3] || '';
            recorder.addNote(note);
            break;
        case 'task':
            const task = process.argv[3] || '';
            const priority = process.argv[4] || 'normal';
            recorder.addTask(task, priority);
            break;
        case 'status':
            console.log(recorder.generateProgressReport());
            break;
        default:
            console.log('使用方法:');
            console.log('  node dev_recorder.js record    # 记录文件变更');
            console.log('  node dev_recorder.js note "笔记内容"  # 添加笔记');
            console.log('  node dev_recorder.js task "任务内容" [优先级]  # 添加任务');
            console.log('  node dev_recorder.js status   # 生成进度报告');
    }
}