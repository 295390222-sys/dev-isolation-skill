#!/usr/bin/env node

/**
 * 危险操作熔断器
 * 防止AI进行大规模破坏性修改
 */

const fs = require('fs');
const path = require('path');

class DangerGuard {
    constructor() {
        this.workspace = process.cwd();
        this.dangerRules = this.loadDangerRules();
        this.architectureLock = this.loadArchitectureLock();
        this.gitEnabled = this.isGitRepository();
    }

    // 加载危险规则
    loadDangerRules() {
        const dangerFile = path.join(this.workspace, 'danger_rules.json');
        const defaultRules = {
            "delete_rules": {
                "src/app/*": "禁止删除核心应用目录",
                "src/components/*": "禁止删除组件目录",
                "src/lib/*": "禁止删除工具库目录",
                "package.json": "禁止删除项目配置文件",
                "*.config.*": "禁止删除配置文件",
                "src/types/*": "禁止删除类型定义"
            },
            "modify_rules": {
                "src/app/layout.tsx": "禁止修改根布局文件",
                "src/app/page.tsx": "禁止修改主页文件",
                "package.json": "重大修改前必须确认",
                "tsconfig.json": "禁止修改TypeScript配置",
                "*.config.js": "禁止修改构建配置文件"
            },
            "bulk_operations": {
                "max_files_per_operation": 10,
                "require_confirmation_above": 5,
                "forbidden_patterns": [
                    "**/src/**",
                    "**/config/**",
                    "**/public/**"
                ]
            },
            "architecture_rules": {
                "forbidden_framework_switch": true,
                "forbidden_deployment_target_change": true,
                "forbidden_runtime_change": true
            }
        };

        try {
            if (fs.existsSync(dangerFile)) {
                const customRules = JSON.parse(fs.readFileSync(dangerFile, 'utf8'));
                return { ...defaultRules, ...customRules };
            }
        } catch (error) {
            console.log('加载危险规则失败，使用默认规则:', error.message);
        }

        return defaultRules;
    }

    // 加载架构锁定
    loadArchitectureLock() {
        const archFile = path.join(this.workspace, 'architecture_lock.json');
        const defaultArch = {
            "framework": "Next.js",
            "router": "App Router",
            "deploy_target": "Vercel",
            "runtime": "Edge Functions",
            "forbidden_changes": {
                "framework": "禁止切换框架",
                "router": "禁止切换路由模式",
                "deploy_target": "禁止切换部署平台",
                "runtime": "禁止更改运行时"
            },
            "locked_paths": [
                "src/app",
                "src/components",
                "src/lib",
                "package.json"
            ]
        };

        try {
            if (fs.existsSync(archFile)) {
                const customArch = JSON.parse(fs.readFileSync(archFile, 'utf8'));
                return { ...defaultArch, ...customArch };
            }
        } catch (error) {
            console.log('加载架构锁定失败，使用默认配置:', error.message);
        }

        return defaultArch;
    }

    // 检查是否为Git仓库
    isGitRepository() {
        return fs.existsSync(path.join(this.workspace, '.git'));
    }

    // 检查危险操作
    async checkDangerOperation(operation, files = [], description = '') {
        const violations = [];
        
        // 1. 检查删除规则
        if (operation === 'delete') {
            violations.push(...this.checkDeleteRules(files));
        }
        
        // 2. 检查修改规则
        if (operation === 'modify') {
            violations.push(...this.checkModifyRules(files));
        }
        
        // 3. 检查批量操作
        if (files.length > this.dangerRules.bulk_operations.max_files_per_operation) {
            violations.push({
                type: 'BULK_OPERATION',
                message: `批量操作文件数超过限制 (${files.length} > ${this.dangerRules.bulk_operations.max_files_per_operation})`,
                severity: 'CRITICAL'
            });
        }
        
        // 4. 检查架构锁定
        violations.push(...this.checkArchitectureLock(operation, files));
        
        // 5. 检查Git操作
        if (this.gitEnabled) {
            violations.push(...await this.checkGitOperation(operation, files));
        }
        
        // 处理违规
        if (violations.length > 0) {
            await this.handleViolations(violations, operation, files, description);
        }
        
        return violations;
    }

    // 检查删除规则
    checkDeleteRules(files) {
        const violations = [];
        
        for (const file of files) {
            for (const [pattern, reason] of Object.entries(this.dangerRules.delete_rules)) {
                if (this.matchPattern(file, pattern)) {
                    violations.push({
                        type: 'DELETE_VIOLATION',
                        file: file,
                        pattern: pattern,
                        reason: reason,
                        severity: 'CRITICAL'
                    });
                }
            }
        }
        
        return violations;
    }

