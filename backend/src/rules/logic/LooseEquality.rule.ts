import { BaseRule } from '../base/BaseRule';
import { RuleContext } from '../base/Rule.interface';
import traverse from '@babel/traverse';

/**
 * Detects usage of == or != instead of === or !==
 * Loose equality can lead to unexpected type coercion bugs
 */
export class LooseEqualityRule extends BaseRule {
  id = 'logic/loose-equality';
  name = 'Loose Equality';
  category = 'logic' as const;
  description = 'Using == or != can lead to unexpected type coercion';
  severity = 'medium' as const;

  check(context: RuleContext): void {
    traverse(context.ast, {
      BinaryExpression: (path) => {
        const operator = path.node.operator;

        if (operator === '==' || operator === '!=') {
          const loc = path.node.loc;
          const strictOperator = operator === '==' ? '===' : '!==';

          this.addViolation(
            context,
            `Use strict equality ${strictOperator} instead of ${operator}`,
            loc?.start.line || 0,
            loc?.start.column || 0,
            `Replace ${operator} with ${strictOperator} to avoid type coercion`
          );
        }
      }
    });
  }
}
