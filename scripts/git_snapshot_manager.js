#!/usr/bin/env node

/**
 * Git快照管理器
 * 自动创建快照、失败回滚、检查点管理
 */

const fs = require('fs');
const path = require('path');

class GitSnapshotManager {
    constructor() {
        this.workspace = process.cwd();
        this.snapshots = [];
        this.currentSnapshot = null;
        this.snapshotDir = path.join(this.workspace, '.dev-snapshots');
        this.maxSnapshots = 20; // 保留最多20个快照
        this.autoSnapshot = true;
        this.criticalOperations = [
            'delete',
            'move',
            'rename',
            'bulk-modify',
            'architecture-change'
        ];
    }

    // 初始化
    init() {
        this.ensureSnapshotDir();
        this.loadSnapshots();
        this.setupGitHooks();
    }

    // 确保快照目录存在
    ensureSnapshotDir() {
        if (!fs.existsSync(this.snapshotDir)) {
            fs.mkdirSync(this.snapshotDir, { recursive: true });
        }
    }

    // 加载现有快照
    loadSnapshots() {
        try {
            const snapshotFile = path.join(this.snapshotDir, 'snapshots.json');
            if (fs.existsSync(snapshotFile)) {
                const data = JSON.parse(fs.readFileSync(snapshotFile, 'utf8'));
                this.snapshots = data.snapshots || [];
                this.currentSnapshot = data.currentSnapshot || null;
            }
        } catch (error) {
            console.log('加载快照记录失败:', error.message);
            this.snapshots = [];
            this.currentSnapshot = null;
        }
    }

    // 保存快照记录
    saveSnapshots() {
        try {
            const snapshotFile = path.join(this.snapshotDir, 'snapshots.json');
            const data = {
                snapshots: this.snapshots,
                currentSnapshot: this.currentSnapshot
            };
            fs.writeFileSync(snapshotFile, JSON.stringify(data, null, 2));
        } catch (error) {
            console.log('保存快照记录失败:', error.message);
        }
    }

    // 设置Git钩子
    setupGitHooks() {
        const hooksDir = path.join(this.workspace, '.git', 'hooks');
        const preCommitHook = path.join(hooksDir, 'pre-commit');
        const postCommitHook = path.join(hooksDir, 'post-commit');

        // pre-commit钩子：在提交前创建快照
        const preCommitScript = `#!/bin/bash
# 开发记忆隔离 - 提交前快照
echo "🔄 创建提交前快照..."
node ${__filename} pre-commit
`;
        
        if (!fs.existsSync(preCommitHook) || !fs.readFileSync(preCommitHook, 'utf8').includes('开发记忆隔离')) {
            fs.writeFileSync(preCommitHook, preCommitScript);
            fs.chmodSync(preCommitHook, '755');
        }

        // post-commit钩子：在提交后清理
        const postCommitScript = `#!/bin/bash
# 开发记忆隔离 - 提交后清理
echo "🧹 提交后清理..."
node ${__filename} post-commit
`;
        
        if (!fs.existsSync(postCommitHook) || !fs.readFileSync(postCommitHook, 'utf8').includes('开发记忆隔离')) {
            fs.writeFileSync(postCommitHook, postCommitScript);
            fs.chmodSync(postCommitHook, '755');
        }
    }

    // 创建快照
    async createSnapshot(description = '', isAuto = false) {
        if (!this.isGitRepository()) {
            console.log('⚠️ 不是Git仓库，跳过快照创建');
            return null;
        }

        try {
            const timestamp = new Date().toISOString();
            const snapshotName = `snapshot-${Date.now()}`;
            const snapshot = {
                name: snapshotName,
                description: description || `自动快照 ${isAuto ? '(auto)' : ''}`,
                timestamp: timestamp,
                commitHash: await this.getCurrentCommit(),
                files: await this.getTrackedFiles(),
                changes: await this.getStagedChanges(),
                isAuto: isAuto,
                metadata: {
                    workspace: this.workspace,
                    operation: description,
                    riskLevel: this.assessRisk()
                }
            };

            // 创建Git标签
            await this.createGitTag(snapshotName, description);

            // 保存快照信息
            this.snapshots.unshift(snapshot);
            this.currentSnapshot = snapshotName;
            
            // 清理旧快照
            this.cleanupOldSnapshots();

            // 保存记录
            this.saveSnapshots();

            console.log(`✅ 快照创建成功: ${snapshotName}`);
            console.log(`📝 描述: ${description}`);
            console.log(`🔗 提交: ${snapshot.commitHash}`);
            console.log(`📁 文件数: ${snapshot.files.length}`);

            return snapshotName;

        } catch (error) {
            console.log('❌ 快照创建失败:', error.message);
            return null;
        }
    }

    // 检查是否为Git仓库
    isGitRepository() {
        return fs.existsSync(path.join(this.workspace, '.git'));
    }

