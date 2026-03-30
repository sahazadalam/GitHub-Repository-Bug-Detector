import { BaseRule } from '../base/BaseRule';
import { RuleContext } from '../base/Rule.interface';
import traverse from '@babel/traverse';

/**
 * Detects console.log statements left in code
 * Console logs should be removed before production
 */
export class ConsoleLogRule extends BaseRule {
  id = 'quality/console-log';
  name = 'Console Log';
  category = 'quality' as const;
  description = 'Console logs should be removed from production code';
  severity = 'low' as const;

  check(context: RuleContext): void {
    const self = this;

    traverse(context.ast, {
      CallExpression(path) {
        const callee = path.node.callee;

        // Check for console.log, console.warn, console.error, etc.
        if (
          callee.type === 'MemberExpression' &&
          callee.object.type === 'Identifier' &&
          callee.object.name === 'console'
        ) {
          const loc = path.node.loc;
          if (loc) {
            const method = callee.property.type === 'Identifier' ? callee.property.name : 'unknown';
            self.addViolation(
              context,
              `console.${method}() call detected in code`,
              loc.start.line,
              loc.start.column,
              'Remove console statements or replace with proper logging framework'
            );
          }
        }
      }
    });
  }
}
