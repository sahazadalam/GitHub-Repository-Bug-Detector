import { BaseRule } from '../base/BaseRule';
import { RuleContext } from '../base/Rule.interface';
import traverse from '@babel/traverse';

/**
 * Detects functions that are too long
 * Long functions are hard to understand and maintain
 */
export class LongFunctionRule extends BaseRule {
  id = 'quality/long-function';
  name = 'Long Function';
  category = 'quality' as const;
  description = 'Functions with too many lines are hard to understand';
  severity = 'medium' as const;

  private readonly maxLines = 50;

  check(context: RuleContext): void {
    const self = this;

    traverse(context.ast, {
      Function(path) {
        const loc = path.node.loc;
        if (loc) {
          const functionLength = loc.end.line - loc.start.line;

          if (functionLength > self.maxLines) {
            self.addViolation(
              context,
              `Function has ${functionLength} lines (max ${self.maxLines})`,
              loc.start.line,
              loc.start.column,
              'Break down this function into smaller, more focused functions'
            );
          }
        }
      }
    });
  }
}
