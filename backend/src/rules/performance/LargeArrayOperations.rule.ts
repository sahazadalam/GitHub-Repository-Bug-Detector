import { BaseRule } from '../base/BaseRule';
import { RuleContext } from '../base/Rule.interface';
import traverse from '@babel/traverse';

/**
 * Detects inefficient array operations
 */
export class LargeArrayOperationsRule extends BaseRule {
  id = 'performance/large-array-operations';
  name = 'Inefficient Array Operations';
  category = 'performance' as const;
  description = 'Multiple operations on large arrays can be inefficient';
  severity = 'low' as const;

  check(context: RuleContext): void {
    const self = this;

    traverse(context.ast, {
      CallExpression(path) {
        const callee = path.node.callee;

        // Check for chained array methods that iterate multiple times
        if (callee.type === 'MemberExpression') {
          const property = callee.property;

          if (
            property.type === 'Identifier' &&
            ['filter', 'map', 'reduce'].includes(property.name)
          ) {
            const object = callee.object;

            // Check if it's chained
            if (
              object.type === 'CallExpression' &&
              object.callee.type === 'MemberExpression' &&
              object.callee.property.type === 'Identifier' &&
              ['filter', 'map'].includes(object.callee.property.name)
            ) {
              const loc = path.node.loc;
              if (loc) {
                self.addViolation(
                  context,
                  'Chained array operations iterate multiple times',
                  loc.start.line,
                  loc.start.column,
                  'Consider combining operations or using a single reduce() pass'
                );
              }
            }
          }
        }
      }
    });
  }
}
