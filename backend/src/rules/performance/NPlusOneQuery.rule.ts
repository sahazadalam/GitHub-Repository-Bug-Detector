import { BaseRule } from '../base/BaseRule';
import { RuleContext } from '../base/Rule.interface';
import traverse from '@babel/traverse';

/**
 * Detects N+1 query patterns in database operations
 */
export class NPlusOneQueryRule extends BaseRule {
  id = 'performance/n-plus-one-query';
  name = 'N+1 Query Problem';
  category = 'performance' as const;
  description = 'Database queries inside loops cause N+1 performance issues';
  severity = 'high' as const;

  check(context: RuleContext): void {
    const self = this;
    let loopDepth = 0;

    traverse(context.ast, {
      'ForStatement|WhileStatement|ForOfStatement|ForInStatement': {
        enter() {
          loopDepth++;
        },
        exit() {
          loopDepth--;
        }
      },
      CallExpression(path) {
        if (loopDepth > 0) {
          const callee = path.node.callee;

          // Check for database query patterns
          const isDatabaseCall =
            (callee.type === 'MemberExpression' &&
              callee.property.type === 'Identifier' &&
              ['find', 'findOne', 'query', 'execute', 'select', 'insert', 'update'].includes(
                callee.property.name
              )) ||
            (callee.type === 'Identifier' &&
              ['query', 'execute'].includes(callee.name));

          if (isDatabaseCall) {
            const loc = path.node.loc;
            if (loc) {
              self.addViolation(
                context,
                'Database query inside loop - potential N+1 problem',
                loc.start.line,
                loc.start.column,
                'Batch queries outside the loop or use JOIN operations'
              );
            }
          }
        }
      }
    });
  }
}