    // 获取当前提交
    async getCurrentCommit() {
        try {
            const { stdout } = await this.executeCommand('git rev-parse HEAD');
            return stdout.trim();
        } catch (error) {
            return 'unknown';
        }
    }

    // 获取跟踪的文件
    async getTrackedFiles() {
        try {
            const { stdout } = await this.executeCommand('git ls-files');
            return stdout.trim().split('\n').filter(file => file);
        } catch (error) {
            return [];
        }
    }

    // 获取暂存的变更
    async getStagedChanges() {
        try {
            const { stdout } = await this.executeCommand('git diff --cached --name-only');
            return stdout.trim().split('\n').filter(file => file);
        } catch (error) {
            return [];
        }
    }

    // 创建Git标签
    async createGitTag(tagName, message) {
        try {
            await this.executeCommand(`git tag -a ${tagName} -m "${message}"`);
            return true;
        } catch (error) {
            console.log('❌ Git标签创建失败:', error.message);
            return false;
        }
    }

    // 评估风险等级
    assessRisk() {
        const riskFactors = {
            fileCount: 0,
            deletionCount: 0,
            architectureChange: false,
            newFramework: false
        };

        // 检查文件数量
        riskFactors.fileCount = this.getTrackedFiles().length;

        // 检查删除操作
        const stagedChanges = this.getStagedChanges();
        riskFactors.deletionCount = stagedChanges.filter(file => 
            file.startsWith('delete:') || file.startsWith('remove:')
        ).length;

        // 检查架构变更
        if (fs.existsSync('package.json')) {
            const packageJson = JSON.parse(fs.readFileSync('package.json', 'utf8'));
            riskFactors.architectureChange = 
                packageJson.dependencies?.['next'] || 
                packageJson.dependencies?.['react'] ||
                packageJson.dependencies?.['vue'];
        }

        // 计算风险等级
        let riskScore = 0;
        if (riskFactors.fileCount > 50) riskScore += 2;
        if (riskFactors.deletionCount > 5) riskScore += 3;
        if (riskFactors.architectureChange) riskScore += 2;

        if (riskScore >= 5) return 'high';
        if (riskScore >= 3) return 'medium';
        return 'low';
    }

    // 执行命令
    async executeCommand(command) {
        const { exec } = require('child_process');
        const util = require('util');
        const execAsync = util.promisify(exec);
        
        return await execAsync(command, { cwd: this.workspace });
    }

    // 清理旧快照
    cleanupOldSnapshots() {
        if (this.snapshots.length > this.maxSnapshots) {
            const toDelete = this.snapshots.slice(this.maxSnapshots);
            this.snapshots = this.snapshots.slice(0, this.maxSnapshots);

            // 删除对应的Git标签
            toDelete.forEach(snapshot => {
                try {
                    this.executeCommand(`git tag -d ${snapshot.name}`);
                } catch (error) {
                    console.log(`删除标签失败: ${snapshot.name}`);
                }
            });

            console.log(`🧹 清理了 ${toDelete.length} 个旧快照`);
        }
    }

    // 回滚到快照
    async rollbackToSnapshot(snapshotName) {
        if (!this.isGitRepository()) {
            console.log('⚠️ 不是Git仓库，无法回滚');
            return false;
        }

        try {
            // 查找快照
            const snapshot = this.snapshots.find(s => s.name === snapshotName);
            if (!snapshot) {
                console.log(`❌ 找不到快照: ${snapshotName}`);
                return false;
            }

            // 检查风险
            if (snapshot.metadata.riskLevel === 'high') {
                console.log('⚠️ 高风险快照，需要确认');
                if (!await this.requestConfirmation()) {
                    return false;
                }
            }

            // 创建回滚前的快照
            const rollbackSnapshot = await this.createSnapshot('回滚前备份', true);
            if (!rollbackSnapshot) {
                console.log('❌ 回滚前快照创建失败');
                return false;
            }

            // 执行回滚
            await this.executeCommand(`git reset --hard ${snapshot.commitHash}`);
            
            // 更新当前快照
            this.currentSnapshot = snapshotName;
            this.saveSnapshots();

            console.log(`✅ 成功回滚到快照: ${snapshotName}`);
            console.log(`📝 描述: ${snapshot.description}`);
            console.log(`🔗 提交: ${snapshot.commitHash}`);

            return true;

        } catch (error) {
            console.log('❌ 快照回滚失败:', error.message);
            return false;
        }
    }

    // 自动回滚（操作失败时）
    async autoRollbackIfFailure(operation, error) {
        console.log('❌ 操作失败，尝试自动回滚...');
        
        if (this.currentSnapshot) {
            console.log(`🔄 回滚到上一个快照: ${this.currentSnapshot}`);
            const success = await this.rollbackToSnapshot(this.currentSnapshot);
            
            if (success) {
                console.log('✅ 自动回滚成功');
                return true;
            }
        }
        
        console.log('❌ 自动回滚失败');
        return false;
    }

