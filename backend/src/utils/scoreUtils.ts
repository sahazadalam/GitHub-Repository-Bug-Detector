import { RuleViolation } from '../rules/base/Rule.interface';
import { FileMetrics } from '../services/metrics.service';

/**
 * Heuristic scores by category (0-100 scale, higher is better)
 */
export interface HeuristicScore {
  quality: number;
  logic: number;
  security: number;
  performance: number;
  overall: number;
}

/**
 * Combined score from heuristic + ML
 */
export interface CombinedScore {
  heuristic: HeuristicScore;
  mlRiskScore: number;
  finalScore: number;
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
}

/**
 * File with its score for hotspot detection
 */
export interface FileScore {
  filePath: string;
  metrics: FileMetrics;
  violations: RuleViolation[];
  score: CombinedScore;
}

/**
 * Hotspot - risky file that needs attention
 */
export interface Hotspot {
  rank: number;
  filePath: string;
  score: number;
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
  violationCount: number;
  topIssues: string[];
  complexity: number;
  maintainability: number;
}

/**
 * Calculator for heuristic and combined scoring
 */
export class ScoreCalculator {
  // Severity weights for calculating scores
  private readonly severityWeights = {
    critical: 10,
    high: 5,
    medium: 3,
    low: 1
  };

  /**
   * Calculate heuristic score based on violations
   * @param violations - Array of violations for a file
   * @param metrics - File metrics
   * @returns Heuristic score by category
   */
  calculateHeuristicScore(violations: RuleViolation[], metrics: FileMetrics): HeuristicScore {
    const categories = ['quality', 'logic', 'security', 'performance'] as const;
    const scores: any = {};

    // Calculate score for each category
    categories.forEach(category => {
      const categoryViolations = violations.filter(v => v.category === category);
      const totalWeight = categoryViolations.reduce(
        (sum, v) => sum + this.severityWeights[v.severity],
        0
      );

      // Score decreases with violations (100 = perfect, 0 = terrible)
      // Max weight threshold: 50 (arbitrary but reasonable)
      scores[category] = Math.max(0, 100 - (totalWeight / 50) * 100);
    });

    // Apply metrics-based penalties
    scores.quality = this.applyMetricsPenalty(scores.quality, metrics);

    // Overall score (weighted average)
    // Security and Logic are weighted higher
    const overall =
      scores.quality * 0.25 +
      scores.logic * 0.3 +
      scores.security * 0.3 +
      scores.performance * 0.15;

    return {
      quality: Math.round(scores.quality * 10) / 10,
      logic: Math.round(scores.logic * 10) / 10,
      security: Math.round(scores.security * 10) / 10,
      performance: Math.round(scores.performance * 10) / 10,
      overall: Math.round(overall * 10) / 10
    };
  }

  /**
   * Apply metrics-based penalties to quality score
   */
  private applyMetricsPenalty(baseScore: number, metrics: FileMetrics): number {
    let score = baseScore;

    // Penalty for high complexity
    if (metrics.cyclomaticComplexity > 20) {
      score -= 10;
    } else if (metrics.cyclomaticComplexity > 10) {
      score -= 5;
    }

    // Penalty for deep nesting
    if (metrics.maxNestingDepth > 5) {
      score -= 10;
    } else if (metrics.maxNestingDepth > 3) {
      score -= 5;
    }

    // Penalty for low maintainability
    if (metrics.maintainabilityIndex < 40) {
      score -= 15;
    } else if (metrics.maintainabilityIndex < 60) {
      score -= 10;
    }

    // Penalty for large files
    if (metrics.linesOfCode > 500) {
      score -= 10;
    } else if (metrics.linesOfCode > 300) {
      score -= 5;
    }

    return Math.max(0, score);
  }

