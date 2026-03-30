import { RepoService } from './services/repo.service';
import { ASTService } from './services/ast.service';

async function testPhase1() {
  console.log('=== Phase 1 Test: Repository Cloning and AST Parsing ===\n');

  const repoService = new RepoService();
  const astService = new ASTService();

  // Test with a small public GitHub repo
  const testRepoUrl = 'https://github.com/expressjs/express.git';

  try {
    // Step 1: Clone repository
    console.log(`1. Cloning repository: ${testRepoUrl}`);
    const repoPath = await repoService.cloneRepository(testRepoUrl);
    console.log(`   ✓ Cloned to: ${repoPath}\n`);

    // Step 2: Scan for files
    console.log('2. Scanning for JavaScript/TypeScript files...');
    const files = await repoService.getFiles(repoPath);
    console.log(`   ✓ Found ${files.length} files\n`);

    // Show first 5 files
    console.log('   First 5 files:');
    files.slice(0, 5).forEach((file, index) => {
      console.log(`   ${index + 1}. ${file}`);
    });
    console.log();

    // Step 3: Parse files
    console.log('3. Parsing files to AST...');
    const astResults = await astService.parseFiles(files.slice(0, 10)); // Parse first 10 files only for test
    const successful = astService.getSuccessfullyParsed(astResults);
    const failed = astService.getFailedParses(astResults);

    console.log(`   ✓ Successfully parsed: ${successful.length} files`);
    console.log(`   ✗ Failed to parse: ${failed.length} files\n`);

    if (failed.length > 0) {
      console.log('   Failed files:');
      failed.forEach((result, index) => {
        console.log(`   ${index + 1}. ${result.filePath}`);
        console.log(`      Error: ${result.parseError}\n`);
      });
    }

    // Step 4: Cleanup
    console.log('4. Cleaning up...');
    await repoService.cleanup(repoPath);
    console.log('   ✓ Repository cleaned up\n');

    console.log('=== Phase 1 Test Complete ===');
    console.log(`✅ Successfully cloned, scanned, and parsed repository files!`);

  } catch (error: any) {
    console.error(`\n❌ Test failed: ${error.message}`);
    process.exit(1);
  }
}

// Run test
testPhase1();
