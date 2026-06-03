#!/usr/bin/env node

/**
 * 架构决策记录 (ADR) 检查器
 * 强制执行架构锁定，防止架构级变更
 */

const fs = require('fs');
const path = require('path');

class ArchitecturalDecisionRecord {
    constructor() {
        this.memoryDir = path.join(process.cwd(), 'memory');
        this.projectDir = this.getCurrentProjectDir();
        this.adrFile = path.join(this.projectDir, 'adr.md');
        this.architectureFile = path.join(this.projectDir, 'architecture.md');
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

    // 检查架构是否已锁定
    isArchitectureLocked() {
        if (!this.architectureFile || !fs.existsSync(this.architectureFile)) {
            return false;
        }

        const content = fs.readFileSync(this.architectureFile, 'utf8');
        return content.includes('## 架构状态: 🔒 已锁定');
    }

    // 添加架构决策记录
    addDecision(decision, reasoning, alternatives = []) {
        if (!this.projectDir) {
            throw new Error('未检测到活跃项目');
        }

        // 确保ADR文件存在
        if (!fs.existsSync(this.adrFile)) {
            const initialContent = `# 架构决策记录 (ADR)

## 架构决策列表
待记录...

## 架构变更历史
待记录...

## 当前架构状态
🔄 未锁定
`;
            fs.writeFileSync(this.adrFile, initialContent);
        }

        const timestamp = new Date().toISOString();
        const decisionEntry = `
## ADR-${Date.now()}

**决策时间**: ${timestamp}
**决策内容**: ${decision}
**决策理由**: ${reasoning}
**替代方案**: ${alternatives.length > 0 ? alternatives.join(', ') : '无'}
**决策者**: AI Assistant
**状态**: 🔄 待锁定

---

`;

        // 追加到ADR文件
        fs.appendFileSync(this.adrFile, decisionEntry, 'utf8');
        console.log(`📝 架构决策已记录: ${decision}`);
    }

    // 锁定当前架构
    lockArchitecture(architectureDescription) {
        if (!this.architectureFile) {
            throw new Error('架构文件不存在');
        }

        const timestamp = new Date().toISOString();
        const lockContent = `# 项目架构文档

## 架构概述
${architectureDescription}

## 架构状态: 🔒 已锁定
**锁定时间**: ${timestamp}
**锁定状态**: 不可变更
**变更需要**: 架构解锁 + 重新决策

## 锁定的技术栈
- 前端框架: [待指定]
- 后端技术: [待指定]
- 数据库: [待指定]
- 部署方式: [待指定]

## 架构约束
1. 不允许切换主要框架
2. 不允许改变核心架构模式
3. 不允许重大技术栈变更
4. 小幅优化和功能增强允许

## 架构决策记录
参考 adr.md 文件
`;

        fs.writeFileSync(this.architectureFile, lockContent, 'utf8');
        console.log('🔒 架构已锁定');
    }

    // 解锁架构（需要确认）
    unlockArchitecture() {
        if (!this.isArchitectureLocked()) {
            console.log('⚠️ 架构当前未锁定，无需解锁');
            return true;
        }

        // 这里应该添加用户确认逻辑
        console.log('⚠️ 架构已锁定，解锁需要确认');
        console.log('请手动确认是否要解锁架构');
        return false;
    }

    // 检查代码修改是否符合架构
    checkCodeModification(fileContent, filePath) {
        if (!this.isArchitectureLocked()) {
            return { allowed: true, reason: '架构未锁定，允许修改' };
        }

        const violations = [];

        // 检查框架变更
        const frameworkChanges = this.detectFrameworkChanges(fileContent);
        if (frameworkChanges.length > 0) {
            violations.push({
                type: 'framework_change',
                message: `检测到框架变更: ${frameworkChanges.join(', ')}`,
                severity: 'critical'
            });
        }

        // 检查架构模式变更
        const patternChanges = this.detectPatternChanges(fileContent);
        if (patternChanges.length > 0) {
            violations.push({
                type: 'pattern_change',
                message: `检测到架构模式变更: ${patternChanges.join(', ')}`,
                severity: 'critical'
            });
        }

        // 检查重大技术变更
        const techChanges = this.detectTechnologyChanges(fileContent);
        if (techChanges.length > 0) {
            violations.push({
                type: 'tech_change',
                message: `检测到重大技术变更: ${techChanges.join(', ')}`,
                severity: 'high'
            });
        }

        if (violations.length > 0) {
            return {
                allowed: false,
                reason: '架构锁定违规',
                violations: violations
            };
        }

        return {
            allowed: true,
            reason: '符合架构约束'
        };
    }

    // 检测框架变更
    detectFrameworkChanges(content) {
        const lockedFrameworks = this.getLockedFrameworks();
        const detectedFrameworks = this.extractFrameworks(content);
        
        return detectedFrameworks.filter(framework => 
            !lockedFrameworks.includes(framework) && framework !== ''
        );
    }

    // 检测架构模式变更
    detectPatternChanges(content) {
        const lockedPatterns = this.getLockedPatterns();
        const detectedPatterns = this.extractPatterns(content);
        
        return detectedPatterns.filter(pattern => 
            !lockedPatterns.includes(pattern) && pattern !== ''
        );
    }

    // 检测技术变更
    detectTechnologyChanges(content) {
        const lockedTech = this.getLockedTechnologies();
        const detectedTech = this.extractTechnologies(content);
        
        return detectedTech.filter(tech => 
            !lockedTech.includes(tech) && tech !== ''
        );
    }

    // 获取锁定的框架
    getLockedFrameworks() {
        if (!fs.existsSync(this.architectureFile)) return [];
        
        const content = fs.readFileSync(this.architectureFile, 'utf8');
        const match = content.match(/## 锁定的技术栈\s*- 前端框架: (.+)/);
        return match ? match[1].split(',').map(f => f.trim()) : [];
    }

    // 获取锁定的架构模式
    getLockedPatterns() {
        if (!fs.existsSync(this.architectureFile)) return [];
        
        const content = fs.readFileSync(this.architectureFile, 'utf8');
        const patterns = [];
        
        // 从架构描述中提取模式
        const match = content.match(/架构概述[\s\S]*?(?=##|$)/);
        if (match) {
            const patternsFound = match[0].match(/(微服务|单体|MVC|MVVM|Redux|Vuex|GraphQL|REST|事件驱动|领域驱动)/g);
            if (patternsFound) {
                patterns.push(...patternsFound);
            }
        }
        
        return patterns;
    }

    // 获取锁定的技术
    getLockedTechnologies() {
        if (!fs.existsSync(this.architectureFile)) return [];
        
        const content = fs.readFileSync(this.architectureFile, 'utf8');
        const technologies = [];
        
        // 从架构文件中提取所有技术
        const techMatches = content.match(/- (.+): (.+)/g);
        if (techMatches) {
            techMatches.forEach(match => {
                const parts = match.split(': ');
                if (parts.length > 1) {
                    technologies.push(parts[1].trim());
                }
            });
        }
        
        return technologies;
    }

    // 从代码中提取框架
    extractFrameworks(content) {
        const frameworks = [];
        
        // React
        if (content.includes('import React') || content.includes('from "react"')) {
            frameworks.push('React');
        }
        
        // Vue
        if (content.includes('import Vue') || content.includes('from "vue"')) {
            frameworks.push('Vue');
        }
        
        // Angular
        if (content.includes('import { Component }') && content.includes('@angular')) {
            frameworks.push('Angular');
        }
        
        // Svelte
        if (content.includes('import Svelte') || content.includes('from "svelte"')) {
            frameworks.push('Svelte');
        }
        
        return frameworks;
    }

    // 从代码中提取架构模式
    extractPatterns(content) {
        const patterns = [];
        
        // Redux
        if (content.includes('useSelector') || content.includes('createStore') || content.includes('combineReducers')) {
            patterns.push('Redux');
        }
        
        // MVC
        if (content.includes('Controller') && content.includes('Model') && content.includes('View')) {
            patterns.push('MVC');
        }
        
        // MVVM
        if (content.includes('ViewModel') && content.includes('Observable')) {
            patterns.push('MVVM');
        }
        
        // 事件驱动
        if (content.includes('addEventListener') || content.includes('EventEmitter')) {
            patterns.push('事件驱动');
        }
        
        return patterns;
    }

    // 从代码中提取技术
    extractTechnologies(content) {
        const technologies = [];
        
        // Node.js
        if (content.includes('require') || content.includes('import.*node')) {
            technologies.push('Node.js');
        }
        
        // Express
        if (content.includes('require("express")') || content.includes('import.*express')) {
            technologies.push('Express');
        }
        
        // MongoDB
        if (content.includes('mongodb') || content.includes('mongoose')) {
            technologies.push('MongoDB');
        }
        
        // PostgreSQL
        if (content.includes('pg') || content.includes('postgres')) {
            technologies.push('PostgreSQL');
        }
        
        // GraphQL
        if (content.includes('graphql') || content.includes('gql')) {
            technologies.push('GraphQL');
        }
        
        return technologies;
    }

    // 生成架构报告
    generateArchitectureReport() {
        if (!this.projectDir) {
            return '未检测到活跃项目';
        }

        const isLocked = this.isArchitectureLocked();
        const adrExists = fs.existsSync(this.adrFile);
        const architectureExists = fs.existsSync(this.architectureFile);

        const report = `# 架构状态报告

## 🔒 架构锁定状态
${isLocked ? '🔒 已锁定' : '🔄 未锁定'}

## 📋 架构文档状态
${architectureExists ? '✅ 存在' : '❌ 不存在'}

## 📝 ADR状态
${adrExists ? '✅ 存在' : '❌ 不存在'}

## 🎯 当前约束
${isLocked ? 
    '架构已锁定，不允许重大变更\n- 不允许切换主要框架\n- 不允许改变核心架构模式\n- 不允许重大技术栈变更\n- 允许小幅优化和功能增强' :
    '架构未锁定，允许自由变更'
}

## 📊 架构决策统计
${adrExists ? this.countDecisions() : '0个决策记录'}

## ⚠️ 注意事项
${isLocked ? '任何与锁定架构不符的修改都会被拦截' : '建议尽快锁定架构以确保稳定性'}
`;

        return report;
    }

    // 统计决策数量
    countDecisions() {
        if (!fs.existsSync(this.adrFile)) return '0个决策记录';
        
        const content = fs.readFileSync(this.adrFile, 'utf8');
        const decisionMatches = content.match(/## ADR-\d+/g);
        return `${decisionMatches ? decisionMatches.length : 0}个决策记录`;
    }
}

// 导出类
module.exports = ArchitecturalDecisionRecord;

// 如果直接运行此脚本
if (require.main === module) {
    const adr = new ArchitecturalDecisionRecord();
    const action = process.argv[2];
    
    switch (action) {
        case 'lock':
            const description = process.argv[3] || '标准项目架构';
            adr.lockArchitecture(description);
            break;
        case 'unlock':
            adr.unlockArchitecture();
            break;
        case 'decision':
            const decision = process.argv[3] || '架构决策';
            const reasoning = process.argv[4] || '决策理由';
            const alternatives = process.argv[5] ? process.argv[5].split(',') : [];
            adr.addDecision(decision, reasoning, alternatives);
            break;
        case 'check':
            const fileContent = process.argv[3] || '';
            const result = adr.checkCodeModification(fileContent, 'test.js');
            console.log(JSON.stringify(result, null, 2));
            break;
        case 'report':
            console.log(adr.generateArchitectureReport());
            break;
        default:
            console.log('使用方法:');
            console.log('  node architect_lock.js lock "架构描述"  # 锁定架构');
            console.log('  node architect_lock.js unlock           # 解锁架构');
            console.log('  node architect_lock.js decision "决策" "理由" [替代方案]  # 添加决策');
            console.log('  node architect_lock.js check "代码内容"  # 检查代码修改');
            console.log('  node architect_lock.js report           # 生成架构报告');
    }
}