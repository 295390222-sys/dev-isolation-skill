#!/usr/bin/env node

/**
 * 开发活动检测器
 * 双层触发模型：
 *   第一层 - 轻量检测（自动）：检测开发行为，给出建议提示
 *   第二层 - 明确触发（手动）：用户确认后才真正进入隔离
 */

const fs = require('fs');
const path = require('path');
const os = require('os');
const { exec } = require('child_process');
const util = require('util');

const execAsync = util.promisify(exec);

class TriggerDetector {
    constructor() {
        this.workspace = process.cwd();
        this.devKeywords = [
            // 中文关键词
            '开发', '编程', 'coding', 'debug', '修复', 'feature', '功能',
            '函数', '类', '组件', 'api', '数据库', '前端', '后端',
            'react', 'vue', 'node', 'python', 'java', 'go', 'rust',
            'git', 'commit', 'push', 'pull', 'branch', 'merge', 'clone',
            'npm', 'yarn', 'package.json', 'requirements.txt', 'pom.xml',
            '构建', '编译', '测试', '单元测试', '集成测试', '部署',
            '配置', '环境', '依赖', '模块', '包', '库', '框架',
            'bug', '错误', '异常', '问题', '故障', '优化', '重构',
            '文档', '注释', '说明', '教程', '示例', '示例代码',
            '设计', '架构', '结构', '接口', '协议', '格式', '规范',
            
            // 英文关键词
            'develop', 'code', 'program', 'debug', 'fix', 'feature', 'function',
            'class', 'component', 'api', 'database', 'frontend', 'backend',
            'javascript', 'typescript', 'html', 'css', 'scss', 'sass',
            'git', 'version', 'repository', 'github', 'gitlab', 'bitbucket',
            'install', 'uninstall', 'update', 'upgrade', 'remove', 'add',
            'create', 'new', 'make', 'build', 'compile', 'run', 'execute',
            'test', 'spec', 'mock', 'stub', 'coverage', 'lint', 'format',
            'deploy', 'production', 'staging', 'development', 'dev',
            'config', 'configuration', 'setting', 'environment', 'env',
            'dependency', 'module', 'package', 'library', 'framework',
            'error', 'exception', 'bug', 'issue', 'problem', 'fix',
            'optimize', 'refactor', 'improve', 'enhance', 'upgrade',
            'document', 'docs', 'comment', 'readme', 'guide', 'tutorial',
            'design', 'architecture', 'structure', 'interface', 'protocol',
            'style', 'theme', 'layout', 'template', 'boilerplate'
        ];
        
        this.filePatterns = [
            // 代码文件
            /\.js$/, /\.ts$/, /\.jsx$/, /\.tsx$/, /\.vue$/,
            /\.py$/, /\.java$/, /\.go$/, /\.rs$/, /\.c$/,
            /\.cpp$/, /\.h$/, /\.hpp$/, /\.cs$/, /\.php$/,
            /\.rb$/, /\.swift$/, /\.kt$/, /\.scala$/,
            
            // 配置文件
            /package\.json$/, /requirements\.txt$/, /pom\.xml$/,
            /build\.gradle$/, /composer\.json$/, /gemfile$/,
            /cargo\.toml$/, /go\.mod$/, /pyproject\.toml$/,
            /tsconfig\.json$/, /webpack\.config\.js$/, /vite\.config\.js$/,
            /dockerfile$/i, /docker-compose\.yml$/, /\.env$/,
            
            // 项目文件
            /readme\.md$/i, /license$/i, /contributing\.md$/i,
            /changelog\.md$/i, /\.gitignore$/, /\.gitattributes$/,
            
            // 文档文件
            /\.md$/i, /\.txt$/, /\.rst$/, /\.docx?$/,
            /\.pdf$/, /\.markdown$/i
        ];
    }

    // 检测是否为开发相关文件
    isDevFile(filename) {
        return this.filePatterns.some(pattern => pattern.test(filename));
    }

    // 检测命令是否为开发命令
    isDevCommand(command) {
        const cleanCommand = command.toLowerCase().trim();
        return this.devKeywords.some(keyword => 
            cleanCommand.includes(keyword.toLowerCase())
        );
    }

