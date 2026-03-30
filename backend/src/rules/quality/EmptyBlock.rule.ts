import { BaseRule } from '../base/BaseRule';
import { RuleContext } from '../base/Rule.interface';
import traverse from '@babel/traverse';

/**
 * Detects empty blocks (if {}, catch {}, etc.)
 * Empty blocks may indicate incomplete code or missed error handling
 */
export class EmptyBlockRule extends BaseRule {
  id = 'quality/empty-block';
  name = 'Empty Block';
  category = 'quality' as const;
  description = 'Empty code blocks may indicate incomplete implementation';
  severity = 'low' as const;

  check(context: RuleContext): void {
    const self = this;

    traverse(context.ast, {
      BlockStatement(path) {
        if (path.node.body.length === 0) {
          const loc = path.node.loc;
          if (loc) {
            // Check if it's in a catch block (more serious)
            const parent = path.parent;
            const isCatchBlock = parent && parent.type === 'CatchClause';

            self.addViolation(
              context,
              isCatchBlock
                ? 'Empty catch block - errors are being silently swallowed'
                : 'Empty code block detected',
              loc.start.line,
              loc.start.column,
              isCatchBlock
                ? 'Add proper error handling or at least log the error'
                : 'Remove empty block or add implementation'
            );
          }
        }
      }
    });
  }
}