    // 创建检查点
    async createCheckpoint(description = '') {
        const checkpoint = await this.createSnapshot(`检查点: ${description}`, true);
        if (checkpoint) {
            console.log(`🎯 检查点创建成功: ${checkpoint}`);
            return checkpoint;
        }
        return null;
    }

    // 获取快照列表
    getSnapshots() {
        return this.snapshots.map(snapshot => ({
            name: snapshot.name,
            description: snapshot.description,
            timestamp: snapshot.timestamp,
            commitHash: snapshot.commitHash,
            isAuto: snapshot.isAuto,
            riskLevel: snapshot.metadata.riskLevel
        }));
    }

    // 获取当前快照
    getCurrentSnapshot() {
        return this.currentSnapshot;
    }

    // 比较快照
    async compareSnapshots(snapshot1, snapshot2) {
        try {
            const { stdout } = await this.executeCommand(`git diff ${snapshot1} ${snapshot2} --name-only`);
            const changedFiles = stdout.trim().split('\n').filter(file => file);
            
            return {
                changedFiles: changedFiles,
                changeCount: changedFiles.length,
                snapshot1: snapshot1,
                snapshot2: snapshot2
            };
        } catch (error) {
            console.log('快照比较失败:', error.message);
            return null;
        }
    }

    // 预览快照回滚影响
    async previewRollback(snapshotName) {
        const snapshot = this.snapshots.find(s => s.name === snapshotName);
        if (!snapshot) {
            console.log(`❌ 找不到快照: ${snapshotName}`);
            return null;
        }

        try {
            const { stdout } = await this.executeCommand(`git diff HEAD ${snapshot.commitHash} --name-only`);
            const changedFiles = stdout.trim().split('\n').filter(file => file);
            
            return {
                snapshot: snapshot,
                changedFiles: changedFiles,
                changeCount: changedFiles.length,
                riskLevel: snapshot.metadata.riskLevel
            };
        } catch (error) {
            console.log('预览回滚影响失败:', error.message);
            return null;
        }
    }

    // 请求用户确认
    async requestConfirmation() {
        console.log('🤔 需要用户确认此操作');
        console.log('请确认是否继续？(y/N)');
        
        // 在实际环境中，应该等待用户输入
        // 这里返回false表示默认拒绝
        return false;
    }

    // Git钩子处理
    async handleGitHook(hookType) {
        switch (hookType) {
            case 'pre-commit':
                console.log('🔄 pre-commit钩子触发');
                await this.createSnapshot('提交前快照', true);
                break;
                
            case 'post-commit':
                console.log('🧹 post-commit钩子触发');
                this.cleanupOldSnapshots();
                break;
                
            default:
                console.log(`❓ 未知钩子类型: ${hookType}`);
        }
    }
}

// 导出类
module.exports = GitSnapshotManager;

// 如果直接运行此脚本
if (require.main === module) {
    const manager = new GitSnapshotManager();
    manager.init();
    
    const action = process.argv[2];
    
    switch (action) {
        case 'create':
            const description = process.argv[3] || '手动快照';
            manager.createSnapshot(description).then(snapshot => {
                console.log('快照结果:', snapshot);
            });
            break;
            
        case 'rollback':
            const snapshotName = process.argv[3];
            manager.rollbackToSnapshot(snapshotName).then(success => {
                console.log('回滚结果:', success);
            });
            break;
            
        case 'list':
            console.log('快照列表:', manager.getSnapshots());
            break;
            
        case 'current':
            console.log('当前快照:', manager.getCurrentSnapshot());
            break;
            
        case 'checkpoint':
            const checkpointDesc = process.argv[3] || '检查点';
            manager.createCheckpoint(checkpointDesc).then(checkpoint => {
                console.log('检查点结果:', checkpoint);
            });
            break;
            
        case 'pre-commit':
        case 'post-commit':
            manager.handleGitHook(action);
            break;
            
        case 'preview':
            const previewSnapshot = process.argv[3];
            manager.previewRollback(previewSnapshot).then(result => {
                console.log('预览结果:', result);
            });
            break;
            
        default:
            console.log('使用方法:');
            console.log('  node git_snapshot_manager.js create [描述]     # 创建快照');
            console.log('  node git_snapshot_manager.js rollback [快照名] # 回滚到快照');
            console.log('  node git_snapshot_manager.js list            # 列出所有快照');
            console.log('  node git_snapshot_manager.js current         # 当前快照');
            console.log('  node git_snapshot_manager.js checkpoint [描述] # 创建检查点');
            console.log('  node git_snapshot_manager.js preview [快照名] # 预览回滚影响');
            console.log('  node git_snapshot_manager.js pre-commit       # Git pre-commit钩子');
            console.log('  node git_snapshot_manager.js post-commit      # Git post-commit钩子');
    }
}