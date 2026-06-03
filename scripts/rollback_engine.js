#!/usr/bin/env node

/**
 * 自动回滚引擎
 * 与restraint技能集成，实现失败自动回滚
 */

const fs = require('fs');
const path = require('path');

class RollbackEngine {
    constructor() {
        this.workspace = process.cwd();
        this.gitManager = null; // 将注入GitSnapshotManager
        this.dangerGuard = null; // 将注入DangerGuard
        this.rollbackStrategies = {
            'immediate': '立即回滚',
            'checkpoint': '检查点回滚',
            'confirm': '用户确认后回滚',
            'none': '不回滚'
        };
        this.rollbackTimeout = 30000; // 30秒超时
        this.maxRetries = 3;
        this.currentRetries = 0;
    }

    // 注入依赖
    injectDependencies(gitManager, dangerGuard) {
        this.gitManager = gitManager;
        this.dangerGuard = dangerGuard;
    }

    // 执行操作（带回滚保护）
    async executeWithRollback(operation, operationFn, options = {}) {
        const {
            strategy = 'checkpoint',
            timeout = this.rollbackTimeout,
            description = '',
            critical = false
        } = options;

        console.log(`🛡️ 执行操作: ${description}`);
        console.log(`📋 回滚策略: ${this.rollbackStrategies[strategy]}`);

        // 1. 创建快照（根据策略）
        let snapshot = null;
        if (strategy !== 'none') {
            snapshot = await this.createOperationSnapshot(description, critical);
            if (!snapshot) {
                console.log('❌ 快照创建失败，无法执行操作');
                return false;
            }
        }

        // 2. 执行操作
        let result = null;
        let error = null;

        try {
            // 设置超时
            const timeoutPromise = new Promise((_, reject) => {
                setTimeout(() => reject(new Error('操作超时')), timeout);
            });

            // 执行操作
            result = await Promise.race([
                operationFn(),
                timeoutPromise
            ]);

            // 检查操作结果
            if (result === false || result === null) {
                throw new Error('操作执行失败');
            }

            console.log('✅ 操作执行成功');
            return result;

        } catch (err) {
            error = err;
            console.log('❌ 操作执行失败:', err.message);

            // 3. 处理回滚
            if (strategy !== 'none') {
                await this.handleRollback(snapshot, error, strategy, description);
            }

            return false;

        } finally {
            // 4. 清理资源
            if (snapshot && strategy === 'immediate') {
                await this.cleanupSnapshot(snapshot);
            }
        }
    }

    // 创建操作快照
    async createOperationSnapshot(description, critical) {
        if (!this.gitManager) {
            console.log('⚠️ Git管理器未初始化，跳过快照创建');
            return null;
        }

        try {
            const snapshot = await this.gitManager.createSnapshot(description, false);
            if (critical) {
                console.log('🔒 关键操作，创建强制快照');
                return snapshot;
            }
            return snapshot;
        } catch (error) {
            console.log('❌ 操作快照创建失败:', error.message);
            return null;
        }
    }

    // 处理回滚
    async handleRollback(snapshot, error, strategy, description) {
        console.log('🔄 开始处理回滚...');

        switch (strategy) {
            case 'immediate':
                await this.immediateRollback(snapshot, error);
                break;
                
            case 'checkpoint':
                await this.checkpointRollback(snapshot, error, description);
                break;
                
            case 'confirm':
                await this.confirmRollback(snapshot, error, description);
                break;
                
            case 'none':
                console.log('⏸️ 不执行回滚');
                break;
                
            default:
                console.log('❓ 未知回滚策略:', strategy);
        }
    }

    // 立即回滚
    async immediateRollback(snapshot, error) {
        console.log('⚡ 立即回滚模式');
        
        if (!this.gitManager) {
            console.log('❌ 无法回滚：Git管理器未初始化');
            return false;
        }

        try {
            const success = await this.gitManager.rollbackToSnapshot(snapshot);
            if (success) {
                console.log('✅ 立即回滚成功');
                this.currentRetries = 0; // 重置重试计数
                return true;
            } else {
                console.log('❌ 立即回滚失败');
                return false;
            }
        } catch (rollbackError) {
            console.log('❌ 回滚过程中出错:', rollbackError.message);
            return false;
        }
    }

