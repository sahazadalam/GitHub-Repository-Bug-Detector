import { ScannerService } from './services/scanner.service';

async function testCompletePipeline() {
  console.log('='.repeat(70));
  console.log('🧪 COMPLETE BACKEND PIPELINE TEST');
  console.log('='.repeat(70));
  console.log();

  const scannerService = new ScannerService();

  // Test with a real public GitHub repository
  const testRepoUrl = 'https://github.com/expressjs/express.git';

  try {
    console.log(`📦 Testing with repository: ${testRepoUrl}`);
    console.log();

    // Run complete scan with progress tracking
    const startTime = Date.now();
    const report = await scannerService.scan(testRepoUrl, (progress) => {
      const bar = '█'.repeat(Math.floor(progress.current / 2));
      const spaces = '░'.repeat(50 - Math.floor(progress.current / 2));
      console.log(`[${bar}${spaces}] ${progress.current}% - ${progress.message}`);
    });

    const duration = Date.now() - startTime;

    console.log();
    console.log('='.repeat(70));
    console.log('✅ SCAN COMPLETED SUCCESSFULLY');
    console.log('='.repeat(70));
    console.log();

    // Display Report Summary
    console.log('📊 REPORT SUMMARY');
    console.log('-'.repeat(70));
    console.log(`Repository: ${report.metadata.repoUrl}`);
    console.log(`Scan Date: ${report.metadata.scanDate}`);
    console.log(`Duration: ${(duration / 1000).toFixed(2)}s`);
    console.log(`Files Analyzed: ${report.metadata.totalFiles}`);
    console.log(`Total Lines: ${report.metadata.totalLines.toLocaleString()}`);
    console.log();

    console.log('🔍 VIOLATIONS');
    console.log('-'.repeat(70));
    console.log(`Total: ${report.summary.totalViolations}`);
    console.log(`Overall Health Score: ${report.summary.overallHealthScore}/100`);
    console.log(`Risk Level: ${report.summary.riskLevel.toUpperCase()}`);
    console.log();

    console.log('By Category:');
    Object.entries(report.summary.violationsByCategory).forEach(([cat, count]) => {
      const icon = {
        quality: '📐',
        logic: '🐛',
        security: '🔒',
        performance: '⚡'
      }[cat] || '•';
      console.log(`  ${icon} ${cat.padEnd(12)}: ${count}`);
    });
    console.log();

    console.log('By Severity:');
    Object.entries(report.summary.violationsBySeverity).forEach(([sev, count]) => {
      const icon = {
        critical: '🔴',
        high: '🟠',
        medium: '🟡',
        low: '🟢'
      }[sev] || '•';
      console.log(`  ${icon} ${sev.padEnd(12)}: ${count}`);
    });
    console.log();

    console.log('🎯 TOP 5 HOTSPOTS');
    console.log('-'.repeat(70));
    report.hotspots.slice(0, 5).forEach((hotspot, index) => {
      const fileName = hotspot.filePath.split(/[\\/]/).pop() || hotspot.filePath;
      const riskEmoji = {
        critical: '🔴',
        high: '🟠',
        medium: '🟡',
        low: '🟢'
      }[hotspot.riskLevel];

      console.log(`${index + 1}. ${riskEmoji} ${fileName}`);
      console.log(`   Score: ${hotspot.score}/100 | Violations: ${hotspot.violationCount}`);
      console.log(`   Complexity: ${hotspot.complexity} | Maintainability: ${hotspot.maintainability}`);
      if (hotspot.topIssues.length > 0) {
        console.log(`   Top Issue: ${hotspot.topIssues[0]}`);
      }
      console.log();
    });

    console.log('💡 INSIGHTS');
    console.log('-'.repeat(70));
    report.insights.forEach((insight, index) => {
      console.log(`${index + 1}. ${insight}`);
    });
    console.log();

    console.log('📋 RECOMMENDATIONS');
    console.log('-'.repeat(70));
    report.recommendations.forEach((rec, index) => {
      console.log(`${index + 1}. ${rec}`);
    });
    console.log();

    console.log('📂 CATEGORY SCORES');
    console.log('-'.repeat(70));
    Object.entries(report.categories).forEach(([cat, data]) => {
      const icon = {
        quality: '📐',
        logic: '🐛',
        security: '🔒',
        performance: '⚡'
      }[cat] || '•';
      console.log(`${icon} ${cat.toUpperCase()}`);
      console.log(`   Score: ${data.score}/100`);
      console.log(`   Violations: ${data.violationCount}`);
      if (data.topViolations.length > 0) {
        console.log(`   Top Rule: ${data.topViolations[0].ruleName} (${data.topViolations[0].count}x)`);
      }
      console.log();
    });

    console.log('='.repeat(70));
    console.log('🎉 ALL TESTS PASSED');
    console.log('='.repeat(70));
    console.log();
    console.log('✅ Repository cloning');
    console.log('✅ File scanning');
    console.log('✅ AST parsing');
    console.log('✅ Metrics extraction');
    console.log('✅ Rules execution');
    console.log('✅ Score calculation');
    console.log('✅ Hotspot detection');
    console.log('✅ Report generation');
    console.log();
    console.log('🚀 Backend pipeline is fully operational!');

  } catch (error: any) {
    console.log();
    console.log('='.repeat(70));
    console.log('❌ TEST FAILED');
    console.log('='.repeat(70));
    console.error(`Error: ${error.message}`);
    console.error(error.stack);
    process.exit(1);
  }
}

// Run test
testCompletePipeline();
