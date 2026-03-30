import { BaseRule } from '../base/BaseRule';
import { RuleContext } from '../base/Rule.interface';
import traverse from '@babel/traverse';

/**
 * Detects usage of eval() which can lead to code injection vulnerabilities
 */
export class EvalUsageRule extends BaseRule {
  id = 'security/eval-usage';
  name = 'Eval Usage';
  category = 'security' as const;
  description = 'Using eval() can lead to code injection vulnerabilities';
  severity = 'critical' as const;

  check(context: RuleContext): void {
    traverse(context.ast, {
      CallExpression: (path) => {
        // Check for direct eval() calls
        if (
          path.node.callee.type === 'Identifier' &&
          path.node.callee.name === 'eval'
        ) {
          const loc = path.node.loc;
          this.addViolation(
            context,
            'Dangerous use of eval() detected',
            loc?.start.line || 0,
            loc?.start.column || 0,
            'Remove eval() and use safer alternatives like JSON.parse() or Function constructors with proper validation'
          );
        }

        // Check for new Function() which is similar to eval
        if (
          path.node.callee.type === 'NewExpression' &&
          path.node.callee.callee &&
          path.node.callee.callee.type === 'Identifier' &&
          path.node.callee.callee.name === 'Function'
        ) {
          const loc = path.node.loc;
          this.addViolation(
            context,
            'Dangerous use of new Function() detected (similar to eval)',
            loc?.start.line || 0,
            loc?.start.column || 0,
            'Avoid dynamic code evaluation'
          );
        }
      }
    });
  }
}
