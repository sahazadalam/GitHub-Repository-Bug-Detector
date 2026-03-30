import { RuleViolation } from '../rules/base/Rule.interface';
import { FileMetrics } from './metrics.service';
import { FileScore, Hotspot } from '../utils/scoreUtils';

/**
 * Category-specific report
 */
interface CategoryReport {
  score: number;
  violationCount: number;
  topViolations: Array<{
    ruleId: string;
    ruleName: string;
    count: number;
    severity: string;
  }>;
}

/**
 * Complete bug detection report
 */
export interface BugReport {
  metadata: {
    repoUrl: string;
    scanDate: string;
    totalFiles: number;
    totalLines: number;
    scanDuration: number;
  };
  summary: {
    totalViolations: number;
    violationsByCategory: Record<string, number>;
    violationsBySeverity: Record<string, number>;
    overallHealthScore: number;
    riskLevel: 'low' | 'medium' | 'high' | 'critical';
  };
  hotspots: Hotspot[];
  categories: {
    quality: CategoryReport;
    logic: CategoryReport;
    security: CategoryReport;
    performance: CategoryReport;
  };
  insights: string[];
  recommendations: string[];
  fileDetails?: Array<{
    filePath: string;
    score: number;
    riskLevel: string;
    violations: RuleViolation[];
    metrics: FileMetrics;
  }>;
  complexityMetrics?: {
    averageComplexity: number;
    maxComplexity: number;
    highComplexityFiles: number;
    complexityDistribution: {
      low: number;
      medium: number;
      high: number;
      critical: number;
    };
  };
}

/**
 * Input data for report generation
 */
export interface ReportData {
  repoUrl: string;
  filePaths: string[];
  fileMetrics: FileMetrics[];
  violations: RuleViolation[];
  fileScores: FileScore[];
  hotspots: Hotspot[];
  scanStartTime: number;
}

/**
 * Service for generating comprehensive bug reports
 */
export class ReportService {
  /**
   * Generate complete bug detection report
   */
  generateReport(data: ReportData): BugReport {
    const scanDuration = Date.now() - data.scanStartTime;

    const report: BugReport = {
      metadata: this.generateMetadata(data, scanDuration),
      summary: this.generateSummary(data.violations, data.fileScores),
      hotspots: data.hotspots,
      categories: this.generateCategoryReports(data.violations, data.fileScores),
      insights: this.generateInsights(data),
      recommendations: this.generateRecommendations(data)
    };

    // Calculate complexity metrics
    if (data.fileScores.length > 0) {
      const allComplexities = data.fileScores.map(fs => fs.metrics.cyclomaticComplexity);
      const avgComplexity = allComplexities.reduce((a, b) => a + b, 0) / allComplexities.length;
      const maxComplexity = Math.max(...allComplexities);

      const distribution = {
        low: allComplexities.filter(c => c <= 10).length,
        medium: allComplexities.filter(c => c > 10 && c <= 20).length,
        high: allComplexities.filter(c => c > 20 && c <= 50).length,
        critical: allComplexities.filter(c => c > 50).length
      };

      report.complexityMetrics = {
        averageComplexity: Math.round(avgComplexity * 10) / 10,
        maxComplexity,
        highComplexityFiles: allComplexities.filter(c => c > 20).length,
        complexityDistribution: distribution
      };
    }

    return report;
  }

  /**
   * Generate report with detailed file information
   */
  generateDetailedReport(data: ReportData): BugReport {
    const report = this.generateReport(data);

    // Add detailed file information
    report.fileDetails = data.fileScores.map(fs => ({
      filePath: this.getRelativePath(fs.filePath),
      score: fs.score.finalScore,
      riskLevel: fs.score.riskLevel,
      violations: fs.violations,
      metrics: fs.metrics
    }));

    return report;
  }

