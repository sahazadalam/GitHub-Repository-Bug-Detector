import { BaseRule } from '../base/BaseRule';
import { RuleContext } from '../base/Rule.interface';

/**
 * Detects SQL injection vulnerabilities from string concatenation
 */
export class SQLInjectionRule extends BaseRule {
  id = 'security/sql-injection';
  name = 'SQL Injection Risk';
  category = 'security' as const;
  description = 'String-concatenated SQL queries are vulnerable to injection';
  severity = 'critical' as const;

  private readonly sqlKeywords = ['SELECT', 'INSERT', 'UPDATE', 'DELETE', 'DROP', 'CREATE'];

  check(context: RuleContext): void {
    const lines = context.code.split('\n');

    lines.forEach((line, index) => {
      // Look for SQL keywords in string concatenation
      const hasSQLKeyword = this.sqlKeywords.some(keyword =>
        line.toUpperCase().includes(keyword)
      );
      const hasStringConcat = line.includes('+') || line.includes('`${');

      if (hasSQLKeyword && hasStringConcat && !line.trim().startsWith('//')) {
        this.addViolation(
          context,
          'Potential SQL injection - query built with string concatenation',
          index + 1,
          0,
          'Use parameterized queries or prepared statements instead'
        );
      }
    });
  }
}
