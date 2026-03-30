import { BaseRule } from '../base/BaseRule';
import { RuleContext } from '../base/Rule.interface';
import traverse from '@babel/traverse';

/**
 * Detects switch statements with fall-through cases (missing break)
 */
export class SwitchFallthroughRule extends BaseRule {
  id = 'logic/switch-fallthrough';
  name = 'Switch Fall-through';
  category = 'logic' as const;
  description = 'Switch cases should have break or return statements';
  severity = 'medium' as const;

  check(context: RuleContext): void {
    const self = this;

    traverse(context.ast, {
      SwitchCase(path) {
        const node = path.node;

        // Skip empty cases and default case
        if (node.consequent.length === 0 || node.test === null) {
          return;
        }

        // Check if case has break, return, throw, or continue
        const hasTerminator = node.consequent.some(
          stmt =>
            stmt.type === 'BreakStatement' ||
            stmt.type === 'ReturnStatement' ||
            stmt.type === 'ThrowStatement' ||
            stmt.type === 'ContinueStatement'
        );

        if (!hasTerminator) {
          const loc = node.loc;
          if (loc) {
            self.addViolation(
              context,
              'Switch case may fall through (missing break/return)',
              loc.start.line,
              loc.start.column,
              'Add break, return, or comment /* falls through */ if intentional'
            );
          }
        }
      }
    });
  }
}
