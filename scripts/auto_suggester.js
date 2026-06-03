#!/usr/bin/env node

/**
 * 自动建议器
 * 轻量级检测开发活动，给出建议提示（不自动执行）
 */

const fs = require('fs');
const path = require('path');
const TriggerDetector = require('./trigger_detector');

class AutoSuggester {
    constructor() {
        this.detector = new TriggerDetector();
        this.lastSuggestionTime = 0;
        this.suggestionCooldown = 5 * 60 * 1000; // 5分钟冷却时间
        this.workspace = process.cwd();
        this.memoryDir = path.join(this.workspace, 'memory');
        this.logFile = path.join(this.memoryDir, 'suggestion-log.jsonl');
        
        // 确保日志目录存在
        if (!fs.existsSync(this.memoryDir)) {
            fs.mkdirSync(this.memoryDir, { recursive: true });
        }
    }

    // 检查是否可以给出建议
    canSuggest() {
        const now = Date.now();
        return (now - this.lastSuggestionTime) >= this.suggestionCooldown;
    }

    // 记录建议日志
    logSuggestion(result) {
        try {
            const logEntry = {
                timestamp: new Date().toISOString(),
                action: 'suggestion',
                result: result,
                workspace: this.workspace
            };
            
            fs.appendFileSync(this.logFile, JSON.stringify(logEntry) + '\n', 'utf8');
        } catch (error) {
            console.log('建议日志记录失败:', error.message);
        }
    }

    // 生成轻量级建议
    generateLightweightSuggestion(details) {
        const { devCommands, totalCommands, recentDevFiles, recentFiles, activityLevel } = details;
        
        const activityEmojis = {
            'high': '🔥',
            'medium': '🔄',
            'low': '📝',
            'minimal': '⏸️'
        };
        
        const activityTexts = {
            'high': '高强度开发',
            'medium': '中等开发',
            'low': '轻度开发',
            'minimal': '最小开发'
        };
        
        const emoji = activityEmojis[activityLevel] || '📋';
        const activityText = activityTexts[activityLevel] || '开发活动';
        
        const suggestion = `${emoji} 检测到${activityText}，是否进入 dev-isolation 模式？`;
        
        // 根据活动强度调整提示方式
        if (activityLevel === 'high') {
            return `${suggestion}\n💡 建议：输入 /dev-isolate start 开始隔离`;
        } else if (activityLevel === 'medium') {
            return `${suggestion}\n💡 提示：输入 /dev-isolate start 进入开发模式`;
        } else {
            return `${suggestion}\n💡 可选：输入 /dev-isolate start 创建独立记忆`;
        }
    }

    // 主检测流程
    async detectAndSuggest() {
        try {
            // 检查是否可以建议
            if (!this.canSuggest()) {
                return {
                    shouldSuggest: false,
                    reason: '冷却中，距离上次建议不足5分钟'
                };
            }

            // 检查隔离状态
            if (this.detector.isIsolationActive()) {
                return {
                    shouldSuggest: false,
                    reason: 'dev-isolation 已激活，无需重复建议'
                };
            }

            // 检测开发活动
            const result = await this.detector.shouldSuggestIsolation();
            
            if (result.shouldSuggest) {
                // 记录建议时间
                this.lastSuggestionTime = Date.now();
                
                // 记录日志
                this.logSuggestion(result);
                
                return {
                    shouldSuggest: true,
                    suggestion: this.generateLightweightSuggestion(result.details),
                    details: result.details
                };
            }
            
            return result;
            
        } catch (error) {
            return {
                shouldSuggest: false,
                reason: `检测失败: ${error.message}`
            };
        }
    }

    // 获取建议统计
    getSuggestionStats() {
        try {
            if (!fs.existsSync(this.logFile)) {
                return {
                    totalSuggestions: 0,
                    successfulSuggestions: 0,
                    recentSuggestions: []
                };
            }

            const content = fs.readFileSync(this.logFile, 'utf8');
            const entries = content.trim().split('\n').filter(line => line);
            
            const totalSuggestions = entries.length;
            const successfulSuggestions = entries.filter(entry => {
                try {
                    const data = JSON.parse(entry);
                    return data.result?.shouldSuggest;
                } catch (error) {
                    return false;
                }
            }).length;
            
            // 最近10条建议
            const recentSuggestions = entries.slice(-10).map(entry => {
                try {
                    const data = JSON.parse(entry);
                    return {
                        timestamp: data.timestamp,
                        suggested: data.result?.shouldSuggest,
                        reason: data.result?.reason
                    };
                } catch (error) {
                    return null;
                }
            }).filter(Boolean);
            
            return {
                totalSuggestions,
                successfulSuggestions,
                recentSuggestions
            };
            
        } catch (error) {
            return {
                totalSuggestions: 0,
                successfulSuggestions: 0,
                recentSuggestions: [],
                error: error.message
            };
        }
    }