  /**
   * Generate metadata section
   */
  private generateMetadata(data: ReportData, scanDuration: number) {
    const totalLines = data.fileMetrics.reduce((sum, m) => sum + m.linesOfCode, 0);

    return {
      repoUrl: data.repoUrl,
      scanDate: new Date().toISOString(),
      totalFiles: data.filePaths.length,
      totalLines,
      scanDuration
    };
  }

  /**
   * Generate summary section
   */
  private generateSummary(violations: RuleViolation[], fileScores: FileScore[]) {
    const avgScore =
      fileScores.length > 0
        ? fileScores.reduce((sum, fs) => sum + fs.score.finalScore, 0) / fileScores.length
        : 100;

    return {
      totalViolations: violations.length,
      violationsByCategory: this.countByCategory(violations),
      violationsBySeverity: this.countBySeverity(violations),
      overallHealthScore: Math.round(avgScore * 10) / 10,
      riskLevel: this.determineOverallRisk(avgScore)
    };
  }

  /**
   * Count violations by category
   */
  private countByCategory(violations: RuleViolation[]): Record<string, number> {
    const counts: Record<string, number> = {
      quality: 0,
      logic: 0,
      security: 0,
      performance: 0
    };

    violations.forEach(v => {
      counts[v.category] = (counts[v.category] || 0) + 1;
    });

    return counts;
  }

  /**
   * Count violations by severity
   */
  private countBySeverity(violations: RuleViolation[]): Record<string, number> {
    const counts: Record<string, number> = {
      critical: 0,
      high: 0,
      medium: 0,
      low: 0
    };

    violations.forEach(v => {
      counts[v.severity] = (counts[v.severity] || 0) + 1;
    });

    return counts;
  }

  /**
   * Determine overall risk level
   */
  private determineOverallRisk(score: number): 'low' | 'medium' | 'high' | 'critical' {
    if (score >= 80) return 'low';
    if (score >= 60) return 'medium';
    if (score >= 40) return 'high';
    return 'critical';
  }

  /**
   * Generate category-specific reports
   */
  private generateCategoryReports(violations: RuleViolation[], fileScores: FileScore[]) {
    const categories = ['quality', 'logic', 'security', 'performance'] as const;
    const reports: any = {};

    categories.forEach(cat => {
      const catViolations = violations.filter(v => v.category === cat);

      // Calculate average category score
      const avgScore =
        fileScores.length > 0
          ? fileScores.reduce((sum, fs) => sum + fs.score.heuristic[cat], 0) / fileScores.length
          : 100;

      reports[cat] = {
        score: Math.round(avgScore * 10) / 10,
        violationCount: catViolations.length,
        topViolations: this.getTopViolations(catViolations)
      };
    });

    return reports;
  }

  /**
   * Get top violations by frequency
   */
  private getTopViolations(violations: RuleViolation[]): any[] {
    const counts = violations.reduce((acc: any, v: any) => {
      acc[v.ruleId] = acc[v.ruleId] || {
        ruleId: v.ruleId,
        ruleName: v.ruleName,
        count: 0,
        severity: v.severity
      };
      acc[v.ruleId].count++;
      return acc;
    }, {});

    return Object.values(counts)
      .sort((a: any, b: any) => b.count - a.count)
      .slice(0, 5);
  }

