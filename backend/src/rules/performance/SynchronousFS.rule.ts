import { BaseRule } from '../base/BaseRule';
import { RuleContext } from '../base/Rule.interface';
import traverse from '@babel/traverse';

/**
 * Detects synchronous file system operations that block the event loop
 */
export class SynchronousFSRule extends BaseRule {
  id = 'performance/synchronous-fs';
  name = 'Synchronous File Operations';
  category = 'performance' as const;
  description = 'Synchronous file operations block the event loop';
  severity = 'medium' as const;

  private readonly syncMethods = [
    'readFileSync',
    'writeFileSync',
    'appendFileSync',
    'mkdirSync',
    'readdirSync',
    'statSync',
    'existsSync'
  ];

  check(context: RuleContext): void {
    const self = this;

    traverse(context.ast, {
      CallExpression(path) {
        const callee = path.node.callee;

        if (callee.type === 'MemberExpression' && callee.property.type === 'Identifier') {
          if (self.syncMethods.includes(callee.property.name)) {
            const loc = path.node.loc;
            if (loc) {
              self.addViolation(
                context,
                `Synchronous ${callee.property.name}() blocks event loop`,
                loc.start.line,
                loc.start.column,
                `Use async version (${callee.property.name.replace('Sync', '')}) instead`
              );
            }
          }
        }
      }
    });
  }
}