    // 检测当前目录是否为开发项目
    async isDevProject() {
        try {
            // 检查是否有package.json
            if (fs.existsSync(path.join(this.workspace, 'package.json'))) {
                return true;
            }
            
            // 检查是否有git仓库
            if (fs.existsSync(path.join(this.workspace, '.git'))) {
                return true;
            }
            
            // 检查是否有常见的项目文件
            const files = fs.readdirSync(this.workspace);
            const devFiles = files.filter(file => this.isDevFile(file));
            
            if (devFiles.length > 0) {
                return true;
            }
            
            // 检查是否有代码目录
            const commonDirs = ['src', 'lib', 'app', 'components', 'utils', 'api', 'bin'];
            const hasCodeDir = commonDirs.some(dir => 
                fs.existsSync(path.join(this.workspace, dir)) && 
                fs.statSync(path.join(this.workspace, dir)).isDirectory()
            );
            
            return hasCodeDir;
            
        } catch (error) {
            console.log('项目检测失败:', error.message);
            return false;
        }
    }

    // 获取最近的命令历史
    async getRecentCommands() {
        try {
            // 尝试读取bash历史
            const bashHistory = path.join(os.homedir(), '.bash_history');
            if (fs.existsSync(bashHistory)) {
                const history = fs.readFileSync(bashHistory, 'utf8');
                return history.split('\n')
                    .filter(line => line.trim())
                    .slice(-20) // 最近20条命令
                    .map(line => line.trim());
            }
            
            // 尝试读取zsh历史
            const zshHistory = path.join(os.homedir(), '.zsh_history');
            if (fs.existsSync(zshHistory)) {
                const history = fs.readFileSync(zshHistory, 'utf8');
                return history.split('\n')
                    .filter(line => line.trim())
                    .slice(-20)
                    .map(line => line.trim());
            }
            
            return [];
            
        } catch (error) {
            console.log('无法读取命令历史:', error.message);
            return [];
        }
    }

    // 分析最近命令
    async analyzeRecentCommands() {
        const commands = await this.getRecentCommands();
        const devCommands = commands.filter(cmd => this.isDevCommand(cmd));
        
        return {
            total: commands.length,
            devCommands: devCommands.length,
            devCommandRatio: commands.length > 0 ? devCommands.length / commands.length : 0,
            recentCommands: commands.slice(-5),
            devCommandExamples: devCommands.slice(-3)
        };
    }

    // 检测文件系统活动
    async detectFileSystemActivity() {
        try {
            const files = fs.readdirSync(this.workspace, { withFileTypes: true });
            const recentFiles = [];
            const oneMinuteAgo = new Date(Date.now() - 60000);
            
            for (const file of files) {
                try {
                    const filePath = path.join(this.workspace, file.name);
                    const stat = fs.statSync(filePath);
                    
                    if (stat.mtime > oneMinuteAgo) {
                        recentFiles.push({
                            name: file.name,
                            type: file.isDirectory() ? 'directory' : 'file',
                            modified: stat.mtime,
                            isDevFile: this.isDevFile(file.name)
                        });
                    }
                } catch (error) {
                    // 忽略无法访问的文件
                }
            }
            
            return recentFiles;
            
        } catch (error) {
            console.log('文件系统检测失败:', error.message);
            return [];
        }
    }

    // 检测是否需要建议进入开发隔离
    async shouldSuggestIsolation() {
        try {
            // 1. 检查是否为开发项目
            const isDevProject = await this.isDevProject();
            if (!isDevProject) {
                return {
                    shouldSuggest: false,
                    reason: '当前目录不是开发项目'
                };
            }
            
            // 2. 分析命令历史
            const commandAnalysis = await this.analyzeRecentCommands();
            
            // 3. 检测文件系统活动
            const fileActivity = await this.detectFileSystemActivity();
            const recentDevFiles = fileActivity.filter(f => f.isDevFile);
            
            // 4. 建议条件判断（更宽松的触发条件）
            const shouldSuggest = 
                commandAnalysis.devCommandRatio > 0.2 || // 20%以上是开发命令
                recentDevFiles.length > 1 || // 最近修改了1个以上开发文件
                (commandAnalysis.devCommands > 2 && fileActivity.length > 0); // 多个开发命令且有文件活动
            
            if (shouldSuggest) {
                return {
                    shouldSuggest: true,
                    reason: '检测到开发活动',
                    details: {
                        devCommands: commandAnalysis.devCommands,
                        totalCommands: commandAnalysis.total,
                        recentDevFiles: recentDevFiles.length,
                        recentFiles: fileActivity.length,
                        activityLevel: await this.getActivityLevel(),
                        examples: this.getSuggestionExamples(commandAnalysis, fileActivity)
                    }
                };
            }
            
            return {
                shouldSuggest: false,
                reason: '暂未检测到明显的开发活动'
            };
            
        } catch (error) {
            return {
                shouldSuggest: false,
                reason: `检测失败: ${error.message}`
            };
        }
    }

