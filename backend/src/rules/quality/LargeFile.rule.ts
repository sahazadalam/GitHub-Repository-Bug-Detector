import { BaseRule } from '../base/BaseRule';
import { RuleContext } from '../base/Rule.interface';

/**
 * Detects files that are too large
 * Large files are difficult to maintain and test
 */
export class LargeFileRule extends BaseRule {
  id = 'quality/large-file';
  name = 'Large File';
  category = 'quality' as const;
  description = 'Files with too many lines are difficult to maintain';
  severity = 'medium' as const;

  private readonly maxLines = 500;

  check(context: RuleContext): void {
    const lines = context.code.split('\n').filter(line => line.trim().length > 0);

    if (lines.length > this.maxLines) {
      this.addViolation(
        context,
        `File has ${lines.length} lines (max ${this.maxLines})`,
        1,
        0,
        'Consider splitting this file into smaller, more focused modules'
      );
    }
  }
}
