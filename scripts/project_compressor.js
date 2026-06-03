#!/usr/bin/env node

/**
 * 项目摘要压缩器
 * 自动生成PROJECT_STATE.md，保持上下文简洁
 */

const fs = require('fs');
const path = require('path');

class ProjectCompressor {
    constructor() {
        this.workspace = process.cwd();
        this.memoryDir = path.join(this.workspace, 'memory');
        this.projectDir = this.detectProjectDirectory();
        this.compressionInterval = 24 * 60 * 60 * 1000; // 24小时
        this.maxLogSize = 1000; // 最大日志条目数
        this.maxMemoryAge = 30; // 最大记忆保留天数
    }

    // 检测项目目录
    detectProjectDirectory() {
        try {
            const projects = fs.readdirSync(path.join(this.memoryDir, 'projects'), { withFileTypes: true })
                .filter(dirent => dirent.isDirectory())
                .map(dirent => dirent.name);

            if (projects.length > 0) {
                return projects[projects.length - 1]; // 最新项目
            }
        } catch (error) {
            console.log('未检测到项目目录');
        }
        return null;
    }

    // 主压缩流程
    async compress() {
        if (!this.projectDir) {
            console.log('未检测到项目，跳过压缩');
            return;
        }

        try {
            console.log('🗜️ 开始项目压缩...');
            
            // 1. 生成项目状态摘要
            const projectState = await this.generateProjectState();
            
            // 2. 压缩开发日志
            await this.compressDevelopmentLogs();
            
            // 3. 清理旧记忆
            await this.cleanupOldMemories();
            
            // 4. 更新项目档案
            await this.updateProjectArchive(projectState);
            
            console.log('✅ 项目压缩完成');
            
        } catch (error) {
            console.log('❌ 压缩过程中出现错误:', error.message);
        }
    }

    // 生成项目状态摘要
    async generateProjectState() {
        console.log('📊 生成项目状态摘要...');
        
        const projectDir = path.join(this.memoryDir, 'projects', this.projectDir);
        const projectFile = path.join(projectDir, 'project.md');
        const todoFile = path.join(projectDir, 'todo.md');
        const logsDir = path.join(projectDir, 'logs');
        
        // 读取项目信息
        const projectInfo = this.readProjectFile(projectFile);
        const todoInfo = this.readTodoFile(todoFile);
        const recentLogs = await this.getRecentLogs(logsDir);
        
        // 生成架构信息
        const architecture = this.detectArchitecture();
        
        // 生成当前问题
        const currentIssues = await this.detectCurrentIssues();
        
        // 生成最近修改
        const recentChanges = await this.getRecentChanges(recentLogs);
        
        // 生成禁止事项
        const forbiddenItems = this.getForbiddenItems();
        
        const projectState = {
            metadata: {
                timestamp: new Date().toISOString(),
                project_name: this.projectDir,
                compression_cycle: this.getCompressionCycle()
            },
            architecture: architecture,
            completed_features: projectInfo.completed || [],
            current_issues: currentIssues,
            recent_changes: recentChanges,
            todo_status: todoInfo,
            forbidden_items: forbiddenItems,
            next_steps: this.generateNextSteps(todoInfo, recentLogs),
            risk_assessment: this.assessRisks(recentLogs, currentIssues)
        };
        
        // 保存PROJECT_STATE.md
        const stateFile = path.join(projectDir, 'PROJECT_STATE.md');
        fs.writeFileSync(stateFile, this.formatProjectState(projectState));
        
        console.log(`✅ 项目状态摘要已保存: ${stateFile}`);
        return projectState;
    }

    // 读取项目文件
    readProjectFile(filePath) {
        try {
            const content = fs.readFileSync(filePath, 'utf8');
            const completed = content.match(/- \[x\] (.+)/g) || [];
            const inProgress = content.match(/- \[ \] (.+)/g) || [];
            
            return {
                completed: completed.map(item => item.replace('- [x] ', '')),
                inProgress: inProgress.map(item => item.replace('- [ ] ', ''))
            };
        } catch (error) {
            return { completed: [], inProgress: [] };
        }
    }

