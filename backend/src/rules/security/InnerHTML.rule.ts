import { BaseRule } from '../base/BaseRule';
import { RuleContext } from '../base/Rule.interface';
import traverse from '@babel/traverse';

/**
 * Detects dangerous innerHTML assignments that can lead to XSS
 */
export class InnerHTMLRule extends BaseRule {
  id = 'security/inner-html';
  name = 'Unsafe innerHTML';
  category = 'security' as const;
  description = 'innerHTML assignments can lead to XSS vulnerabilities';
  severity = 'critical' as const;

  check(context: RuleContext): void {
    const self = this;

    traverse(context.ast, {
      MemberExpression(path) {
        if (
          path.node.property.type === 'Identifier' &&
          (path.node.property.name === 'innerHTML' ||
            path.node.property.name === 'outerHTML' ||
            path.node.property.name === 'insertAdjacentHTML')
        ) {
          const parent = path.parent;

          // Check if it's being assigned to
          if (parent && parent.type === 'AssignmentExpression') {
            const loc = path.node.loc;
            if (loc) {
              self.addViolation(
                context,
                `Unsafe ${path.node.property.name} usage - potential XSS vulnerability`,
                loc.start.line,
                loc.start.column,
                'Use textContent instead, or properly sanitize HTML input with DOMPurify'
              );
            }
          }
        }
      }
    });
  }
}
