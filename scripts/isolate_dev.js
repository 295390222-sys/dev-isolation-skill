#!/usr/bin/env node

/**
 * 开发记忆隔离脚本
 * 创建全新的开发环境，隔离之前的记忆和聊天记录
 */

const fs = require('fs');
const path = require('path');
const os = require('os');

class DevIsolation {
    constructor() {
        this.workspace = process.cwd();
        this.memoryDir = path.join(this.workspace, 'memory');
        this.projectMemoryDir = path.join(this.memoryDir, 'projects');
        this.currentProject = null;
        this.timestamp = new Date().toISOString().split('T')[0];
    }

    // 检测是否为开发活动
    isDevActivity() {
        const devKeywords = [
            '开发', '编程', 'coding', 'debug', '修复', 'feature',
            'function', 'class', 'component', 'api', '数据库',
            '前端', '后端', 'react', 'vue', 'node', 'python',
            'git', 'commit', 'push', 'pull', 'branch', 'merge',
            'npm', 'yarn', 'package.json', 'requirements.txt'
        ];
        
        const recentCommands = this.getRecentCommands();
        return recentCommands.some(cmd => 
            devKeywords.some(keyword => cmd.toLowerCase().includes(keyword))
        );
    }

    // 获取最近的命令历史
    getRecentCommands() {
        try {
            const historyFile = path.join(os.homedir(), '.bash_history');
            if (fs.existsSync(historyFile)) {
                const history = fs.readFileSync(historyFile, 'utf8');
                return history.split('\n').slice(-10).filter(line => line.trim());
            }
        } catch (error) {
            console.log('无法读取命令历史:', error.message);
        }
        return [];
    }

    // 创建项目目录结构
    createProjectStructure(projectName) {
        const projectDir = path.join(this.projectMemoryDir, projectName);
        const dailyDir = path.join(projectDir, this.timestamp);
        
        // 确保目录存在
        fs.mkdirSync(projectDir, { recursive: true });
        fs.mkdirSync(dailyDir, { recursive: true });

        // 创建子目录
        const subdirs = ['logs', 'code', 'decisions', 'issues', 'todo'];
        subdirs.forEach(subdir => {
            fs.mkdirSync(path.join(dailyDir, subdir), { recursive: true });
        });

        return dailyDir;
    }

    // 创建空白记忆文件
    createBlankMemory(projectName, projectDir) {
        const memoryFile = path.join(projectDir, 'memory.md');
        const projectFile = path.join(projectDir, 'project.md');
        
        const memoryContent = `# 开发记忆 - ${projectName}
## 开始时间
${new Date().toISOString()}

## 项目状态
🔄 开发中

## 当前会话
- 开始时间: ${new Date().toLocaleString()}
- 上下文: 全新开发环境
- 记忆状态: 已隔离，无历史干扰

## 重要提醒
- 这是一个全新的开发会话
- 之前的记忆已被隔离保存
- 请专注于当前项目需求
`;

        const projectContent = `# 项目档案 - ${projectName}
## 项目概述
创建时间: ${new Date().toISOString()}
状态: 初始化中

## 项目需求
待补充...

## 技术栈
待确定...

## 文件结构
待记录...

## 开发进度
- 📋 需求分析
- 🔄 开发中
- ✅ 测试
- 🚀 部署

## 重要决策
待记录...

## 遇到的问题
待记录...

## 待办事项
- [ ] 明确项目需求
- [ ] 设计技术架构
- [ ] 搭建开发环境
- [ ] 实现核心功能
`;

        fs.writeFileSync(memoryFile, memoryContent);
        fs.writeFileSync(projectFile, projectContent);
    }

    // 创建开发日志模板
    createDevLogTemplate(projectDir) {
        const logFile = path.join(projectDir, 'logs', 'development-log.md');
        const template = `# 开发日志 - ${this.timestamp}

## 今日工作
待记录...

### 完成的任务
- [ ]

### 进行中的任务
- [ ]

### 遇到的问题
- [ ]

### 解决方案
- [ ]

## 代码变更
### 新增文件
- [ ]

### 修改文件
- [ ]

### 删除文件
- [ ]

## 下一步计划
1. 
2. 
3. 

## 重要发现
- 

## 需要帮助
- 
`;

        fs.writeFileSync(logFile, template);
    }