    // 读取待办文件
    readTodoFile(filePath) {
        try {
            const content = fs.readFileSync(filePath, 'utf8');
            const highPriority = (content.match(/🔥 高优先级[\s\S]*?- \[ \] (.+)/g) || []).map(item => item.replace(/.*- \[ \] /, ''));
            const normalTasks = (content.match(/📋 开发任务[\s\S]*?- \[ \] (.+)/g) || []).map(item => item.replace(/.*- \[ \] /, ''));
            const completed = (content.match(/- \[x\] (.+)/g) || []).map(item => item.replace('- [x] ', ''));
            
            return {
                high_priority: highPriority,
                normal_tasks: normalTasks,
                completed: completed
            };
        } catch (error) {
            return { high_priority: [], normal_tasks: [], completed: [] };
        }
    }

    // 获取最近的日志
    async getRecentLogs(logsDir) {
        try {
            const logFiles = fs.readdirSync(logsDir)
                .filter(file => file.endsWith('-development.jsonl'))
                .sort()
                .reverse();
            
            const recentLogs = [];
            const maxEntries = 100; // 读取最近100条日志
            
            for (const logFile of logFiles) {
                const filePath = path.join(logsDir, logFile);
                const content = fs.readFileSync(filePath, 'utf8');
                const entries = content.trim().split('\n').slice(0, maxEntries);
                
                for (const entry of entries) {
                    if (entry.trim()) {
                        try {
                            recentLogs.push(JSON.parse(entry));
                        } catch (error) {
                            // 忽略解析错误的日志
                        }
                    }
                }
            }
            
            return recentLogs.slice(0, maxEntries);
        } catch (error) {
            return [];
        }
    }

    // 检测项目架构
    detectArchitecture() {
        const architecture = {
            framework: 'Unknown',
            router: 'Unknown',
            deploy_target: 'Unknown',
            runtime: 'Unknown',
            package_manager: 'Unknown'
        };
        
        // 检测框架
        if (fs.existsSync('package.json')) {
            const packageJson = JSON.parse(fs.readFileSync('package.json', 'utf8'));
            
            if (packageJson.dependencies?.['next'] || packageJson.devDependencies?.['next']) {
                architecture.framework = 'Next.js';
                architecture.router = fs.existsSync('src/app') ? 'App Router' : 'Pages Router';
            } else if (packageJson.dependencies?.['nuxt'] || packageJson.devDependencies?.['nuxt']) {
                architecture.framework = 'Nuxt.js';
                architecture.router = 'File-based';
            } else if (packageJson.dependencies?.['react'] || packageJson.devDependencies?.['react']) {
                architecture.framework = 'React';
                architecture.router = 'React Router';
            } else if (packageJson.dependencies?.['vue'] || packageJson.devDependencies?.['vue']) {
                architecture.framework = 'Vue.js';
                architecture.router = 'Vue Router';
            }
            
            // 检测包管理器
            if (fs.existsSync('yarn.lock')) {
                architecture.package_manager = 'Yarn';
            } else if (fs.existsSync('pnpm-lock.yaml')) {
                architecture.package_manager = 'pnpm';
            } else {
                architecture.package_manager = 'npm';
            }
        }
        
        // 检测部署配置
        if (fs.existsSync('vercel.json')) {
            architecture.deploy_target = 'Vercel';
        } else if (fs.existsSync('netlify.toml')) {
            architecture.deploy_target = 'Netlify';
        } else if (fs.existsSync('dockerfile')) {
            architecture.deploy_target = 'Docker';
        }
        
        // 检测运行时
        if (fs.existsSync('next.config.js') && fs.existsSync('src/app')) {
            architecture.runtime = 'Edge Functions';
        } else if (fs.existsSync('server.js') || fs.existsSync('index.js')) {
            architecture.runtime = 'Node.js';
        }
        
        return architecture;
    }