  /**
   * Generate insights based on scan results
   */
  private generateInsights(data: ReportData): string[] {
    const insights: string[] = [];
    const { violations, fileScores, fileMetrics } = data;

    // Security insights
    const securityViolations = violations.filter(v => v.category === 'security');
    const criticalSecurity = securityViolations.filter(v => v.severity === 'critical');
    if (criticalSecurity.length > 0) {
      insights.push(
        `🔴 Critical: ${criticalSecurity.length} critical security vulnerabilities detected. Immediate action required!`
      );
    } else if (securityViolations.length > 10) {
      insights.push(`⚠️ ${securityViolations.length} security issues found. Review recommended.`);
    }

    // Complexity insights
    const highComplexityFiles = fileMetrics.filter(m => m.cyclomaticComplexity > 20);
    if (highComplexityFiles.length > 0) {
      insights.push(
        `📊 ${highComplexityFiles.length} files have high cyclomatic complexity (>20). Consider refactoring.`
      );
    }

    // Maintainability insights
    const lowMaintainability = fileMetrics.filter(m => m.maintainabilityIndex < 40);
    if (lowMaintainability.length > 0) {
      insights.push(
        `🔧 ${lowMaintainability.length} files have low maintainability index (<40). Technical debt detected.`
      );
    }

    // Hotspots insights
    const criticalFiles = fileScores.filter(fs => fs.score.riskLevel === 'critical');
    if (criticalFiles.length > 0) {
      insights.push(
        `🎯 ${criticalFiles.length} critical hotspot files identified. Prioritize these for refactoring.`
      );
    }

    // Logic errors
    const logicViolations = violations.filter(v => v.category === 'logic');
    if (logicViolations.length > 20) {
      insights.push(
        `🐛 ${logicViolations.length} potential logic errors detected. Review async/await patterns and equality checks.`
      );
    }

    // Performance insights
    const perfViolations = violations.filter(v => v.category === 'performance');
    if (perfViolations.length > 15) {
      insights.push(
        `⚡ ${perfViolations.length} performance issues found. Optimize loops and async operations.`
      );
    }

    // Default insight if everything looks good
    if (insights.length === 0) {
      insights.push('✅ Overall code quality is good. Keep up the excellent work!');
    }

    return insights;
  }

  /**
   * Generate actionable recommendations
   */
  private generateRecommendations(data: ReportData): string[] {
    const recommendations: string[] = [];
    const { violations, fileScores } = data;

    // Always recommend prioritizing critical/high severity
    const critical = violations.filter(v => v.severity === 'critical').length;
    const high = violations.filter(v => v.severity === 'high').length;
    if (critical > 0 || high > 0) {
      recommendations.push(
        `Fix ${critical + high} critical and high severity issues first (${critical} critical, ${high} high)`
      );
    }

    // Recommend reviewing hotspots
    const hotspots = fileScores.filter(
      fs => fs.score.riskLevel === 'critical' || fs.score.riskLevel === 'high'
    );
    if (hotspots.length > 0) {
      recommendations.push(`Review and refactor ${hotspots.length} high-risk hotspot files`);
    }

    // Security recommendations
    const securityIssues = violations.filter(v => v.category === 'security');
    if (securityIssues.length > 0) {
      recommendations.push(
        'Address security vulnerabilities: remove eval(), hardcoded secrets, and unsafe DOM operations'
      );
    }

    // Code quality recommendations
    const qualityIssues = violations.filter(v => v.category === 'quality');
    if (qualityIssues.length > 20) {
      recommendations.push(
        'Improve code quality: reduce function parameters, break down large files, and decrease nesting'
      );
    }

    // Testing recommendation
    recommendations.push('Add unit tests for complex functions (cyclomatic complexity > 10)');

    // Documentation recommendation
    const lowCommentRatio = data.fileMetrics.filter(m => m.commentRatio < 0.05).length;
    if (lowCommentRatio > data.fileMetrics.length * 0.5) {
      recommendations.push('Improve code documentation with meaningful comments');
    }

    // Monitoring recommendation
    recommendations.push(
      'Set up continuous monitoring: run this scan regularly to track code health trends'
    );

    return recommendations;
  }

  /**
   * Get relative file path (remove repository path prefix)
   */
  private getRelativePath(filePath: string): string {
    const parts = filePath.split('\\');
    const reposIndex = parts.findIndex(p => p === '.repos');
    if (reposIndex !== -1 && reposIndex + 2 < parts.length) {
      return parts.slice(reposIndex + 2).join('/');
    }
    return filePath;
  }
}
