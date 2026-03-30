import { RulesRegistry } from '../rules';
import { RuleContext, RuleViolation } from '../rules/base/Rule.interface';
import { ASTResult } from './ast.service';

/**
 * Service for executing rules against parsed AST
 */
export class RulesService {
  private registry: RulesRegistry;

  constructor() {
    this.registry = new RulesRegistry();
  }

  /**
   * Run all rules against a set of AST results
   * @param astResults - Array of parsed AST results
   * @returns Array of all violations found
   */
  async runAllRules(astResults: ASTResult[]): Promise<RuleViolation[]> {
    const allViolations: RuleViolation[] = [];

    // Only process successfully parsed files
    const validResults = astResults.filter(result => result.ast !== null && !result.parseError);

    for (const astResult of validResults) {
      const violations = this.runRulesOnFile(astResult);
      allViolations.push(...violations);
    }

    return allViolations;
  }

  /**
   * Run all rules on a single file
   * @param astResult - Single AST result
   * @returns Violations found in this file
   */
  runRulesOnFile(astResult: ASTResult): RuleViolation[] {
    if (!astResult.ast) {
      return [];
    }

    const rules = this.registry.getAllRules();
    const violations: RuleViolation[] = [];

    // Create context for rules
    const context: RuleContext = {
      filePath: astResult.filePath,
      code: astResult.code,
      ast: astResult.ast,
      violations: []
    };

    // Execute each rule
    for (const rule of rules) {
      try {
        rule.check(context);
      } catch (error: any) {
        console.error(`Error running rule ${rule.id}:`, error.message);
      }
    }

    return context.violations;
  }

  /**
   * Run rules by category
   */
  runRulesByCategory(
    astResults: ASTResult[],
    category: 'quality' | 'logic' | 'security' | 'performance'
  ): RuleViolation[] {
    const rules = this.registry.getRulesByCategory(category);
    const allViolations: RuleViolation[] = [];

    const validResults = astResults.filter(result => result.ast !== null);

    for (const astResult of validResults) {
      const context: RuleContext = {
        filePath: astResult.filePath,
        code: astResult.code,
        ast: astResult.ast!,
        violations: []
      };

      for (const rule of rules) {
        try {
          rule.check(context);
        } catch (error: any) {
          console.error(`Error running rule ${rule.id}:`, error.message);
        }
      }

      allViolations.push(...context.violations);
    }

    return allViolations;
  }

  /**
   * Get summary of violations
   */
  getViolationsSummary(violations: RuleViolation[]): {
    total: number;
    byCategory: Record<string, number>;
    bySeverity: Record<string, number>;
  } {
    const summary = {
      total: violations.length,
      byCategory: {
        quality: 0,
        logic: 0,
        security: 0,
        performance: 0
      },
      bySeverity: {
        low: 0,
        medium: 0,
        high: 0,
        critical: 0
      }
    };

    violations.forEach(violation => {
      summary.byCategory[violation.category]++;
      summary.bySeverity[violation.severity]++;
    });

    return summary;
  }

  /**
   * Get registered rules count
   */
  getRuleCount(): number {
    return this.registry.getRuleCount();
  }
}
