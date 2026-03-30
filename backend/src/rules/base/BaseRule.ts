import { Rule, RuleContext, RuleViolation } from './Rule.interface';

/**
 * Abstract base class for all rules
 * Provides common functionality like adding violations
 */
export abstract class BaseRule implements Rule {
  abstract id: string;
  abstract name: string;
  abstract category: 'quality' | 'logic' | 'security' | 'performance';
  abstract description: string;
  abstract severity: 'low' | 'medium' | 'high' | 'critical';

  /**
   * Abstract method that each rule must implement
   */
  abstract check(context: RuleContext): void;

  /**
   * Helper method to add a violation to the context
   */
  protected addViolation(
    context: RuleContext,
    message: string,
    line: number,
    column: number,
    suggestion?: string
  ): void {
    context.violations.push({
      ruleId: this.id,
      ruleName: this.name,
      category: this.category,
      severity: this.severity,
      message,
      line,
      column,
      filePath: context.filePath,
      suggestion
    });
  }
}
