import { BaseRule } from '../base/BaseRule';
import { RuleContext } from '../base/Rule.interface';
import traverse from '@babel/traverse';
import * as t from '@babel/types';

/**
 * Detects async functions or promises not being awaited
 */
export class MissingAwaitRule extends BaseRule {
  id = 'logic/missing-await';
  name = 'Missing Await';
  category = 'logic' as const;
  description = 'Async functions and promises should be awaited';
  severity = 'high' as const;

  check(context: RuleContext): void {
    const self = this;

    traverse(context.ast, {
      CallExpression(path) {
        const callee = path.node.callee;

        // Check for common async patterns
        const isPromiseMethod =
          t.isMemberExpression(callee) &&
          t.isIdentifier(callee.property) &&
          ['then', 'catch', 'finally'].includes(callee.property.name);

        const isFetchCall = t.isIdentifier(callee) && callee.name === 'fetch';

        const isAsyncCall =
          t.isCallExpression(callee) ||
          (t.isIdentifier(callee) && callee.name.startsWith('async'));

        if (isPromiseMethod || isFetchCall || isAsyncCall) {
          const parent = path.parent;
          const isAwaited = t.isAwaitExpression(parent);
          const isReturned = t.isReturnStatement(parent);
          const isHandled = t.isMemberExpression(parent);
          const isInVariableDeclarator = t.isVariableDeclarator(parent);

          if (!isAwaited && !isReturned &&!isHandled && !isInVariableDeclarator) {
            const loc = path.node.loc;
            if (loc) {
              self.addViolation(
                context,
                'Promise or async function result not awaited',
                loc.start.line,
                loc.start.column,
                'Add await keyword or handle with .then()/.catch()'
              );
            }
          }
        }
      }
    });
  }
}
