import { BaseRule } from '../base/BaseRule';
import { RuleContext } from '../base/Rule.interface';

/**
 * Detects hardcoded secrets, API keys, and tokens
 */
export class HardcodedSecretsRule extends BaseRule {
  id = 'security/hardcoded-secrets';
  name = 'Hardcoded Secrets';
  category = 'security' as const;
  description = 'Hardcoded secrets and API keys are security vulnerabilities';
  severity = 'critical' as const;

  private readonly secretPatterns = [
    /api[_-]?key[\s=:]+['"]([a-zA-Z0-9]{20,})['"]/i,
    /secret[\s=:]+['"]([a-zA-Z0-9]{20,})['"]/i,
    /token[\s=:]+['"]([a-zA-Z0-9]{20,})['"]/i,
    /password[\s=:]+['"]([^'"]{8,})['"]/i,
    /aws[_-]?access[_-]?key/i,
    /private[_-]?key/i,
    /client[_-]?secret/i
  ];

  check(context: RuleContext): void {
    const lines = context.code.split('\n');

    lines.forEach((line, index) => {
      this.secretPatterns.forEach(pattern => {
        if (pattern.test(line)) {
          this.addViolation(
            context,
            'Potential hardcoded secret or API key detected',
            index + 1,
            0,
            'Move secrets to environment variables (.env) and never commit them'
          );
        }
      });
    });
  }
}
