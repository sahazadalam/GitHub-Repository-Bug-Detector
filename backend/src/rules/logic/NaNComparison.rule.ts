import { BaseRule } from '../base/BaseRule';
import { RuleContext } from '../base/Rule.interface';
import traverse from '@babel/traverse';

/**
 * Detects incorrect NaN comparisons
 */
export class NaNComparisonRule extends BaseRule {
  id = 'logic/nan-comparison';
  name = 'NaN Comparison';
  category = 'logic' as const;
  description = 'Comparing with NaN using ===/== is always false';
  severity = 'high' as const;

  check(context: RuleContext): void {
    const self = this;

    traverse(context.ast, {
      BinaryExpression(path) {
        const { left, right, operator } = path.node;

        // Check if comparing with NaN
        const isComparison = ['===', '!==', '==', '!='].includes(operator);
        const comparingNaN =
          (left.type === 'Identifier' && left.name === 'NaN') ||
          (right.type === 'Identifier' && right.name === 'NaN');

        if (isComparison && comparingNaN) {
          const loc = path.node.loc;
          if (loc) {
            self.addViolation(
              context,
              'Comparing with NaN directly is always false',
              loc.start.line,
              loc.start.column,
              'Use Number.isNaN() or isNaN() instead'
            );
          }
        }
      }
    });
  }
}