    // 生成统计报告
    generateStatsReport() {
        const stats = this.getSuggestionStats();
        
        const report = `# dev-isolation 建议统计报告

## 📊 基本统计
- 总建议次数: ${stats.totalSuggestions}
- 有效建议次数: ${stats.successfulSuggestions}
- 建议成功率: ${stats.totalSuggestions > 0 ? 
    ((stats.successfulSuggestions / stats.totalSuggestions) * 100).toFixed(1) : 0}%

## 📈 最近建议记录
${stats.recentSuggestions.length > 0 ? 
    stats.recentSuggestions.map(suggestion => 
        `- ${new Date(suggestion.timestamp).toLocaleString()}: ${suggestion.suggested ? '建议' : '跳过'} (${suggestion.reason})`
    ).join('\n') : 
    '暂无建议记录'
}

## 🎯 当前状态
- 冷却状态: ${this.canSuggest() ? '可建议' : '冷却中'}
- 隔离状态: ${this.detector.isIsolationActive() ? '已激活' : '未激活'}
- 工作目录: ${this.workspace}

## 💡 建议
${this.generateOptimizationAdvice(stats)}
`;

        return report;
    }

    // 生成优化建议
    generateOptimizationAdvice(stats) {
        if (stats.totalSuggestions === 0) {
            return '建议开始使用，系统会自动检测开发活动并给出建议';
        }
        
        const successRate = stats.totalSuggestions > 0 ? 
            (stats.successfulSuggestions / stats.totalSuggestions) * 100 : 0;
        
        if (successRate < 30) {
            return '建议成功率较低，可能需要调整触发阈值或关键词';
        } else if (successRate > 70) {
            return '建议效果良好，当前触发条件合适';
        } else {
            return '建议效果一般，可以观察使用情况后微调';
        }
    }

    // 手动触发建议
    async manualSuggest() {
        const result = await this.detectAndSuggest();
        
        if (result.shouldSuggest) {
            console.log(result.suggestion);
            console.log('\n💡 提示：');
            console.log('  - 输入 /dev-isolate start [项目名] 进入隔离模式');
            console.log('  - 输入 no 跳过建议');
            console.log('  - 输入 /dev-status 查看当前状态');
        } else {
            console.log(`暂不建议进入 dev-isolation: ${result.reason}`);
        }
        
        return result;
    }
}

// 导出类
module.exports = AutoSuggester;

// 如果直接运行此脚本
if (require.main === module) {
    const suggester = new AutoSuggester();
    const action = process.argv[2];
    
    switch (action) {
        case 'detect':
            suggester.detectAndSuggest().then(result => {
                if (result.shouldSuggest) {
                    console.log(result.suggestion);
                } else {
                    console.log(`暂不建议: ${result.reason}`);
                }
            });
            break;
        case 'manual':
            suggester.manualSuggest();
            break;
        case 'stats':
            console.log(suggester.generateStatsReport());
            break;
        case 'check':
            const canSuggest = suggester.canSuggest();
            const isolationActive = suggester.detector.isIsolationActive();
            console.log(`可建议: ${canSuggest ? '是' : '否'}`);
            console.log(`隔离激活: ${isolationActive ? '是' : '否'}`);
            break;
        default:
            console.log('dev-isolation 自动建议器 (双层触发模型 - 第一层)');
            console.log('');
            console.log('使用方法:');
            console.log('  node auto_suggester.js detect   # 自动检测并给出建议');
            console.log('  node auto_suggester.js manual   # 手动触发建议');
            console.log('  node auto_suggester.js stats     # 查看建议统计');
            console.log('  node auto_suggester.js check    # 检查状态');
            console.log('');
            console.log('双层触发模型:');
            console.log('  1️⃣ 第一层 (自动): 检测开发活动 → 给出建议提示');
            console.log('  2️⃣ 第二层 (手动): 用户确认 → /dev-isolate start → 进入隔离');
            console.log('');
            console.log('特点:');
            console.log('  ✅ 轻量级检测，不自动执行');
            console.log('  ✅ 5分钟冷却，避免频繁打扰');
            console.log('  ✅ 只在未激活隔离时建议');
            console.log('  ✅ 记录建议日志，便于优化');
    }
}