import { RepoService } from './services/repo.service';
import { ASTService } from './services/ast.service';
import { RulesService } from './services/rules.service';

async function testPhase2() {
  console.log('=== Phase 2 Test: Rules Engine ===\n');

  const repoService = new RepoService();
  const astService = new ASTService();
  const rulesService = new RulesService();

  // Test with a small public GitHub repo
  const testRepoUrl = 'https://github.com/expressjs/express.git';

  try {
    // Step 1: Clone and scan
    console.log(`1. Cloning repository: ${testRepoUrl}`);
    const repoPath = await repoService.cloneRepository(testRepoUrl);
    const files = await repoService.getFiles(repoPath);
    console.log(`   ✓ Found ${files.length} files\n`);

    // Step 2: Parse files (limited to 20 for testing)
    console.log('2. Parsing files...');
    const filesToParse = files.slice(0, 20);
    const astResults = await astService.parseFiles(filesToParse);
    const successful = astService.getSuccessfullyParsed(astResults);
    console.log(`   ✓ Successfully parsed: ${successful.length} files\n`);

    // Step 3: Run rules
    console.log('3. Running detection rules...');
    console.log(`   Registered rules: ${rulesService.getRuleCount()}`);
    const violations = await rulesService.runAllRules(successful);
    console.log(`   ✓ Found ${violations.length} violations\n`);

    // Step 4: Display summary
    const summary = rulesService.getViolationsSummary(violations);
    console.log('4. Violations Summary:');
    console.log(`   Total: ${summary.total}`);
    console.log(`   By Category:`);
    console.log(`     - Quality: ${summary.byCategory.quality}`);
    console.log(`     - Logic: ${summary.byCategory.logic}`);
    console.log(`     - Security: ${summary.byCategory.security}`);
    console.log(`     - Performance: ${summary.byCategory.performance}`);
    console.log(`   By Severity:`);
    console.log(`     - Critical: ${summary.bySeverity.critical}`);
    console.log(`     - High: ${summary.bySeverity.high}`);
    console.log(`     - Medium: ${summary.bySeverity.medium}`);
    console.log(`     - Low: ${summary.bySeverity.low}\n`);

    // Step 5: Show sample violations
    if (violations.length > 0) {
      console.log('5. Sample Violations (first 10):');
      violations.slice(0, 10).forEach((v, index) => {
        console.log(`   ${index + 1}. [${v.severity.toUpperCase()}] ${v.ruleName}`);
        console.log(`      File: ${v.filePath.split('\\').pop()}`);
        console.log(`      Line: ${v.line}, Column: ${v.column}`);
        console.log(`      Message: ${v.message}`);
        if (v.suggestion) {
          console.log(`      Suggestion: ${v.suggestion}`);
        }
        console.log();
      });
    }

    // Step 6: Cleanup
    console.log('6. Cleaning up...');
    await repoService.cleanup(repoPath);
    console.log('   ✓ Repository cleaned up\n');

    console.log('=== Phase 2 Test Complete ===');
    console.log(`✅ Rules engine successfully detected ${violations.length} issues!`);

  } catch (error: any) {
    console.error(`\n❌ Test failed: ${error.message}`);
    process.exit(1);
  }
}

// Run test
testPhase2();
