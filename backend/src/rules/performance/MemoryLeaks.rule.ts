import { BaseRule } from '../base/BaseRule';
import { RuleContext } from '../base/Rule.interface';
import traverse from '@babel/traverse';

/**
 * Detects patterns that can lead to memory leaks
 */
export class MemoryLeaksRule extends BaseRule {
  id = 'performance/memory-leaks';
  name = 'Memory Leak Risk';
  category = 'performance' as const;
  description = 'Event listeners and timers that are not cleaned up can cause memory leaks';
  severity = 'medium' as const;

  check(context: RuleContext): void {
    const self = this;
    const eventListenders: Map<number, boolean> = new Map();
    const timers: Map<number, boolean> = new Map();

    traverse(context.ast, {
      CallExpression(path) {
        const callee = path.node.callee;

        // Track addEventListener
        if (
          callee.type === 'MemberExpression' &&
          callee.property.type === 'Identifier' &&
          callee.property.name === 'addEventListener'
        ) {
          const loc = path.node.loc;
          if (loc) {
            eventListenders.set(loc.start.line, false);
          }
        }

        // Track removeEventListener
        if (
          callee.type === 'MemberExpression' &&
          callee.property.type === 'Identifier' &&
          callee.property.name === 'removeEventListener'
        ) {
          // Mark as cleaned up
          eventListenders.forEach((_, key) => {
            eventListenders.set(key, true);
          });
        }

        // Track setInterval/setTimeout
        if (callee.type === 'Identifier' && ['setInterval', 'setTimeout'].includes(callee.name)) {
          const loc = path.node.loc;
          if (loc) {
            timers.set(loc.start.line, false);
          }
        }

        // Track clearInterval/clearTimeout
        if (callee.type === 'Identifier' && ['clearInterval', 'clearTimeout'].includes(callee.name)) {
          timers.forEach((_, key) => {
            timers.set(key, true);
          });
        }
      }
    });

    // Report uncleaned event listeners
    eventListenders.forEach((cleaned, line) => {
      if (!cleaned) {
        self.addViolation(
          context,
          'Event listener may not be removed - potential memory leak',
          line,
          0,
          'Add removeEventListener in cleanup (componentWillUnmount / useEffect cleanup)'
        );
      }
    });

    // Report uncleaned timers
    timers.forEach((cleaned, line) => {
      if (!cleaned) {
        self.addViolation(
          context,
          'Timer (setInterval/setTimeout) may not be cleared - potential memory leak',
          line,
          0,
          'Clear timers in cleanup with clearInterval/clearTimeout'
        );
      }
    });
  }
}
