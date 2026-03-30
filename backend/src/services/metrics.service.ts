import * as t from '@babel/types';
import traverse from '@babel/traverse';
import { ASTResult } from './ast.service';

/**
 * Metrics extracted from a single file
 */
export interface FileMetrics {
  filePath: string;
  linesOfCode: number;
  cyclomaticComplexity: number;
  cognitiveComplexity: number;
  maxNestingDepth: number;
  numberOfFunctions: number;
  averageFunctionLength: number;
  numberOfClasses: number;
  numberOfImports: number;
  numberOfExports: number;
  commentRatio: number;
  maintainabilityIndex: number;
}

/**
 * Service for extracting code complexity metrics
 */
export class MetricsService {
  /**
   * Extract metrics from a single parsed file
   */
  extractMetrics(astResult: ASTResult): FileMetrics {
    const { code, ast, filePath } = astResult;

    if (!ast) {
      // Return default metrics for unparsed files
      return this.getDefaultMetrics(filePath);
    }

    const metrics: FileMetrics = {
      filePath,
      linesOfCode: this.calculateLOC(code),
      cyclomaticComplexity: 0,
      cognitiveComplexity: 0,
      maxNestingDepth: 0,
      numberOfFunctions: 0,
      averageFunctionLength: 0,
      numberOfClasses: 0,
      numberOfImports: 0,
      numberOfExports: 0,
      commentRatio: this.calculateCommentRatio(code),
      maintainabilityIndex: 0
    };

    let currentDepth = 0;
    let maxDepth = 0;
    const functionLengths: number[] = [];

    traverse(ast, {
      enter() {
        currentDepth++;
        maxDepth = Math.max(maxDepth, currentDepth);
      },
      exit() {
        currentDepth--;
      },

      Function(path) {
        metrics.numberOfFunctions++;

        // Calculate cyclomatic complexity for this function
        let complexity = 1;
        traverse(
          path.node,
          {
            IfStatement() {
              complexity++;
            },
            ConditionalExpression() {
              complexity++;
            },
            LogicalExpression(lPath) {
              if (lPath.node.operator === '&&' || lPath.node.operator === '||') {
                complexity++;
              }
            },
            SwitchCase(sPath) {
              // Don't count default case
              if (sPath.node.test !== null) {
                complexity++;
              }
            },
            ForStatement() {
              complexity++;
            },
            WhileStatement() {
              complexity++;
            },
            DoWhileStatement() {
              complexity++;
            },
            ForInStatement() {
              complexity++;
            },
            ForOfStatement() {
              complexity++;
            },
            CatchClause() {
              complexity++;
            }
          },
          path.scope
        );

        metrics.cyclomaticComplexity += complexity;

        // Calculate function length
        const funcLoc = path.node.loc;
        if (funcLoc) {
          const funcLength = funcLoc.end.line - funcLoc.start.line;
          functionLengths.push(funcLength);
        }
      },

      ClassDeclaration() {
        metrics.numberOfClasses++;
      },
      ClassExpression() {
        metrics.numberOfClasses++;
      },

      ImportDeclaration() {
        metrics.numberOfImports++;
      },

      ExportNamedDeclaration() {
        metrics.numberOfExports++;
      },
      ExportDefaultDeclaration() {
        metrics.numberOfExports++;
      },
      ExportAllDeclaration() {
        metrics.numberOfExports++;
      }
    });

    metrics.maxNestingDepth = maxDepth;
    metrics.averageFunctionLength =
      functionLengths.length > 0
        ? functionLengths.reduce((a, b) => a + b, 0) / functionLengths.length
        : 0;

    // Calculate cognitive complexity (simplified)
    metrics.cognitiveComplexity = this.calculateCognitiveComplexity(ast);

    // Calculate maintainability index
    metrics.maintainabilityIndex = this.calculateMaintainabilityIndex(metrics);

    return metrics;
  }

  /**
   * Extract metrics from multiple files
   */
  extractMetricsForFiles(astResults: ASTResult[]): FileMetrics[] {
    return astResults.map(result => this.extractMetrics(result));
  }

  /**
   * Calculate Lines of Code (excluding blank lines)
   */
  private calculateLOC(code: string): number {
    return code.split('\n').filter(line => line.trim().length > 0).length;
  }

