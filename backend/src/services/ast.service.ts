import { parse } from '@babel/parser';
import * as t from '@babel/types';
import fs from 'fs-extra';

export interface ASTResult {
  filePath: string;
  ast: t.File | null;
  code: string;
  parseError?: string;
}

export class ASTService {
  /**
   * Parse a single file to AST
   * @param filePath - Absolute path to the file
   * @returns AST result with parsed data or error
   */
  async parseFile(filePath: string): Promise<ASTResult> {
    try {
      // Read file content
      const code = await fs.readFile(filePath, 'utf-8');

      try {
        // Parse with Babel parser
        const ast = parse(code, {
          sourceType: 'module',
          plugins: [
            'jsx',
            'typescript',
            'decorators-legacy',
            'classProperties',
            'dynamicImport',
            'optionalChaining',
            'nullishCoalescingOperator',
            'objectRestSpread',
            'asyncGenerators',
            'bigInt',
            'classPrivateProperties',
            'classPrivateMethods',
            'doExpressions',
            'exportDefaultFrom',
            'exportNamespaceFrom',
            'functionBind',
            'importAssertions',
            'importMeta',
            'logicalAssignment',
            'numericSeparator',
            'optionalCatchBinding',
            'partialApplication',
            'privateIn',
            'throwExpressions',
            'topLevelAwait'
          ],
          errorRecovery: true
        });

        return {
          filePath,
          ast,
          code
        };
      } catch (parseError: any) {
        // If parsing fails, return error but still include code
        return {
          filePath,
          ast: null,
          code,
          parseError: parseError.message
        };
      }
    } catch (error: any) {
      // File read error
      return {
        filePath,
        ast: null,
        code: '',
        parseError: `Failed to read file: ${error.message}`
      };
    }
  }

  /**
   * Parse multiple files to AST
   * @param filePaths - Array of absolute file paths
   * @returns Array of AST results
   */
  async parseFiles(filePaths: string[]): Promise<ASTResult[]> {
    const results: ASTResult[] = [];

    // Parse files sequentially to avoid memory issues
    for (const filePath of filePaths) {
      const result = await this.parseFile(filePath);
      results.push(result);
    }

    return results;
  }

  /**
   * Get successfully parsed files (filter out errors)
   * @param results - Array of AST results
   * @returns Only successfully parsed results
   */
  getSuccessfullyParsed(results: ASTResult[]): ASTResult[] {
    return results.filter(result => result.ast !== null && !result.parseError);
  }

  /**
   * Get failed parses
   * @param results - Array of AST results
   * @returns Only failed parse results
   */
  getFailedParses(results: ASTResult[]): ASTResult[] {
    return results.filter(result => result.parseError !== undefined);
  }
}
