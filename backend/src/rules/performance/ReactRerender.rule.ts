import { BaseRule } from '../base/BaseRule';
import { RuleContext } from '../base/Rule.interface';
import traverse from '@babel/traverse';

/**
 * Detects React patterns that cause unnecessary re-renders
 */
export class ReactRerenderRule extends BaseRule {
  id = 'performance/react-rerender';
  name = 'React Unnecessary Rerenders';
  category = 'performance' as const;
  description = 'Inline functions and objects cause unnecessary React rerenders';
  severity = 'low' as const;

  check(context: RuleContext): void {
    const self = this;

    traverse(context.ast, {
      JSXElement(path) {
        // Check JSX attributes for inline functions
        path.node.openingElement.attributes.forEach((attr: any) => {
          if (attr.type === 'JSXAttribute' && attr.value) {
            const value = attr.value;

            // Check for inline arrow functions
            if (
              value.type === 'JSXExpressionContainer' &&
              (value.expression.type === 'ArrowFunctionExpression' ||
                value.expression.type === 'FunctionExpression')
            ) {
              const loc = attr.loc;
              if (loc) {
                self.addViolation(
                  context,
                  'Inline function in JSX prop causes rerenders',
                  loc.start.line,
                  loc.start.column,
                  'Move function outside component or use useCallback()'
                );
              }
            }

            // Check for inline objects
            if (value.type === 'JSXExpressionContainer' && value.expression.type === 'ObjectExpression') {
              const loc = attr.loc;
              if (loc) {
                self.addViolation(
                  context,
                  'Inline object in JSX prop causes rerenders',
                  loc.start.line,
                  loc.start.column,
                  'Move object outside component or use useMemo()'
                );
              }
            }
          }
        });
      }
    });
  }
}
