import { BaseRule } from '../base/BaseRule';
import { RuleContext } from '../base/Rule.interface';
import traverse from '@babel/traverse';

/**
 * Detects unsafe CORS configurations
 */
export class UnsafeCORSRule extends BaseRule {
  id = 'security/unsafe-cors';
  name = 'Unsafe CORS';
  category = 'security' as const;
  description = 'Wildcard CORS origins allow any site to access your API';
  severity = 'high' as const;

  check(context: RuleContext): void {
    const self = this;

    // Check for wildcard CORS
    const hasWildcardCORS = context.code.includes("Access-Control-Allow-Origin', '*'") ||
                             context.code.includes('Access-Control-Allow-Origin": "*"') ||
                             context.code.includes('origin: "*"');

    if (hasWildcardCORS) {
      const lines = context.code.split('\n');
      lines.forEach((line, index) => {
        if (line.includes('*') && (line.includes('origin') || line.includes('Access-Control'))) {
          self.addViolation(
            context,
            'Wildcard (*) CORS origin allows any site to access the API',
            index + 1,
            0,
            'Specify exact allowed origins instead of using wildcard'
          );
        }
      });
    }
  }
}
