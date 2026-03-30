import { BaseRule } from '../base/BaseRule';
import { RuleContext } from '../base/Rule.interface';
import traverse from '@babel/traverse';
import * as t from '@babel/types';

/**
 * Detects unhandled promise rejections
 */
export class UnhandledPromiseRule extends BaseRule {
  id = 'logic/unhandled-promise';
  name = 'Unhandled Promise';
  category = 'logic' as const;
  description = 'Promises should have error handling';
  severity = 'high' as const;

  check(context: RuleContext): void {
    const self = this;

    traverse(context.ast, {
      CallExpression(path) {
        const callee = path.node.callee;

        // Check for .then() without .catch()
        if (
          t.isMemberExpression(callee) &&
          t.isIdentifier(callee.property) &&
          callee.property.name === 'then'
        ) {
          const parent = path.parent;

          // Check if followed by .catch()
          const hasCatch =
            t.isMemberExpression(parent) &&
            t.isIdentifier(parent.property) &&
            parent.property.name === 'catch';

          if (!hasCatch) {
            const loc = path.node.loc;
            if (loc) {
              self.addViolation(
                context,
                'Promise .then() called without .catch() - rejections will be unhandled',
                loc.start.line,
                loc.start.column,
                'Add .catch() to handle errors or use try/catch with await'
              );
            }
          }
        }
      }
    });
  }
}