    // 检查点回滚
    async checkpointRollback(snapshot, error, description) {
        console.log('🎯 检查点回滚模式');
        
        if (!this.gitManager) {
            console.log('❌ 无法回滚：Git管理器未初始化');
            return false;
        }

        try {
            // 查找最近的检查点
            const checkpoints = this.gitManager.snapshots.filter(s => 
                s.description.includes('检查点') || s.isAuto
            );
            
            if (checkpoints.length > 0) {
                const latestCheckpoint = checkpoints[0];
                console.log(`🔄 回滚到检查点: ${latestCheckpoint.name}`);
                
                const success = await this.gitManager.rollbackToSnapshot(latestCheckpoint.name);
                if (success) {
                    console.log('✅ 检查点回滚成功');
                    this.currentRetries = 0;
                    return true;
                }
            }

            // 如果没有检查点，尝试回滚到操作快照
            console.log('🔄 尝试回滚到操作快照');
            const success = await this.gitManager.rollbackToSnapshot(snapshot);
            if (success) {
                console.log('✅ 操作快照回滚成功');
                this.currentRetries = 0;
                return true;
            }

            return false;
        } catch (rollbackError) {
            console.log('❌ 检查点回滚失败:', rollbackError.message);
            return false;
        }
    }

    // 确认后回滚
    async confirmRollback(snapshot, error, description) {
        console.log('🤔 确认后回滚模式');
        
        // 分析错误类型
        const errorAnalysis = this.analyzeError(error);
        console.log('📊 错误分析:', errorAnalysis);

        // 显示回滚预览
        if (this.gitManager) {
            const preview = await this.gitManager.previewRollback(snapshot);
            if (preview) {
                console.log('📋 回滚影响预览:');
                console.log(`- 变更文件数: ${preview.changeCount}`);
                console.log(`- 风险等级: ${preview.riskLevel}`);
                console.log(`- 快照描述: ${preview.snapshot.description}`);
            }
        }

        // 请求用户确认
        const shouldRollback = await this.requestUserConfirmation(errorAnalysis);
        
        if (shouldRollback) {
            return await this.immediateRollback(snapshot, error);
        } else {
            console.log('⏸️ 用户选择不回滚');
            return false;
        }
    }

    // 分析错误类型
    analyzeError(error) {
        const errorType = {
            type: 'unknown',
            severity: 'medium',
            recoverable: false,
            suggestions: []
        };

        const errorMessage = error.message.toLowerCase();

        // 错误类型分析
        if (errorMessage.includes('syntax') || errorMessage.includes('parse')) {
            errorType.type = 'syntax_error';
            errorType.severity = 'high';
            errorType.recoverable = true;
            errorType.suggestions = ['检查语法错误', '恢复到上一个版本'];
        } else if (errorMessage.includes('dependency') || errorMessage.includes('module')) {
            errorType.type = 'dependency_error';
            errorType.severity = 'high';
            errorType.recoverable = true;
            errorType.suggestions = ['重新安装依赖', '恢复package.json'];
        } else if (errorMessage.includes('build') || errorMessage.includes('compile')) {
            errorType.type = 'build_error';
            errorType.severity = 'medium';
            errorType.recoverable = true;
            errorType.suggestions = ['检查构建配置', '恢复构建文件'];
        } else if (errorMessage.includes('test') || errorMessage.includes('spec')) {
            errorType.type = 'test_error';
            errorType.severity = 'low';
            errorType.recoverable = true;
            errorType.suggestions = ['修复测试失败', '重新运行测试'];
        } else if (errorMessage.includes('permission') || errorMessage.includes('access')) {
            errorType.type = 'permission_error';
            errorType.severity = 'medium';
            errorType.recoverable = true;
            errorType.suggestions = ['检查文件权限', '恢复权限设置'];
        }

        return errorType;
    }

    // 请求用户确认
    async requestUserConfirmation(errorAnalysis) {
        console.log('🤔 操作失败，需要确认是否回滚');
        console.log('错误类型:', errorAnalysis.type);
        console.log('严重程度:', errorAnalysis.severity);
        console.log('可恢复:', errorAnalysis.recoverable);
        console.log('建议:', errorAnalysis.suggestions.join(', '));
        console.log('是否回滚？(y/N)');

        // 在实际环境中，应该等待用户输入
        // 这里返回false表示默认拒绝
        return false;
    }

