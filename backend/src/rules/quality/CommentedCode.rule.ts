import { BaseRule } from '../base/BaseRule';
import { RuleContext } from '../base/Rule.interface';

/**
 * Detects commented-out code
 * Commented code should be removed and handled via version control
 */
export class CommentedCodeRule extends BaseRule {
  id = 'quality/commented-code';
  name = 'Commented Out Code';
  category = 'quality' as const;
  description = 'Commented-out code should be removed';
  severity = 'low' as const;

  check(context: RuleContext): void {
    const lines = context.code.split('\n');

    lines.forEach((line, index) => {
      const trimmed = line.trim();

      // Check for commented code patterns
      if (trimmed.startsWith('//')) {
        const uncommented = trimmed.substring(2).trim();

        // Look for code-like patterns
        const codePatterns = [
          /^(const|let|var|function|class|if|for|while|return|import|export)\s/,
          /^(console\.|this\.|await|async)/,
          /[={}();]/
        ];

        const looksLikeCode = codePatterns.some(pattern => pattern.test(uncommented));

        if (looksLikeCode && uncommented.length > 10) {
          this.addViolation(
            context,
            'Commented-out code detected',
            index + 1,
            0,
            'Remove commented code and rely on version control instead'
          );
        }
      }
    });
  }
}
