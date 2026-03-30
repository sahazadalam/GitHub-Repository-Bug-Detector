import { BaseRule } from '../base/BaseRule';
import { RuleContext } from '../base/Rule.interface';
import traverse from '@babel/traverse';

/**
 * Detects code with excessive nesting depth
 * Deep nesting makes code hard to read and understand
 */
export class DeepNestingRule extends BaseRule {
  id = 'quality/deep-nesting';
  name = 'Deep Nesting';
  category = 'quality' as const;
  description = 'Code with excessive nesting is difficult to understand';
  severity = 'medium' as const;

  private readonly maxDepth = 4;

  check(context: RuleContext): void {
    let currentDepth = 0;
    let maxDepthReached = 0;
    let violationReported = false;
    const self = this;

    traverse(context.ast, {
      'IfStatement|ForStatement|WhileStatement|DoWhileStatement|ForInStatement|ForOfStatement|SwitchStatement': {
        enter(path) {
          currentDepth++;
          maxDepthReached = Math.max(maxDepthReached, currentDepth);

          if (currentDepth > self.maxDepth && !violationReported) {
            const loc = path.node.loc;
            if (loc) {
              self.addViolation(
                context,
                `Code has nesting depth of ${currentDepth} (max ${self.maxDepth})`,
                loc.start.line,
                loc.start.column,
                'Reduce nesting by extracting functions or using early returns'
              );
              violationReported = true;
            }
          }
        },
        exit() {
          currentDepth--;
        }
      }
    });
  }
}
