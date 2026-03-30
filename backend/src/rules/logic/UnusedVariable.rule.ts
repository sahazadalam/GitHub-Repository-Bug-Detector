import { BaseRule } from '../base/BaseRule';
import { RuleContext } from '../base/Rule.interface';
import traverse from '@babel/traverse';

/**
 * Detects unused variables
 */
export class UnusedVariableRule extends BaseRule {
  id = 'logic/unused-variable';
  name = 'Unused Variable';
  category = 'logic' as const;
  description = 'Declared variables should be used';
  severity = 'low' as const;

  check(context: RuleContext): void {
    const self = this;
    const declaredVars: Map<string, { line: number; used: boolean }> = new Map();

    traverse(context.ast, {
      VariableDeclarator(path) {
        if (path.node.id.type === 'Identifier') {
          const varName = path.node.id.name;
          const loc = path.node.loc;
          if (loc && !varName.startsWith('_')) {
            // Skip intentionally unused (prefixed with _)
            declaredVars.set(varName, { line: loc.start.line, used: false });
          }
        }
      },
      Identifier(path) {
        const name = path.node.name;
        if (declaredVars.has(name) && path.parent.type !== 'VariableDeclarator') {
          declaredVars.get(name)!.used = true;
        }
      }
    });

    // Report unused variables
    declaredVars.forEach((info, varName) => {
      if (!info.used) {
        self.addViolation(
          context,
          `Variable '${varName}' is declared but never used`,
          info.line,
          0,
          'Remove unused variable or prefix with underscore if intentionally unused'
        );
      }
    });
  }
}