  /**
   * Calculate ML-based risk score (simplified heuristic for now)
   * In the full implementation, this would use TensorFlow.js
   */
  calculateMLRiskScore(metrics: FileMetrics, violations: RuleViolation[]): number {
    // Normalized features (0-1 scale)
    const features = {
      complexity: Math.min(1, metrics.cyclomaticComplexity / 50),
      nesting: Math.min(1, metrics.maxNestingDepth / 10),
      maintainability: 1 - metrics.maintainabilityIndex / 100,
      violationsPerLOC: metrics.linesOfCode > 0 ? violations.length / metrics.linesOfCode : 0,
      criticalViolations: violations.filter(v => v.severity === 'critical').length,
      highViolations: violations.filter(v => v.severity === 'high').length
    };

    // Weighted risk calculation (0-1 scale, higher = more risky)
    const riskScore =
      features.complexity * 0.2 +
      features.nesting * 0.15 +
      features.maintainability * 0.25 +
      features.violationsPerLOC * 0.15 +
      Math.min(1, features.criticalViolations * 0.1) * 0.15 +
      Math.min(1, features.highViolations * 0.05) * 0.1;

    return Math.min(1, riskScore);
  }

  /**
   * Combine heuristic and ML scores
   * @param heuristic - Heuristic scores
   * @param mlRiskScore - ML risk score (0-1, higher = more risky)
   * @returns Combined score
   */
  combineScores(heuristic: HeuristicScore, mlRiskScore: number): CombinedScore {
    // Weighted combination: 60% heuristic, 40% ML
    // Convert ML risk to quality score (invert: high risk = low score)
    const mlQualityScore = (1 - mlRiskScore) * 100;
    const finalScore = heuristic.overall * 0.6 + mlQualityScore * 0.4;

    // Determine risk level from final score
    let riskLevel: 'low' | 'medium' | 'high' | 'critical';
    if (finalScore >= 80) riskLevel = 'low';
    else if (finalScore >= 60) riskLevel = 'medium';
    else if (finalScore >= 40) riskLevel = 'high';
    else riskLevel = 'critical';

    return {
      heuristic,
      mlRiskScore: Math.round(mlRiskScore * 1000) / 1000,
      finalScore: Math.round(finalScore * 10) / 10,
      riskLevel
    };
  }

  /**
   * Calculate scores for all files
   */
  calculateScoresForFiles(
    fileMetrics: FileMetrics[],
    allViolations: RuleViolation[]
  ): FileScore[] {
    return fileMetrics.map(metrics => {
      const fileViolations = allViolations.filter(v => v.filePath === metrics.filePath);

      const heuristic = this.calculateHeuristicScore(fileViolations, metrics);
      const mlRiskScore = this.calculateMLRiskScore(metrics, fileViolations);
      const score = this.combineScores(heuristic, mlRiskScore);

      return {
        filePath: metrics.filePath,
        metrics,
        violations: fileViolations,
        score
      };
    });
  }

  /**
   * Detect hotspot files (most risky files)
   * @param fileScores - Array of file scores
   * @param topN - Number of top hotspots to return
   * @returns Top N hotspots
   */
  detectHotspots(fileScores: FileScore[], topN: number = 10): Hotspot[] {
    // Sort by final score (lower = more risky)
    const sorted = fileScores
      .sort((a, b) => a.score.finalScore - b.score.finalScore)
      .slice(0, topN);

    return sorted.map((fileScore, index) => {
      // Get top 3 most severe issues
      const topIssues = fileScore.violations
        .sort((a, b) => {
          const severityOrder = { critical: 0, high: 1, medium: 2, low: 3 };
          return severityOrder[a.severity] - severityOrder[b.severity];
        })
        .slice(0, 3)
        .map(v => `${v.ruleName}: ${v.message}`);

      return {
        rank: index + 1,
        filePath: fileScore.filePath,
        score: fileScore.score.finalScore,
        riskLevel: fileScore.score.riskLevel,
        violationCount: fileScore.violations.length,
        topIssues,
        complexity: fileScore.metrics.cyclomaticComplexity,
        maintainability: fileScore.metrics.maintainabilityIndex
      };
    });
  }

  /**
   * Get files by risk level
   */
  getFilesByRiskLevel(
    fileScores: FileScore[],
    riskLevel: 'low' | 'medium' | 'high' | 'critical'
  ): FileScore[] {
    return fileScores.filter(f => f.score.riskLevel === riskLevel);
  }
}
