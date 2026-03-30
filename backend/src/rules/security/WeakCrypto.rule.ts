import { BaseRule } from '../base/BaseRule';
import { RuleContext } from '../base/Rule.interface';
import traverse from '@babel/traverse';

/**
 * Detects usage of weak cryptographic functions
 */
export class WeakCryptoRule extends BaseRule {
  id = 'security/weak-crypto';
  name = 'Weak Cryptography';
  category = 'security' as const;
  description = 'Using weak or insecure cryptographic functions';
  severity = 'high' as const;

  private readonly weakMethods = ['MD5', 'SHA1', 'Math.random'];

  check(context: RuleContext): void {
    const self = this;

    traverse(context.ast, {
      CallExpression(path) {
        const callee = path.node.callee;

        if (callee.type === 'MemberExpression') {
          const property = callee.property;

          if (property.type === 'Identifier') {
            // Check for Math.random() for security purposes
            if (
              callee.object.type === 'Identifier' &&
              callee.object.name === 'Math' &&
              property.name === 'random'
            ) {
              const loc = path.node.loc;
              if (loc) {
                self.addViolation(
                  context,
                  'Math.random() is not cryptographically secure',
                  loc.start.line,
                  loc.start.column,
                  'Use crypto.randomBytes() or crypto.getRandomValues() for security-sensitive operations'
                );
              }
            }
          }
        }

        // Check for MD5, SHA1 in code
        const code = context.code;
        if (code.includes('MD5') || code.includes('SHA1') || code.includes('sha1')) {
          const loc = path.node.loc;
          if (loc) {
            self.addViolation(
              context,
              'Weak hashing algorithm (MD5/SHA1) detected',
              loc.start.line,
              loc.start.column,
              'Use SHA-256 or stronger algorithms'
            );
          }
        }
      }
    });
  }
}