    // 检测当前问题
    async detectCurrentIssues() {
        const issues = [];
        
        try {
            // 检查错误日志
            const logsDir = path.join(this.memoryDir, 'projects', this.projectDir, 'logs');
            const logFiles = fs.readdirSync(logsDir).filter(file => file.endsWith('-development.jsonl'));
            
            for (const logFile of logFiles) {
                const filePath = path.join(logsDir, logFile);
                const content = fs.readFileSync(filePath, 'utf8');
                const entries = content.trim().split('\n');
                
                for (const entry of entries) {
                    if (entry.trim()) {
                        try {
                            const log = JSON.parse(entry);
                            if (log.notes) {
                                log.notes.forEach(note => {
                                    if (note.includes('问题') || note.includes('错误') || note.includes('失败') || note.includes('🐛')) {
                                        issues.push({
                                            type: 'development_issue',
                                            description: note,
                                            timestamp: log.timestamp
                                        });
                                    }
                                });
                            }
                        } catch (error) {
                            // 忽略解析错误
                        }
                    }
                }
            }
            
            // 检查文件系统问题
            if (fs.existsSync('node_modules')) {
                const nodeModulesSize = this.getDirectorySize('node_modules');
                if (nodeModulesSize > 100 * 1024 * 1024) { // 100MB
                    issues.push({
                        type: 'performance_issue',
                        description: 'node_modules 过大，可能影响构建性能',
                        timestamp: new Date().toISOString()
                    });
                }
            }
            
        } catch (error) {
            issues.push({
                type: 'detection_error',
                description: `问题检测失败: ${error.message}`,
                timestamp: new Date().toISOString()
            });
        }
        
        return issues;
    }

    // 获取目录大小
    getDirectorySize(dirPath) {
        try {
            const files = fs.readdirSync(dirPath);
            let totalSize = 0;
            
            for (const file of files) {
                const filePath = path.join(dirPath, file);
                const stat = fs.statSync(filePath);
                if (stat.isDirectory()) {
                    totalSize += this.getDirectorySize(filePath);
                } else {
                    totalSize += stat.size;
                }
            }
            
            return totalSize;
        } catch (error) {
            return 0;
        }
    }

    // 获取最近修改
    async getRecentChanges(logs) {
        const changes = [];
        const recentLogs = logs.slice(-20); // 最近20条日志
        
        for (const log of recentLogs) {
            if (log.fileChanges && log.fileChanges.length > 0) {
                log.fileChanges.forEach(fileChange => {
                    changes.push({
                        type: 'file_change',
                        file: fileChange,
                        timestamp: log.timestamp
                    });
                });
            }
            
            if (log.notes && log.notes.length > 0) {
                log.notes.forEach(note => {
                    if (note.includes('✅') || note.includes('🔄') || note.includes('📝')) {
                        changes.push({
                            type: 'development_note',
                            description: note,
                            timestamp: log.timestamp
                        });
                    }
                });
            }
        }
        
        return changes.slice(0, 10); // 返回最近10个变更
    }

    // 获取禁止事项
    getForbiddenItems() {
        const forbidden = [];
        
        try {
            const dangerFile = path.join(this.workspace, 'danger_rules.json');
            if (fs.existsSync(dangerFile)) {
                const dangerRules = JSON.parse(fs.readFileSync(dangerFile, 'utf8'));
                
                // 添加删除规则
                Object.entries(dangerRules.delete_rules).forEach(([pattern, reason]) => {
                    forbidden.push({
                        type: 'delete',
                        pattern: pattern,
                        reason: reason
                    });
                });
                
                // 添加修改规则
                Object.entries(dangerRules.modify_rules).forEach(([pattern, reason]) => {
                    forbidden.push({
                        type: 'modify',
                        pattern: pattern,
                        reason: reason
                    });
                });
            }
            
            // 添加架构锁定
            const archFile = path.join(this.workspace, 'architecture_lock.json');
            if (fs.existsSync(archFile)) {
                const archLock = JSON.parse(fs.readFileSync(archFile, 'utf8'));
                Object.entries(archLock.forbidden_changes).forEach(([key, reason]) => {
                    forbidden.push({
                        type: 'architecture',
                        change: key,
                        reason: reason
                    });
                });
            }
            
        } catch (error) {
            forbidden.push({
                type: 'error',
                description: `无法加载禁止事项: ${error.message}`
            });
        }
        
        return forbidden;
    }