    // 创建todo管理文件
    createTodoManager(projectDir) {
        const todoFile = path.join(projectDir, 'todo.md');
        const template = `# 项目待办事项 - ${projectName}

## 🔥 高优先级
- [ ]

## 📋 开发任务
- [ ]

## 🧪 测试任务
- [ ]

## 🚀 部署任务
- [ ]

## 📚 学习任务
- [ ]

## 📝 备注
- 创建时间: ${new Date().toISOString()}
- 最后更新: ${new Date().toISOString()}
`;

        fs.writeFileSync(todoFile, template);
    }

    // 隔离之前的记忆
    isolatePreviousMemories() {
        const backupDir = path.join(this.memoryDir, `backup-${this.timestamp}`);
        
        if (fs.existsSync(this.memoryDir)) {
            fs.renameSync(this.memoryDir, backupDir);
            console.log(`✅ 之前的记忆已备份到: ${backupDir}`);
        }

        fs.mkdirSync(this.memoryDir, { recursive: true });
        console.log('✅ 创建了新的记忆目录');
    }

    // 主隔离流程
    async isolate(projectName = 'default-project') {
        try {
            console.log(`🚀 开始开发记忆隔离...`);
            console.log(`📁 项目名称: ${projectName}`);
            console.log(`🕒 时间戳: ${this.timestamp}`);

            // 1. 隔离之前的记忆
            this.isolatePreviousMemories();

            // 2. 创建项目结构
            const projectDir = this.createProjectStructure(projectName);
            console.log(`✅ 创建项目目录: ${projectDir}`);

            // 3. 创建空白记忆文件
            this.createBlankMemory(projectName, projectDir);
            console.log(`✅ 创建项目记忆文件`);

            // 4. 创建开发日志模板
            this.createDevLogTemplate(projectDir);
            console.log(`✅ 创建开发日志模板`);

            // 5. 创建待办事项管理
            this.createTodoManager(projectDir);
            console.log(`✅ 创建待办事项管理`);

            // 6. 创建隔离完成标志
            const isolationComplete = path.join(this.memoryDir, 'isolation-complete.txt');
            fs.writeFileSync(isolationComplete, `开发记忆隔离完成\n项目: ${projectName}\n时间: ${new Date().toISOString()}\n状态: 已隔离，可开始开发`);
            
            console.log('🎉 开发记忆隔离完成！');
            console.log('📝 提示: 现在可以开始开发工作，系统将自动记录进度');
            console.log('🔄 使用 `/dev-status` 查看项目状态');
            console.log('📋 使用 `/dev-todo` 查看待办事项');

            return {
                success: true,
                projectDir,
                timestamp: this.timestamp,
                message: '开发记忆隔离完成'
            };

        } catch (error) {
            console.error('❌ 隔离过程中出现错误:', error.message);
            return {
                success: false,
                error: error.message
            };
        }
    }

    // 检查是否需要触发隔离
    shouldTrigger() {
        return this.isDevActivity() && !this.isAlreadyIsolated();
    }

    // 检查是否已经隔离
    isAlreadyIsolated() {
        const isolationFile = path.join(this.memoryDir, 'isolation-complete.txt');
        return fs.existsSync(isolationFile);
    }
}

// 导出类
module.exports = DevIsolation;

// 如果直接运行此脚本
if (require.main === module) {
    const isolation = new DevIsolation();
    const projectName = process.argv[2] || 'default-project';
    
    isolation.isolate(projectName)
        .then(result => {
            if (result.success) {
                console.log('隔离成功完成');
                process.exit(0);
            } else {
                console.error('隔离失败:', result.error);
                process.exit(1);
            }
        })
        .catch(error => {
            console.error('脚本执行错误:', error);
            process.exit(1);
        });
}