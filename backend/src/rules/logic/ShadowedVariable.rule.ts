import { BaseRule } from '../base/BaseRule';
import { RuleContext } from '../base/Rule.interface';
import traverse from '@babel/traverse';

/**
 * Detects variable declarations that shadow outer scope variables
 */
export class ShadowedVariableRule extends BaseRule {
  id = 'logic/shadowed-variable';
  name = 'Shadowed Variable';
  category = 'logic' as const;
  description = 'Variable declarations should not shadow outer scope variables';
  severity = 'medium' as const;

  check(context: RuleContext): void {
    const self = this;
    const declaredVariables: Map<string, number[]> = new Map();

    traverse(context.ast, {
      VariableDeclarator(path) {
        if (path.node.id.type === 'Identifier') {
          const varName = path.node.id.name;
          const loc = path.node.loc;

          if (loc) {
            if (!declaredVariables.has(varName)) {
              declaredVariables.set(varName, []);
            }
            declaredVariables.get(varName)!.push(loc.start.line);
          }
        }
      },
      FunctionDeclaration(path) {
        if (path.node.id && path.node.id.type === 'Identifier') {
          const funcName = path.node.id.name;
          const loc = path.node.loc;

          if (loc) {
            if (!declaredVariables.has(funcName)) {
              declaredVariables.set(funcName, []);
            }
            declaredVariables.get(funcName)!.push(loc.start.line);
          }
        }
      }
    });

    // Report variables declared more than once
    declaredVariables.forEach((lines, varName) => {
      if (lines.length > 1) {
        lines.slice(1).forEach(line => {
          self.addViolation(
            context,
            `Variable '${varName}' shadows a declaration from outer scope`,
            line,
            0,
            'Use a different variable name to avoid confusion'
          );
        });
      }
    });
  }
}
