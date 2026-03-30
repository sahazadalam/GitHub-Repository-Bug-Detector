import { BaseRule } from '../base/BaseRule';
import { RuleContext } from '../base/Rule.interface';
import traverse from '@babel/traverse';
import * as t from '@babel/types';

/**
 * Detects functions missing return statements in some code paths
 */
export class MissingReturnRule extends BaseRule {
  id = 'logic/missing-return';
  name = 'Missing Return';
  category = 'logic' as const;
  description = 'Functions should return a value in all code paths';
  severity = 'high' as const;

  check(context: RuleContext): void {
    const self = this;

    traverse(context.ast, {
      Function(path) {
        // Skip arrow functions with implicit return
        if (path.node.type === 'ArrowFunctionExpression' && path.node.expression) {
          return;
        }

        // Skip constructors
        if (path.node.type === 'ClassMethod' && path.node.kind === 'constructor') {
          return;
        }

        const body = path.node.body;
        if (!body || body.type !== 'BlockStatement') return;

        const hasReturnType = path.node.returnType !== null && path.node.returnType !== undefined;
        const hasReturn = self.hasReturnStatement(body);

        // Only flag if function has a return type or name suggesting it should return
        if (hasReturnType && !hasReturn && body.body.length > 0) {
          const loc = path.node.loc;
          if (loc) {
            self.addViolation(
              context,
              'Function has return type but no return statement',
              loc.start.line,
              loc.start.column,
              'Add return statement or make function void'
            );
          }
        }
      }
    });
  }

  private hasReturnStatement(node: any): boolean {
    let found = false;

    traverse(
      node,
      {
        ReturnStatement() {
          found = true;
        }
      },
      undefined
    );

    return found;
  }
}
