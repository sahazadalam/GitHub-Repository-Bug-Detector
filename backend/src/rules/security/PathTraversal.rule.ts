import { BaseRule } from '../base/BaseRule';
import { RuleContext } from '../base/Rule.interface';

/**
 * Detects path traversal vulnerabilities
 */
export class PathTraversalRule extends BaseRule {
  id = 'security/path-traversal';
  name = 'Path Traversal';
  category = 'security' as const;
  description = 'File path operations with user input can lead to path traversal attacks';
  severity = 'critical' as const;

  check(context: RuleContext): void {
    const lines = context.code.split('\n');

    lines.forEach((line, index) => {
      // Look for file operations with potential user input
      const hasFileOp = line.includes('readFile') || line.includes('writeFile') ||
                        line.includes('fs.') || line.includes('path.join');
      const hasUserInput = line.includes('req.') || line.includes('params') ||
                           line.includes('query') || line.includes('body');

      if (hasFileOp && hasUserInput) {
        this.addViolation(
          context,
          'Potential path traversal - file operation uses user input',
          index + 1,
          0,
          'Validate and sanitize file paths. Use path.normalize() and check against allowed directories'
        );
      }
    });
  }
}
