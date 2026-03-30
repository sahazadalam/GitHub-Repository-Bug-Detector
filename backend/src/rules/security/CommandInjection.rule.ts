import { BaseRule } from '../base/BaseRule';
import { RuleContext } from '../base/Rule.interface';
import traverse from '@babel/traverse';

/**
 * Detects command injection vulnerabilities
 */
export class CommandInjectionRule extends BaseRule {
  id = 'security/command-injection';
  name = 'Command Injection';
  category = 'security' as const;
  description = 'Executing shell commands with user input can lead to command injection';
  severity = 'critical' as const;

  check(context: RuleContext): void {
    const self = this;

    traverse(context.ast, {
      CallExpression(path) {
        const callee = path.node.callee;

        // Check for dangerous functions: exec, spawn, execSync, etc.
        if (callee.type === 'Identifier') {
          const dangerousFunctions = ['exec', 'execSync', 'spawn', 'spawnSync', 'execFile'];

          if (dangerousFunctions.includes(callee.name)) {
            const loc = path.node.loc;
            if (loc) {
              self.addViolation(
                context,
                `Potentially unsafe ${callee.name}() - risk of command injection`,
                loc.start.line,
                loc.start.column,
                'Never pass user input directly to shell commands. Use parameterized commands or input validation'
              );
            }
          }
        }
      }
    });
  }
}
