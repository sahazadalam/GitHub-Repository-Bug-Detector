import { BaseRule } from '../base/BaseRule';
import { RuleContext } from '../base/Rule.interface';
import traverse from '@babel/traverse';

/**
 * Detects overly complex conditional expressions
 * Complex conditions are hard to understand and test
 */
export class ComplexConditionsRule extends BaseRule {
  id = 'quality/complex-conditions';
  name = 'Complex Conditions';
  category = 'quality' as const;
  description = 'Complex conditional expressions are hard to understand';
  severity = 'medium' as const;

  private readonly maxOperators = 3;

  check(context: RuleContext): void {
    const self = this;

    traverse(context.ast, {
      IfStatement(path) {
        const operatorCount = self.countLogicalOperators(path.node.test);

        if (operatorCount > self.maxOperators) {
          const loc = path.node.loc;
          if (loc) {
            self.addViolation(
              context,
              `Conditional has ${operatorCount} logical operators (max ${self.maxOperators})`,
              loc.start.line,
              loc.start.column,
              'Break down into smaller conditions or extract to well-named boolean variables'
            );
          }
        }
      }
    });
  }

  private countLogicalOperators(node: any): number {
    let count = 0;

    if (node.type === 'LogicalExpression') {
      count = 1 + this.countLogicalOperators(node.left) + this.countLogicalOperators(node.right);
    } else if (node.type === 'BinaryExpression') {
      count = this.countLogicalOperators(node.left) + this.countLogicalOperators(node.right);
    }

    return count;
  }
}
