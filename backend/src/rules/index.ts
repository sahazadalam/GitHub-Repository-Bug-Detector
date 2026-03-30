import { Rule } from './base/Rule.interface';

// Import quality rules (11 total)
import { TooManyParamsRule } from './quality/TooManyParams.rule';
import { LargeFileRule } from './quality/LargeFile.rule';
import { LongFunctionRule } from './quality/LongFunction.rule';
import { DeepNestingRule } from './quality/DeepNesting.rule';
import { EmptyBlockRule } from './quality/EmptyBlock.rule';
import { CommentedCodeRule } from './quality/CommentedCode.rule';
import { MagicNumbersRule } from './quality/MagicNumbers.rule';
import { ComplexConditionsRule } from './quality/ComplexConditions.rule';
import { LackOfCommentsRule } from './quality/LackOfComments.rule';
import { ConsoleLogRule } from './quality/ConsoleLog.rule';
import { DuplicateCodeRule } from './quality/DuplicateCode.rule';

// Import logic rules (10 total)
import { LooseEqualityRule } from './logic/LooseEquality.rule';
import { MissingReturnRule } from './logic/MissingReturn.rule';
import { MissingAwaitRule } from './logic/MissingAwait.rule';
import { SwitchFallthroughRule } from './logic/SwitchFallthrough.rule';
import { ShadowedVariableRule } from './logic/ShadowedVariable.rule';
import { UndefinedVariableRule } from './logic/UndefinedVariable.rule';
import { UnusedVariableRule } from './logic/UnusedVariable.rule';
import { UnhandledPromiseRule } from './logic/UnhandledPromise.rule';
import { ImplicitReturnRule } from './logic/ImplicitReturn.rule';
import { NaNComparisonRule } from './logic/NaNComparison.rule';

// Import security rules (9 total)
import { EvalUsageRule } from './security/EvalUsage.rule';
import { HardcodedSecretsRule } from './security/HardcodedSecrets.rule';
import { InnerHTMLRule } from './security/InnerHTML.rule';
import { SQLInjectionRule } from './security/SQLInjection.rule';
import { UnsafeCORSRule } from './security/UnsafeCORS.rule';
import { WeakCryptoRule } from './security/WeakCrypto.rule';
import { CommandInjectionRule } from './security/CommandInjection.rule';
import { PathTraversalRule } from './security/PathTraversal.rule';
import { XSSVulnerabilityRule } from './security/XSSVulnerability.rule';

// Import performance rules (7 total)
import { NestedLoopsRule } from './performance/NestedLoops.rule';
import { NPlusOneQueryRule } from './performance/NPlusOneQuery.rule';
import { SynchronousFSRule } from './performance/SynchronousFS.rule';
import { BlockingOperationsRule } from './performance/BlockingOperations.rule';
import { LargeArrayOperationsRule } from './performance/LargeArrayOperations.rule';
import { ReactRerenderRule } from './performance/ReactRerender.rule';
import { MemoryLeaksRule } from './performance/MemoryLeaks.rule';

/**
 * Central registry for all detection rules
 * Manages rule registration and retrieval
 */
export class RulesRegistry {
  private rules: Map<string, Rule> = new Map();

  constructor() {
    this.registerDefaultRules();
  }

  /**
   * Register all default rules
   */
  private registerDefaultRules(): void {
    const rules: Rule[] = [
      // Quality rules (11)
      new TooManyParamsRule(),
      new LargeFileRule(),
      new LongFunctionRule(),
      new DeepNestingRule(),
      new EmptyBlockRule(),
      new CommentedCodeRule(),
      new MagicNumbersRule(),
      new ComplexConditionsRule(),
      new LackOfCommentsRule(),
      new ConsoleLogRule(),
      new DuplicateCodeRule(),

      // Logic rules (10)
      new LooseEqualityRule(),
      new MissingReturnRule(),
      new MissingAwaitRule(),
      new SwitchFallthroughRule(),
      new ShadowedVariableRule(),
      new UndefinedVariableRule(),
      new UnusedVariableRule(),
      new UnhandledPromiseRule(),
      new ImplicitReturnRule(),
      new NaNComparisonRule(),

      // Security rules (9)
      new EvalUsageRule(),
      new HardcodedSecretsRule(),
      new InnerHTMLRule(),
      new SQLInjectionRule(),
      new UnsafeCORSRule(),
      new WeakCryptoRule(),
      new CommandInjectionRule(),
      new PathTraversalRule(),
      new XSSVulnerabilityRule(),

      // Performance rules (7)
      new NestedLoopsRule(),
      new NPlusOneQueryRule(),
      new SynchronousFSRule(),
      new BlockingOperationsRule(),
      new LargeArrayOperationsRule(),
      new ReactRerenderRule(),
      new MemoryLeaksRule()
    ];

    rules.forEach(rule => this.registerRule(rule));
  }

  /**
   * Register a single rule
   */
  registerRule(rule: Rule): void {
    if (this.rules.has(rule.id)) {
      console.warn(`Rule ${rule.id} is already registered. Skipping.`);
      return;
    }
    this.rules.set(rule.id, rule);
  }

  /**
   * Get all registered rules
   */
  getAllRules(): Rule[] {
    return Array.from(this.rules.values());
  }

  /**
   * Get rule by ID
   */
  getRule(ruleId: string): Rule | undefined {
    return this.rules.get(ruleId);
  }

  /**
   * Get rules by category
   */
  getRulesByCategory(category: 'quality' | 'logic' | 'security' | 'performance'): Rule[] {
    return this.getAllRules().filter(rule => rule.category === category);
  }

  /**
   * Get rules by severity
   */
  getRulesBySeverity(severity: 'low' | 'medium' | 'high' | 'critical'): Rule[] {
    return this.getAllRules().filter(rule => rule.severity === severity);
  }

  /**
   * Get total number of registered rules
   */
  getRuleCount(): number {
    return this.rules.size;
  }
}