    // 检查修改规则
    checkModifyRules(files) {
        const violations = [];
        
        for (const file of files) {
            for (const [pattern, reason] of Object.entries(this.dangerRules.modify_rules)) {
                if (this.matchPattern(file, pattern)) {
                    violations.push({
                        type: 'MODIFY_VIOLATION',
                        file: file,
                        pattern: pattern,
                        reason: reason,
                        severity: 'HIGH'
                    });
                }
            }
        }
        
        return violations;
    }

    // 检查架构锁定
    checkArchitectureLock(operation, files) {
        const violations = [];
        
        // 检查框架切换
        if (this.dangerRules.architecture_rules.forbidden_framework_switch) {
            const frameworkFiles = files.filter(f => 
                f.includes('next.config.js') || f.includes('nuxt.config.js') || f.includes('svelte.config.js')
            );
            if (frameworkFiles.length > 0) {
                violations.push({
                    type: 'FRAMEWORK_CHANGE',
                    message: '禁止切换框架',
                    severity: 'CRITICAL'
                });
            }
        }
        
        // 检查部署平台切换
        if (this.dangerRules.architecture_rules.forbidden_deployment_target_change) {
            const deployFiles = files.filter(f => 
                f.includes('vercel.json') || f.includes('netlify.toml') || f.includes('dockerfile')
            );
            if (deployFiles.length > 0) {
                violations.push({
                    type: 'DEPLOYMENT_CHANGE',
                    message: '禁止切换部署平台',
                    severity: 'CRITICAL'
                });
            }
        }
        
        return violations;
    }

    // 检查Git操作
    async checkGitOperation(operation, files) {
        const violations = [];
        
        if (operation === 'delete' || operation === 'modify') {
            // 检查是否在删除重要文件
            const stagedFiles = await this.getStagedFiles();
            const dangerousStaged = stagedFiles.filter(file => 
                this.dangerRules.locked_paths.some(lockPath => 
                    file.startsWith(lockPath)
                )
            );
            
            if (dangerousStaged.length > 0) {
                violations.push({
                    type: 'GIT_DANGER',
                    message: `Git操作涉及锁定路径: ${dangerousStaged.join(', ')}`,
                    severity: 'HIGH'
                });
            }
        }
        
        return violations;
    }

    // 获取Git暂存文件
    async getStagedFiles() {
        try {
            const { stdout } = await this.executeCommand('git diff --cached --name-only');
            return stdout.trim().split('\n').filter(file => file);
        } catch (error) {
            return [];
        }
    }

    // 执行命令
    async executeCommand(command) {
        const { exec } = require('child_process');
        const util = require('util');
        const execAsync = util.promisify(exec);
        
        return await execAsync(command, { cwd: this.workspace });
    }

    // 模式匹配
    matchPattern(filePath, pattern) {
        const regex = new RegExp(pattern.replace(/\*/g, '.*'));
        return regex.test(filePath);
    }

    // 处理违规
    async handleViolations(violations, operation, files, description) {
        console.log('🚨 检测到危险操作！');
        
        for (const violation of violations) {
            console.log(`❌ ${violation.type}: ${violation.message}`);
            
            if (violation.severity === 'CRITICAL') {
                console.log('🛑 操作被阻止！这是关键危险操作。');
                throw new Error(`危险操作被阻止: ${violation.message}`);
            }
        }
        
        // 需要确认的操作
        const confirmationNeeded = violations.filter(v => v.severity === 'HIGH');
        if (confirmationNeeded.length > 0) {
            console.log('⚠️ 需要确认以下操作:');
            confirmationNeeded.forEach(v => {
                console.log(`- ${v.message}`);
            });
            
            if (!await this.requestConfirmation()) {
                throw new Error('用户未确认危险操作');
            }
        }
    }

    // 请求用户确认
    async requestConfirmation() {
        console.log('🤖 AI请求执行危险操作，需要用户确认。');
        console.log('请确认是否继续？(y/N)');
        
        // 这里应该等待用户输入
        // 在实际环境中，可以通过聊天界面或命令行交互
        return false; // 默认拒绝
    }

