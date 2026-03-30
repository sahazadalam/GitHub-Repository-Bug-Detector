import { BaseRule } from '../base/BaseRule';
import { RuleContext } from '../base/Rule.interface';
import traverse from '@babel/traverse';

/**
 * Detects functions with too many parameters
 * Functions with many parameters are hard to understand and maintain
 */
export class TooManyParamsRule extends BaseRule {
  id = 'quality/too-many-params';
  name = 'Too Many Parameters';
  category = 'quality' as const;
  description = 'Functions with too many parameters are hard to understand and maintain';
  severity = 'medium' as const;

  private readonly maxParams = 4;

  check(context: RuleContext): void {
    traverse(context.ast, {
      Function: (path) => {
        const params = path.node.params;

        if (params.length > this.maxParams) {
          const loc = path.node.loc;
          this.addViolation(
            context,
            `Function has ${params.length} parameters (max ${this.maxParams})`,
            loc?.start.line || 0,
            loc?.start.column || 0,
            'Consider refactoring to accept an options object or breaking into smaller functions'
          );
        }
      }
    });
  }
}