    // 生成下一步建议
    generateNextSteps(todoInfo, logs) {
        const steps = [];
        
        // 高优先级任务
        if (todoInfo.high_priority.length > 0) {
            steps.push({
                priority: 'high',
                task: todoInfo.high_priority[0],
                reason: '高优先级任务需要立即处理'
            });
        }
        
        // 进行中的任务
        if (todoInfo.normal_tasks.length > 0) {
            steps.push({
                priority: 'medium',
                task: todoInfo.normal_tasks[0],
                reason: '继续进行中的开发任务'
            });
        }
        
        // 基于最近活动的建议
        const recentCommands = logs.slice(-5).map(log => log.commands).flat();
        if (recentCommands.some(cmd => cmd.includes('test'))) {
            steps.push({
                priority: 'medium',
                task: '运行测试并修复失败的测试',
                reason: '检测到测试相关活动'
            });
        }
        
        if (recentCommands.some(cmd => cmd.includes('build'))) {
            steps.push({
                priority: 'low',
                task: '验证构建产物',
                reason: '检测到构建活动'
            });
        }
        
        return steps;
    }

    // 风险评估
    assessRisks(logs, issues) {
        const riskScore = 0;
        const riskFactors = [];
        
        // 基于问题数量评估
        if (issues.length > 5) {
            riskFactors.push({
                type: 'high_issue_count',
                level: 'high',
                description: '问题数量较多，需要关注'
            });
        }
        
        // 基于错误日志评估
        const errorLogs = logs.filter(log => 
            log.notes && log.notes.some(note => 
                note.includes('错误') || note.includes('失败') || note.includes('🐛')
            )
        );
        
        if (errorLogs.length > 3) {
            riskFactors.push({
                type: 'frequent_errors',
                level: 'medium',
                description: '错误日志较多，需要修复'
            });
        }
        
        // 基于文件变更评估
        const recentChanges = logs.slice(-10).filter(log => log.fileChanges && log.fileChanges.length > 5);
        if (recentChanges.length > 0) {
            riskFactors.push({
                type: 'high_change_rate',
                level: 'medium',
                description: '文件变更频繁，可能影响稳定性'
            });
        }
        
        return {
            score: riskFactors.length,
            factors: riskFactors,
            overall_level: riskFactors.length > 3 ? 'high' : riskFactors.length > 1 ? 'medium' : 'low'
        };
    }

    // 格式化项目状态
    formatProjectState(state) {
        return `# 项目状态摘要 - ${state.metadata.project_name}

## 📊 基本信息
- **项目名称**: ${state.metadata.project_name}
- **压缩时间**: ${new Date(state.metadata.timestamp).toLocaleString()}
- **压缩周期**: ${state.metadata.compression_cycle}

## 🏗️ 当前架构
- **框架**: ${state.architecture.framework}
- **路由**: ${state.architecture.router}
- **部署**: ${state.architecture.deploy_target}
- **运行时**: ${state.architecture.runtime}
- **包管理器**: ${state.architecture.package_manager}

## ✅ 已完成功能
${state.completed_features.map(feature => `- ${feature}`).join('\n')}

## 🚨 当前问题
${state.current_issues.map(issue => `- ${issue.description} (${new Date(issue.timestamp).toLocaleDateString()})`).join('\n')}

## 📝 最近修改
${state.recent_changes.map(change => `- ${change.description || change.file} (${new Date(change.timestamp).toLocaleDateString()})`).join('\n')}

## 📋 待办状态
### 🔥 高优先级
${state.todo_status.high_priority.map(task => `- [ ] ${task}`).join('\n')}

### 📋 开发任务
${state.todo_status.normal_tasks.map(task => `- [ ] ${task}`).join('\n')}

### ✅ 已完成
${state.todo_status.completed.map(task => `- [x] ${task}`).join('\n')}

## 🚫 禁止事项
${state.forbidden_items.map(item => `- ${item.reason} (${item.pattern || item.change})`).join('\n')}

## 🎯 下一步计划
${state.next_steps.map(step => `${step.priority === 'high' ? '🔥' : step.priority === 'medium' ? '🔄' : '📋'} ${step.task} - ${step.reason}`).join('\n')}

## ⚠️ 风险评估
- **风险等级**: ${state.risk_assessment.overall_level}
- **风险因子**: ${state.risk_assessment.factors.length}个
- **详细风险**:
${state.risk_assessment.factors.map(factor => `- ${factor.description} (${factor.level})`).join('\n')}

---
*此摘要由开发记忆隔离技能自动生成*
`;
    }

