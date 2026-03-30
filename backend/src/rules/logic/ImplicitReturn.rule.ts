import { BaseRule } from '../base/BaseRule';
import { RuleContext } from '../base/Rule.interface';
import traverse from '@babel/traverse';

/**
 * Detects implicit return values that might be unintentional
 */
export class ImplicitReturnRule extends BaseRule {
  id = 'logic/implicit-return';
  name = 'Implicit Return';
  category = 'logic' as const;
  description = 'Arrow functions may have unintentional implicit returns';
  severity = 'low' as const;

  check(context: RuleContext): void {
    const self = this;

    traverse(context.ast, {
      ArrowFunctionExpression(path) {
        // Only flag implicit returns that might be unintentional
        if (path.node.expression && path.node.body.type !== 'BlockStatement') {
          const body = path.node.body;

          // Flag if implicit return is an assignment or function call
          if (body.type === 'AssignmentExpression' || body.type === 'CallExpression') {
            const loc = path.node.loc;
            if (loc) {
              self.addViolation(
                context,
                'Arrow function has implicit return - might be unintentional',
                loc.start.line,
                loc.start.column,
                'Use explicit block syntax { } if return is not intended'
              );
            }
          }
        }
      }
    });
  }
}