    // 批量操作回滚
    async executeBatchWithRollback(operations, options = {}) {
        const {
            strategy = 'checkpoint',
            description = '批量操作'
        } = options;

        console.log(`🚀 执行批量操作: ${description}`);
        console.log(`📋 操作数量: ${operations.length}`);

        // 创建批量操作快照
        const batchSnapshot = await this.createOperationSnapshot(description, true);
        if (!batchSnapshot) {
            console.log('❌ 批量快照创建失败');
            return false;
        }

        let successCount = 0;
        let failedOperations = [];

        for (const operation of operations) {
            console.log(`🔄 执行操作: ${operation.name}`);
            
            try {
                const result = await this.executeWithRollback(
                    operation.name,
                    operation.fn,
                    {
                        strategy: strategy,
                        timeout: operation.timeout || this.rollbackTimeout,
                        description: operation.description || operation.name,
                        critical: operation.critical || false
                    }
                );

                if (result) {
                    successCount++;
                    console.log(`✅ 操作成功: ${operation.name}`);
                } else {
                    failedOperations.push({
                        name: operation.name,
                        error: '操作失败'
                    });
                }

            } catch (error) {
                failedOperations.push({
                    name: operation.name,
                    error: error.message
                });
            }
        }

        // 批量操作结果
        const result = {
            total: operations.length,
            success: successCount,
            failed: failedOperations.length,
            failedOperations: failedOperations,
            snapshot: batchSnapshot
        };

        console.log(`📊 批量操作完成: ${successCount}/${operations.length} 成功`);

        // 如果有失败的操作，询问是否回滚
        if (failedOperations.length > 0) {
            console.log('⚠️ 部分操作失败');
            const shouldRollback = await this.requestUserConfirmation({
                type: 'batch_error',
                severity: 'medium',
                recoverable: true,
                suggestions: ['回滚到批量操作前', '继续当前状态']
            });

            if (shouldRollback) {
                await this.immediateRollback(batchSnapshot, new Error('批量操作失败'));
                return false;
            }
        }

        return result;
    }

    // 重试机制
    async executeWithRetry(operation, operationFn, maxRetries = this.maxRetries) {
        for (let i = 0; i < maxRetries; i++) {
            console.log(`🔄 尝试 ${i + 1}/${maxRetries}`);
            
            try {
                const result = await operationFn();
                if (result !== false && result !== null) {
                    console.log('✅ 操作成功');
                    return result;
                }
            } catch (error) {
                console.log(`❌ 尝试 ${i + 1} 失败:`, error.message);
            }

            // 如果不是最后一次尝试，等待一段时间
            if (i < maxRetries - 1) {
                const delay = Math.pow(2, i) * 1000; // 指数退避
                console.log(`⏳ 等待 ${delay}ms 后重试...`);
                await new Promise(resolve => setTimeout(resolve, delay));
            }
        }

        console.log(`❌ 所有重试尝试 (${maxRetries}) 都失败了`);
        return false;
    }

    // 清理快照
    async cleanupSnapshot(snapshot) {
        if (!this.gitManager) {
            return;
        }

        try {
            // 从快照列表中移除
            const index = this.gitManager.snapshots.findIndex(s => s.name === snapshot);
            if (index !== -1) {
                this.gitManager.snapshots.splice(index, 1);
                this.gitManager.saveSnapshots();
            }

            // 删除Git标签
            await this.gitManager.executeCommand(`git tag -d ${snapshot}`);
            console.log(`🧹 已清理快照: ${snapshot}`);
        } catch (error) {
            console.log('❌ 快照清理失败:', error.message);
        }
    }

    // 获取回滚统计
    getRollbackStats() {
        return {
            totalSnapshots: this.gitManager ? this.gitManager.snapshots.length : 0,
            currentRetries: this.currentRetries,
            maxRetries: this.maxRetries,
            rollbackTimeout: this.rollbackTimeout,
            strategies: this.rollbackStrategies
        };
    }
}

// 导出类
module.exports = RollbackEngine;