    // 压缩开发日志
    async compressDevelopmentLogs() {
        console.log('🗜️ 压缩开发日志...');
        
        const logsDir = path.join(this.memoryDir, 'projects', this.projectDir, 'logs');
        const logFiles = fs.readdirSync(logsDir).filter(file => file.endsWith('-development.jsonl'));
        
        for (const logFile of logFiles) {
            const filePath = path.join(logsDir, logFile);
            const content = fs.readFileSync(filePath, 'utf8');
            const entries = content.trim().split('\n');
            
            if (entries.length > this.maxLogSize) {
                // 保留最近的日志
                const recentEntries = entries.slice(-this.maxLogSize);
                const compressedContent = recentEntries.join('\n') + '\n';
                
                fs.writeFileSync(filePath, compressedContent);
                console.log(`✅ 压缩日志文件: ${logFile}`);
            }
        }
    }

    // 清理旧记忆
    async cleanupOldMemories() {
        console.log('🧹 清理旧记忆...');
        
        const projectsDir = path.join(this.memoryDir, 'projects');
        const projects = fs.readdirSync(projectsDir, { withFileTypes: true })
            .filter(dirent => dirent.isDirectory())
            .map(dirent => dirent.name);
        
        const cutoffDate = new Date(Date.now() - this.maxMemoryAge * 24 * 60 * 60 * 1000);
        
        for (const project of projects) {
            const projectDir = path.join(projectsDir, project);
            const stats = fs.statSync(projectDir);
            
            if (stats.mtime < cutoffDate && project !== this.projectDir) {
                // 备份后删除
                const backupDir = path.join(this.memoryDir, 'archive', project);
                fs.renameSync(projectDir, backupDir);
                console.log(`✅ 已归档旧项目: ${project}`);
            }
        }
    }

    // 更新项目档案
    async updateProjectArchive(projectState) {
        const archiveFile = path.join(this.memoryDir, 'projects', this.projectDir, 'project_archive.json');
        
        const archive = {
            last_compressed: new Date().toISOString(),
            compression_cycle: this.getCompressionCycle(),
            state_summary: {
                completed_features: projectState.completed_features.length,
                current_issues: projectState.current_issues.length,
                todo_tasks: projectState.todo_status.high_priority.length + projectState.todo_status.normal_tasks.length,
                risk_level: projectState.risk_assessment.overall_level
            },
            next_steps: projectState.next_steps.slice(0, 3)
        };
        
        fs.writeFileSync(archiveFile, JSON.stringify(archive, null, 2));
        console.log(`✅ 项目档案已更新: ${archiveFile}`);
    }

    // 获取压缩周期
    getCompressionCycle() {
        const now = new Date();
        const cycle = Math.floor(now.getTime() / this.compressionInterval);
        return cycle;
    }

    // 检查是否需要压缩
    shouldCompress() {
        try {
            const archiveFile = path.join(this.memoryDir, 'projects', this.projectDir, 'project_archive.json');
            if (fs.existsSync(archiveFile)) {
                const archive = JSON.parse(fs.readFileSync(archiveFile, 'utf8'));
                const lastCompressed = new Date(archive.last_compressed);
                const now = new Date();
                const timeSinceLastCompress = now.getTime() - lastCompressed.getTime();
                
                return timeSinceLastCompress > this.compressionInterval;
            }
        } catch (error) {
            console.log('压缩检查失败:', error.message);
        }
        
        return true;
    }

    // 自动压缩检查
    async autoCompressIfNeeded() {
        if (this.shouldCompress()) {
            console.log('🕐 达到压缩时间，开始自动压缩...');
            await this.compress();
        } else {
            console.log('⏰ 未达到压缩时间，跳过压缩');
        }
    }
}

// 导出类
module.exports = ProjectCompressor;

// 如果直接运行此脚本
if (require.main === module) {
    const compressor = new ProjectCompressor();
    
    if (process.argv[2] === 'compress') {
        compressor.compress().then(() => {
            console.log('压缩完成');
        });
    } else if (process.argv[2] === 'auto') {
        compressor.autoCompressIfNeeded().then(() => {
            console.log('自动压缩检查完成');
        });
    } else if (process.argv[2] === 'status') {
        console.log('压缩状态:', compressor.shouldCompress());
    } else {
        console.log('使用方法:');
        console.log('  node project_compressor.js compress  # 执行压缩');
        console.log('  node project_compressor.js auto     # 自动检查并压缩');
        console.log('  node project_compressor.js status   # 检查压缩状态');
    }
}