    // 生成建议信息
    generateSuggestion(details) {
        const { devCommands, totalCommands, recentDevFiles, recentFiles, activityLevel, examples } = details;
        
        const activityText = {
            'high': '🔥 高强度开发活动',
            'medium': '🔄 中等开发活动',
            'low': '📝 轻度开发活动',
            'minimal': '⏸️ 最小开发活动'
        }[activityLevel] || '📋 开发活动';
        
        const suggestion = `
🎯 检测到开发活动 - 建议进入 dev-isolation 模式

${activityText}

📊 活动统计：
- 开发命令: ${devCommands}/${totalCommands} 个
- 文件修改: ${recentDevFiles}/${recentFiles} 个

📝 检测到的活动：
${examples}
💡 建议：
是否进入 dev-isolation 模式？
这将创建独立的开发记忆，隔离上下文，记录项目进度。

确认请输入：/dev-isolate start [项目名称]
或输入：no 跳过
`;
        
        return suggestion;
    }
    
    // 获取建议示例
    getSuggestionExamples(commandAnalysis, fileActivity) {
        const examples = [];
        
        // 命令示例
        if (commandAnalysis.devCommandExamples.length > 0) {
            examples.push('📜 命令活动：');
            commandAnalysis.devCommandExamples.slice(0, 3).forEach(cmd => {
                examples.push(`  - ${cmd}`);
            });
        }
        
        // 文件示例
        const devFiles = fileActivity.filter(f => f.isDevFile).slice(0, 3);
        if (devFiles.length > 0) {
            examples.push('📁 文件活动：');
            devFiles.forEach(f => {
                examples.push(`  - ${f.name} (${f.type})`);
            });
        }
        
        return examples.join('\n');
    }
    
    // 检查是否已激活隔离
    isIsolationActive() {
        try {
            const memoryDir = path.join(process.cwd(), 'memory');
            const isolationFile = path.join(memoryDir, 'isolation-complete.txt');
            return fs.existsSync(isolationFile);
        } catch (error) {
            return false;
        }
    }
    
    // 检查是否需要启动记录（仅在隔离激活后）
    async shouldStartRecording() {
        try {
            // 只有在隔离激活时才启动记录
            if (!this.isIsolationActive()) {
                return false;
            }
            
            // 检查是否有活跃的开发项目
            const hasActiveProject = await this.isDevProject();
            if (!hasActiveProject) {
                return false;
            }
            
            // 检查是否有最近的开发活动
            const commandAnalysis = await this.analyzeRecentCommands();
            const fileActivity = await this.detectFileSystemActivity();
            
            return commandAnalysis.devCommands > 0 || fileActivity.length > 0;
            
        } catch (error) {
            console.log('记录检测失败:', error.message);
            return false;
        }
    }

    // 获取开发活动强度
    async getActivityLevel() {
        try {
            const commandAnalysis = await this.analyzeRecentCommands();
            const fileActivity = await this.detectFileSystemActivity();
            
            let score = 0;
            
            // 命令评分
            if (commandAnalysis.devCommandRatio > 0.5) score += 3;
            else if (commandAnalysis.devCommandRatio > 0.3) score += 2;
            else if (commandAnalysis.devCommandRatio > 0.1) score += 1;
            
            // 文件活动评分
            if (fileActivity.length > 5) score += 3;
            else if (fileActivity.length > 2) score += 2;
            else if (fileActivity.length > 0) score += 1;
            
            // 开发文件评分
            const devFiles = fileActivity.filter(f => f.isDevFile);
            if (devFiles.length > 3) score += 3;
            else if (devFiles.length > 1) score += 2;
            else if (devFiles.length > 0) score += 1;
            
            // 确定活动级别
            if (score >= 7) return 'high';
            if (score >= 4) return 'medium';
            if (score >= 2) return 'low';
            return 'minimal';
            
        } catch (error) {
            console.log('活动级别检测失败:', error.message);
            return 'minimal';
        }
    }

