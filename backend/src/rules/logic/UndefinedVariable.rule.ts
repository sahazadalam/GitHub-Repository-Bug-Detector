import { BaseRule } from '../base/BaseRule';
import { RuleContext } from '../base/Rule.interface';
import traverse from '@babel/traverse';

/**
 * Detects usage of undefined variables
 */
export class UndefinedVariableRule extends BaseRule {
  id = 'logic/undefined-variable';
  name = 'Undefined Variable';
  category = 'logic' as const;
  description = 'Accessing undefined or null without checking';
  severity = 'high' as const;

  check(context: RuleContext): void {
    const self = this;

    traverse(context.ast, {
      MemberExpression(path) {
        const object = path.node.object;

        // Check for direct undefined/null access
        if (object.type === 'Identifier' && (object.name === 'undefined' || object.name === 'null')) {
          const loc = path.node.loc;
          if (loc) {
            self.addViolation(
              context,
              `Attempting to access property of ${object.name}`,
              loc.start.line,
              loc.start.column,
              'Add null/undefined check before accessing properties'
            );
          }
        }
      }
    });
  }
}
