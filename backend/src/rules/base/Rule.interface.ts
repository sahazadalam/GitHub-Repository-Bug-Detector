import * as t from '@babel/types';

/**
 * Represents a violation found by a rule
 */
export interface RuleViolation {
  ruleId: string;
  ruleName: string;
  category: 'quality' | 'logic' | 'security' | 'performance';
  severity: 'low' | 'medium' | 'high' | 'critical';
  message: string;
  line: number;
  column: number;
  filePath: string;
  suggestion?: string;
}

/**
 * Context passed to each rule during execution
 */
export interface RuleContext {
  filePath: string;
  code: string;
  ast: t.File;
  violations: RuleViolation[];
}

/**
 * Base interface that all rules must implement
 */
export interface Rule {
  id: string;
  name: string;
  category: 'quality' | 'logic' | 'security' | 'performance';
  description: string;
  severity: 'low' | 'medium' | 'high' | 'critical';

  /**
   * Execute the rule check on the provided context
   * @param context - The rule context containing AST and file info
   */
  check(context: RuleContext): void;
}