    // 生成检测报告
    async generateReport() {
        try {
            const isDevProject = await this.isDevProject();
            const commandAnalysis = await this.analyzeRecentCommands();
            const fileActivity = await this.detectFileSystemActivity();
            const activityLevel = await this.getActivityLevel();
            
            const report = `# 开发活动检测报告

## 📊 项目状态
- 开发项目: ${isDevProject ? '✅ 是' : '❌ 否'}
- 活动级别: ${this.getActivityLevelText(activityLevel)}

## 📜 命令分析
- 总命令数: ${commandAnalysis.total}
- 开发命令数: ${commandAnalysis.devCommands}
- 开发命令比例: ${(commandAnalysis.devCommandRatio * 100).toFixed(1)}%

### 最近命令
${commandAnalysis.recentCommands.map(cmd => `- ${cmd}`).join('\n')}

## 📁 文件活动
- 最近修改文件: ${fileActivity.length}
- 开发文件数: ${fileActivity.filter(f => f.isDevFile).length}

### 最近文件
${fileActivity.slice(0, 5).map(f => 
    `- ${f.name} (${f.type}, ${f.modified.toLocaleTimeString()})`
).join('\n')}

## 🎯 建议
${this.generateRecommendations(activityLevel, isDevProject)}
`;

            return report;
            
        } catch (error) {
            return `生成报告时出错: ${error.message}`;
        }
    }

    // 获取活动级别文本
    getActivityLevelText(level) {
        const levels = {
            'high': '🔥 高强度开发',
            'medium': '🔄 中等开发',
            'low': '📝 轻度开发',
            'minimal': '⏸️ 最小活动'
        };
        return levels[level] || '未知';
    }

    // 生成建议
    generateRecommendations(activityLevel, isDevProject) {
        if (!isDevProject) {
            return '建议切换到开发项目目录或初始化新的开发项目';
        }
        
        switch (activityLevel) {
            case 'high':
                return '建议启动开发隔离，创建独立的记忆环境\n建议使用 /dev-isolate start 开始隔离';
            case 'medium':
                return '建议启动开发记录，跟踪项目进度\n建议使用 /dev-status 查看状态';
            case 'low':
                return '轻度开发活动，可以继续记录\n建议定期查看项目进度';
            case 'minimal':
                return '检测到最小开发活动\n建议明确开发任务或切换项目';
            default:
                return '建议明确当前开发目标';
        }
    }
}

// 导出类
module.exports = TriggerDetector;

// 如果直接运行此脚本
if (require.main === module) {
    const detector = new TriggerDetector();
    const action = process.argv[2];
    
    switch (action) {
        case 'detect':
            detector.shouldSuggestIsolation().then(result => {
                if (result.shouldSuggest) {
                    console.log(detector.generateSuggestion(result.details));
                } else {
                    console.log(`暂不建议隔离: ${result.reason}`);
                }
            });
            break;
        case 'check':
            console.log(`隔离状态: ${detector.isIsolationActive() ? '已激活' : '未激活'}`);
            break;
        case 'record':
            detector.shouldStartRecording().then(shouldRecord => {
                console.log(`启动记录: ${shouldRecord ? '是' : '否'}`);
            });
            break;
        case 'activity':
            detector.getActivityLevel().then(level => {
                console.log(`活动级别: ${level}`);
            });
            break;
        case 'report':
            detector.generateReport().then(report => {
                console.log(report);
            });
            break;
        default:
            console.log('dev-isolation 触发检测器 (双层触发模型)');
            console.log('');
            console.log('使用方法:');
            console.log('  node trigger_detector.js detect   # 第一层：检测开发活动并给出建议');
            console.log('  node trigger_detector.js check    # 检查隔离是否已激活');
            console.log('  node trigger_detector.js record  # 检测是否需要启动记录（仅隔离后）');
            console.log('  node trigger_detector.js activity # 获取活动级别');
            console.log('  node trigger_detector.js report  # 生成检测报告');
            console.log('');
            console.log('触发流程:');
            console.log('  1. 自动检测到开发活动 → 给出建议提示');
            console.log('  2. 用户确认 → /dev-isolate start [项目名]');
            console.log('  3. 才真正进入隔离和记录');
    }
}