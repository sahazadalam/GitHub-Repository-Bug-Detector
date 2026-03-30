import { BaseRule } from '../base/BaseRule';
import { RuleContext } from '../base/Rule.interface';
import traverse from '@babel/traverse';

/**
 * Detects magic numbers in code
 * Numbers should be named constants for clarity
 */
export class MagicNumbersRule extends BaseRule {
  id = 'quality/magic-numbers';
  name = 'Magic Numbers';
  category = 'quality' as const;
  description = 'Numeric literals should be defined as named constants';
  severity = 'low' as const;

  // Allowed numbers that are commonly used
  private readonly allowedNumbers = new Set([0, 1, -1, 2, 10, 100, 1000]);

  check(context: RuleContext): void {
    const self = this;

    traverse(context.ast, {
      NumericLiteral(path) {
        const value = path.node.value;

        // Skip allowed numbers
        if (self.allowedNumbers.has(value)) {
          return;
        }

        // Skip if it's in an array/object index
        const parent = path.parent;
        if (parent && parent.type === 'MemberExpression') {
          return;
        }

        const loc = path.node.loc;
        if (loc) {
          self.addViolation(
            context,
            `Magic number ${value} should be defined as a named constant`,
            loc.start.line,
            loc.start.column,
            `Define a const like 'const MAX_RETRIES = ${value}'`
          );
        }
      }
    });
  }
}
