import { BaseRule } from '../base/BaseRule';
import { RuleContext } from '../base/Rule.interface';

/**
 * Detects files lacking sufficient comments
 * Well-commented code is easier to maintain
 */
export class LackOfCommentsRule extends BaseRule {
  id = 'quality/lack-of-comments';
  name = 'Lack of Comments';
  category = 'quality' as const;
  description = 'Files should have adequate documentation';
  severity = 'low' as const;

  private readonly minCommentRatio = 0.05; // 5% of lines should be comments

  check(context: RuleContext): void {
    const lines = context.code.split('\n');
    const commentLines = (context.code.match(/\/\/|\/\*|\*\//g) || []).length;
    const ratio = lines.length > 0 ? commentLines / lines.length : 0;

    if (ratio < this.minCommentRatio && lines.length > 50) {
      this.addViolation(
        context,
        `File has ${(ratio * 100).toFixed(1)}% comments (min ${this.minCommentRatio * 100}%)`,
        1,
        0,
        'Add comments to explain complex logic and function purposes'
      );
    }
  }
}
