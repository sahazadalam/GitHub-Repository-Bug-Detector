import simpleGit from 'simple-git';
import path from 'path';
import fs from 'fs-extra';
import { v4 as uuidv4 } from 'uuid';
import { glob } from 'glob';

export class RepoService {
  private reposDir: string;

  constructor() {
    this.reposDir = path.join(process.cwd(), '.repos');
  }

  /**
   * Clone a GitHub repository to a temporary directory
   * @param repoUrl - GitHub repository URL
   * @returns Path to the cloned repository
   */
  async cloneRepository(repoUrl: string): Promise<string> {
    // Generate unique ID for this scan
    const scanId = uuidv4();
    const repoPath = path.join(this.reposDir, scanId);

    // Ensure .repos directory exists
    await fs.ensureDir(this.reposDir);

    try {
      // Clone repository with shallow clone for faster cloning
      // Enable long paths for Windows compatibility
      const git = simpleGit();

      await git.clone(repoUrl, repoPath, [
        '--depth', '1', // Shallow clone - only latest commit
        '-c', 'core.longpaths=true' // Enable long paths during clone
      ]);

      return repoPath;
    } catch (error: any) {
      // Cleanup on failure
      await this.cleanup(repoPath);

      // Provide better error messages
      if (error.message.includes('Filename too long') || error.message.includes('unable to create file')) {
        throw new Error('Repository has file paths that are too long for your system. This is a Windows path length limitation. Try a smaller repository or enable Windows long path support.');
      }
      throw new Error(`Failed to clone repository: ${error.message}`);
    }
  }

  /**
   * Scan for JavaScript and TypeScript files in the repository
   * @param repoPath - Path to the cloned repository
   * @returns Array of absolute file paths
   */
  async getFiles(repoPath: string): Promise<string[]> {
    try {
      // Scan for JS/TS files, excluding node_modules, dist, build, etc.
      const patterns = [
        '**/*.js',
        '**/*.ts',
        '**/*.jsx',
        '**/*.tsx'
      ];

      const ignorePatterns = [
        '**/node_modules/**',
        '**/dist/**',
        '**/build/**',
        '**/.next/**',
        '**/out/**',
        '**/coverage/**',
        '**/.git/**',
        '**/vendor/**',
        '**/public/**'
      ];

      const files: string[] = [];

      for (const pattern of patterns) {
        const matches = await glob(pattern, {
          cwd: repoPath,
          ignore: ignorePatterns,
          absolute: true,
          nodir: true
        });
        files.push(...matches);
      }

      // Remove duplicates and return
      return [...new Set(files)];
    } catch (error: any) {
      throw new Error(`Failed to scan files: ${error.message}`);
    }
  }

  /**
   * Clean up cloned repository
   * @param repoPath - Path to the repository to delete
   */
  async cleanup(repoPath: string): Promise<void> {
    try {
      await fs.remove(repoPath);
    } catch (error: any) {
      console.error(`Failed to cleanup repository: ${error.message}`);
    }
  }

  /**
   * Validate if the URL is a valid GitHub repository URL
   * @param repoUrl - Repository URL to validate
   * @returns True if valid, false otherwise
   */
  isValidGitHubUrl(repoUrl: string): boolean {
    const githubPattern = /^https?:\/\/(www\.)?github\.com\/[\w-]+\/[\w.-]+(\.git)?\/?$/;
    return githubPattern.test(repoUrl);
  }
}