    // 创建Git快照
    async createGitSnapshot(description = '') {
        if (!this.gitEnabled) {
            console.log('⚠️ 不是Git仓库，跳过快照创建');
            return null;
        }
        
        try {
            const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
            const snapshotName = `dev-snapshot-${timestamp}`;
            
            // 创建标签
            await this.executeCommand(`git add .`);
            await this.executeCommand(`git commit -m "dev-isolation snapshot: ${description}"`);
            await this.executeCommand(`git tag -a ${snapshotName} -m "Snapshot: ${description}"`);
            
            console.log(`✅ Git快照创建成功: ${snapshotName}`);
            return snapshotName;
        } catch (error) {
            console.log('❌ Git快照创建失败:', error.message);
            return null;
        }
    }

    // 回滚到快照
    async rollbackToSnapshot(snapshotName) {
        if (!this.gitEnabled) {
            console.log('⚠️ 不是Git仓库，无法回滚');
            return false;
        }
        
        try {
            await this.executeCommand(`git reset --hard ${snapshotName}`);
            console.log(`✅ 已回滚到快照: ${snapshotName}`);
            return true;
        } catch (error) {
            console.log('❌ 快照回滚失败:', error.message);
            return false;
        }
    }

    // 自动回滚（操作失败时）
    async autoRollbackIfFailure(operation, files, description) {
        try {
            // 先创建快照
            const snapshot = await this.createGitSnapshot(`${operation}: ${description}`);
            if (!snapshot) {
                console.log('⚠️ 快照创建失败，继续操作');
                return true;
            }
            
            // 执行操作
            await this.executeOperation(operation, files, description);
            
            // 操作成功，删除快照
            await this.executeCommand(`git tag -d ${snapshot}`);
            console.log(`✅ 操作成功，快照 ${snapshot} 已清理`);
            return true;
            
        } catch (error) {
            console.log('❌ 操作失败，尝试回滚...');
            // 这里应该回滚到上一个快照
            // await this.rollbackToSnapshot(snapshot);
            console.log('❌ 回滚功能需要进一步实现');
            return false;
        }
    }

    // 执行操作（包装了安全检查）
    async executeOperation(operation, files, description) {
        // 1. 危险操作检查
        const violations = await this.checkDangerOperation(operation, files, description);
        if (violations.some(v => v.severity === 'CRITICAL')) {
            throw new Error('操作被安全机制阻止');
        }
        
        // 2. 创建快照（重要操作）
        if (files.length > 3) {
            await this.createGitSnapshot(`${operation}: ${description}`);
        }
        
        // 3. 执行实际操作
        console.log(`🔄 执行${operation}操作: ${description}`);
        // 这里应该执行实际的文件操作
        // ...
    }

    // 获取当前架构状态
    getArchitectureStatus() {
        return {
            framework: this.architectureLock.framework,
            router: this.architectureLock.router,
            deploy_target: this.architectureLock.deploy_target,
            runtime: this.architectureLock.runtime,
            locked_paths: this.architectureLock.locked_paths,
            forbidden_changes: this.architectureLock.forbidden_changes
        };
    }

    // 生成危险操作报告
    generateDangerReport() {
        return {
            timestamp: new Date().toISOString(),
            workspace: this.workspace,
            danger_rules: this.dangerRules,
            architecture_lock: this.architectureLock,
            git_enabled: this.gitEnabled,
            locked_paths: this.architectureLock.locked_paths,
            forbidden_operations: Object.keys(this.dangerRules.delete_rules).concat(
                Object.keys(this.dangerRules.modify_rules)
            )
        };
    }
}

// 导出类
module.exports = DangerGuard;

// 如果直接运行此脚本
if (require.main === module) {
    const guard = new DangerGuard();
    
    if (process.argv[2] === 'check') {
        const operation = process.argv[3];
        const files = process.argv[4] ? process.argv[4].split(',') : [];
        guard.checkDangerOperation(operation, files)
            .then(violations => {
                console.log('检查结果:', violations);
            });
    } else if (process.argv[2] === 'snapshot') {
        guard.createGitSnapshot('手动快照')
            .then(snapshot => {
                console.log('快照结果:', snapshot);
            });
    } else if (process.argv[2] === 'status') {
        console.log('架构状态:', guard.getArchitectureStatus());
    } else {
        console.log('使用方法:');
        console.log('  node danger_guard.js check <operation> <files>  # 检查危险操作');
        console.log('  node danger_guard.js snapshot                 # 创建快照');
        console.log('  node danger_guard.js status                   # 查看架构状态');
    }
}