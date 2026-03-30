import { BaseRule } from '../base/BaseRule';
import { RuleContext } from '../base/Rule.interface';
import traverse from '@babel/traverse';

/**
 * Detects duplicate/similar code blocks (simplified version)
 * Looks for functions/blocks with identical or very similar structure
 */
export class DuplicateCodeRule extends BaseRule {
  id = 'quality/duplicate-code';
  name = 'Duplicate Code';
  category = 'quality' as const;
  description = 'Similar code blocks should be refactored into reusable functions';
  severity = 'medium' as const;

  check(context: RuleContext): void {
    const self = this;
    const functionBodies: Map<string, { line: number; column: number }[]> = new Map();

    traverse(context.ast, {
      Function(path) {
        const loc = path.node.loc;
        if (!loc || !path.node.body) return;

        // Create a simplified signature of the function body
        const bodySignature = self.getFunctionBodySignature(path.node.body);

        if (bodySignature && bodySignature.length > 50) {
          // Only check substantial functions
          if (!functionBodies.has(bodySignature)) {
            functionBodies.set(bodySignature, []);
          }
          functionBodies.get(bodySignature)!.push({
            line: loc.start.line,
            column: loc.start.column
          });
        }
      }
    });

    // Report duplicates
    functionBodies.forEach((locations, signature) => {
      if (locations.length > 1) {
        locations.forEach(loc => {
          self.addViolation(
            context,
            `Similar code structure detected (${locations.length} occurrences). Consider refactoring.`,
            loc.line,
            loc.column,
            'Extract common logic into a shared function'
          );
        });
      }
    });
  }

  private getFunctionBodySignature(body: any): string {
    // Create a simplified signature by stringifying the AST type structure
    if (!body) return '';

    const extractStructure = (node: any): string => {
      if (!node || typeof node !== 'object') return '';

      if (Array.isArray(node)) {
        return node.map(extractStructure).join(',');
      }

      // Use node type to create signature
      let sig = node.type || '';

      if (node.body) sig += extractStructure(node.body);
      if (node.consequent) sig += extractStructure(node.consequent);
      if (node.alternate) sig += extractStructure(node.alternate);

      return sig;
    };

    return extractStructure(body);
  }
}