  /**
   * Calculate comment ratio
   */
  private calculateCommentRatio(code: string): number {
    const commentMatches = code.match(/\/\/.*|\/\*[\s\S]*?\*\//g);
    const commentLines = commentMatches ? commentMatches.length : 0;
    const totalLines = code.split('\n').length;
    return totalLines > 0 ? commentLines / totalLines : 0;
  }

  /**
   * Calculate cognitive complexity (simplified version)
   * Cognitive complexity measures how hard code is to understand
   */
  private calculateCognitiveComplexity(ast: t.File): number {
    let complexity = 0;
    let nestingLevel = 0;

    traverse(ast, {
      // Increment for control flow statements
      IfStatement: {
        enter() {
          complexity += 1 + nestingLevel;
          nestingLevel++;
        },
        exit() {
          nestingLevel--;
        }
      },
      ConditionalExpression() {
        complexity += 1 + nestingLevel;
      },
      SwitchStatement: {
        enter() {
          complexity += 1 + nestingLevel;
          nestingLevel++;
        },
        exit() {
          nestingLevel--;
        }
      },
      ForStatement: {
        enter() {
          complexity += 1 + nestingLevel;
          nestingLevel++;
        },
        exit() {
          nestingLevel--;
        }
      },
      ForInStatement: {
        enter() {
          complexity += 1 + nestingLevel;
          nestingLevel++;
        },
        exit() {
          nestingLevel--;
        }
      },
      ForOfStatement: {
        enter() {
          complexity += 1 + nestingLevel;
          nestingLevel++;
        },
        exit() {
          nestingLevel--;
        }
      },
      WhileStatement: {
        enter() {
          complexity += 1 + nestingLevel;
          nestingLevel++;
        },
        exit() {
          nestingLevel--;
        }
      },
      DoWhileStatement: {
        enter() {
          complexity += 1 + nestingLevel;
          nestingLevel++;
        },
        exit() {
          nestingLevel--;
        }
      },
      CatchClause: {
        enter() {
          complexity += 1 + nestingLevel;
          nestingLevel++;
        },
        exit() {
          nestingLevel--;
        }
      },
      // Logical operators
      LogicalExpression(path) {
        if (path.node.operator === '&&' || path.node.operator === '||') {
          complexity += 1;
        }
      }
    });

    return complexity;
  }

  /**
   * Calculate Maintainability Index
   * Microsoft's formula (simplified): MI = 171 - 5.2 * ln(V) - 0.23 * CC - 16.2 * ln(LOC)
   * Where V = Halstead Volume (approximated here)
   */
  private calculateMaintainabilityIndex(metrics: FileMetrics): number {
    const volume = metrics.linesOfCode * Math.log2(metrics.numberOfFunctions + 1);
    const complexity = metrics.cyclomaticComplexity || 1;
    const loc = metrics.linesOfCode || 1;

    let mi = 171 - 5.2 * Math.log(volume) - 0.23 * complexity - 16.2 * Math.log(loc);

    // Normalize to 0-100 scale
    mi = Math.max(0, Math.min(100, mi));

    return Math.round(mi * 10) / 10; // Round to 1 decimal
  }

  /**
   * Get default metrics for unparsed files
   */
  private getDefaultMetrics(filePath: string): FileMetrics {
    return {
      filePath,
      linesOfCode: 0,
      cyclomaticComplexity: 0,
      cognitiveComplexity: 0,
      maxNestingDepth: 0,
      numberOfFunctions: 0,
      averageFunctionLength: 0,
      numberOfClasses: 0,
      numberOfImports: 0,
      numberOfExports: 0,
      commentRatio: 0,
      maintainabilityIndex: 0
    };
  }

  /**
   * Get aggregate metrics for entire repository
   */
  getAggregateMetrics(fileMetrics: FileMetrics[]): {
    totalFiles: number;
    totalLOC: number;
    averageComplexity: number;
    averageMaintainability: number;
    totalFunctions: number;
    totalClasses: number;
  } {
    const total = fileMetrics.reduce(
      (acc, metrics) => ({
        totalLOC: acc.totalLOC + metrics.linesOfCode,
        totalComplexity: acc.totalComplexity + metrics.cyclomaticComplexity,
        totalMaintainability: acc.totalMaintainability + metrics.maintainabilityIndex,
        totalFunctions: acc.totalFunctions + metrics.numberOfFunctions,
        totalClasses: acc.totalClasses + metrics.numberOfClasses
      }),
      {
        totalLOC: 0,
        totalComplexity: 0,
        totalMaintainability: 0,
        totalFunctions: 0,
        totalClasses: 0
      }
    );

    return {
      totalFiles: fileMetrics.length,
      totalLOC: total.totalLOC,
      averageComplexity:
        fileMetrics.length > 0 ? Math.round(total.totalComplexity / fileMetrics.length) : 0,
      averageMaintainability:
        fileMetrics.length > 0
          ? Math.round((total.totalMaintainability / fileMetrics.length) * 10) / 10
          : 0,
      totalFunctions: total.totalFunctions,
      totalClasses: total.totalClasses
    };
  }
}
