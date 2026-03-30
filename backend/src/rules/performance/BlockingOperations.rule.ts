import { BaseRule } from '../base/BaseRule';
import { RuleContext } from '../base/Rule.interface';
import traverse from '@babel/traverse';

/**
 * Detects blocking operations that hurt performance
 */
export class BlockingOperationsRule extends BaseRule {
  id = 'performance/blocking-operations';
  name = 'Blocking Operations';
  category = 'performance' as const;
  description = 'Blocking operations should be avoided in request handlers';
  severity = 'medium' as const;

  check(context: RuleContext): void {
    const self = this;

    // Look for blocking patterns
    const blockingPatterns = ['sleep', 'while(true)', 'for(;;)'];

    traverse(context.ast, {
      WhileStatement(path) {
        // Check for while(true)
        if (
          path.node.test.type === 'BooleanLiteral' &&
          path.node.test.value === true
        ) {
          const loc = path.node.loc;
          if (loc) {
            self.addViolation(
              context,
              'Infinite while(true) loop can block execution',
              loc.start.line,
              loc.start.column,
              'Use asynchronous patterns or add proper exit conditions'
            );
          }
        }
      },
      ForStatement(path) {
        // Check for infinite for loops
        if (!path.node.test) {
          const loc = path.node.loc;
          if (loc) {
            self.addViolation(
              context,
              'Infinite for loop can block execution',
              loc.start.line,
              loc.start.column,
              'Add proper loop termination condition'
            );
          }
        }
      }
    });
  }
}
