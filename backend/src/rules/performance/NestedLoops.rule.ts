import { BaseRule } from '../base/BaseRule';
import { RuleContext } from '../base/Rule.interface';
import traverse, { NodePath } from '@babel/traverse';
import * as t from '@babel/types';

/**
 * Detects nested loops which can lead to O(n²) or worse time complexity
 */
export class NestedLoopsRule extends BaseRule {
  id = 'performance/nested-loops';
  name = 'Nested Loops';
  category = 'performance' as const;
  description = 'Nested loops can cause performance issues with large datasets';
  severity = 'medium' as const;

  check(context: RuleContext): void {
    let loopDepth = 0;
    const maxDepth = 2; // Flag loops nested 2+ levels deep
    const self = this;

    traverse(context.ast, {
      'ForStatement|WhileStatement|DoWhileStatement|ForInStatement|ForOfStatement': {
        enter(path) {
          loopDepth++;

          if (loopDepth >= maxDepth) {
            const loc = path.node.loc;
            if (loc) {
              self.addViolation(
                context,
                `Nested loop detected (depth: ${loopDepth}). Consider optimizing with better data structures`,
                loc.start.line,
                loc.start.column,
                'Consider using hash maps, sets, or breaking the problem into smaller chunks'
              );
            }
          }
        },
        exit() {
          loopDepth--;
        }
      }
    });
  }
}
