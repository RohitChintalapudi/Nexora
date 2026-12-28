import { RepositoryModel } from '../models/repositoryModel.js';
import { GithubAccountModel } from '../models/githubAccountModel.js';
import { RepositoryFileModel } from '../models/repositoryFileModel.js';
import { githubTokenService } from '../services/githubTokenService.js';
import { FileScanner } from '../services/fileScanner.js';

/**
 * Fetch raw file content on-demand from GitHub Contents API (zero-retention support)
 */
async function fetchGithubFileContent({ owner, repoName, filePath, ref, userId }) {
  const tokenResult = await githubTokenService.getValidToken(userId);
  if (!tokenResult || !tokenResult.token) {
    return { error: 'GitHub connection required to preview source files.', status: 403 };
  }

  let { account, token } = tokenResult;
  const encodedPath = filePath
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/');
  const url = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repoName)}/contents/${encodedPath}?ref=${encodeURIComponent(ref)}`;

  const requestInit = (t) => ({
    headers: {
      Authorization: `Bearer ${t}`,
      'User-Agent': 'Nexora-App',
      Accept: 'application/vnd.github.raw+json'
    }
  });

  let response = await fetch(url, requestInit(token));
  if (response.status === 401) {
    const refreshed = await githubTokenService.refreshAccessToken(account);
    if (refreshed) {
      response = await fetch(url, requestInit(refreshed.access_token));
    }
  }

  if (!response.ok) {
    return { error: `Could not fetch file from GitHub (HTTP ${response.status})`, status: response.status === 404 ? 404 : 502 };
  }

  const content = await response.text();
  return { content };
}

/**
 * Fetch GitHub repository by ID using authenticated user's access token
 */
async function fetchGithubRepoById(githubRepoId, accessToken) {
  const url = `https://api.github.com/repositories/${githubRepoId}`;
  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'User-Agent': 'Nexora-App',
      Accept: 'application/vnd.github.v3+json'
    }
  });

  if (!response.ok) {
    if (response.status === 404 || response.status === 403) {
      return null;
    }
    throw new Error(`GitHub API returned status ${response.status}`);
  }

  return await response.json();
}

export const repositoryController = {
  /**
   * Select & Save a GitHub repository for the authenticated NEXORA user
   * POST /api/repositories
   */
  async selectRepository(req, res) {
    try {
      const { githubRepositoryId } = req.body;

      if (!githubRepositoryId) {
        return res.status(400).json({
          success: false,
          message: 'githubRepositoryId is required'
        });
      }

      // Verify authenticated user has an active GitHub connection
      const tokenResult = await githubTokenService.getValidToken(req.user.id);
      if (!tokenResult || !tokenResult.token) {
        return res.status(403).json({
          success: false,
          message: 'Active GitHub connection required. Please connect GitHub first.'
        });
      }

      const { account, token } = tokenResult;

      // Verify that this repository is accessible via the user's GitHub authorization
      const ghRepo = await fetchGithubRepoById(githubRepositoryId, token);
      if (!ghRepo) {
        return res.status(403).json({
          success: false,
          message: 'Repository is not accessible through your authorized GitHub account.'
        });
      }

      // Persist / upsert the verified repository record
      const repository = await RepositoryModel.upsert({
        userId: req.user.id,
        githubRepositoryId: ghRepo.id,
        name: ghRepo.name,
        fullName: ghRepo.full_name,
        owner: ghRepo.owner?.login || account.username,
        description: ghRepo.description || '',
        isPrivate: Boolean(ghRepo.private),
        defaultBranch: ghRepo.default_branch || 'main',
        language: ghRepo.language || null,
        htmlUrl: ghRepo.html_url,
        githubUpdatedAt: ghRepo.updated_at
      });

      return res.status(201).json({
        success: true,
        message: 'Repository selected and saved successfully',
        repository: {
          id: repository.id,
          userId: repository.user_id,
          githubRepositoryId: repository.github_repository_id,
          name: repository.name,
          fullName: repository.full_name,
          owner: repository.owner,
          description: repository.description,
          private: repository.private,
          defaultBranch: repository.default_branch,
          language: repository.language,
          htmlUrl: repository.html_url,
          githubUpdatedAt: repository.github_updated_at,
          createdAt: repository.created_at,
          updatedAt: repository.updated_at
        }
      });
    } catch (error) {
      console.error('Error selecting repository:', error.message);
      return res.status(500).json({
        success: false,
        message: error.message || 'Failed to save selected repository'
      });
    }
  },

  /**
   * Get all saved repositories for the authenticated user
   * GET /api/repositories
   */
  async getRepositories(req, res) {
    try {
      const rows = await RepositoryModel.findAllByUserId(req.user.id);

      const repositories = rows.map(repo => ({
        id: repo.id,
        userId: repo.user_id,
        githubRepositoryId: repo.github_repository_id,
        name: repo.name,
        fullName: repo.full_name,
        owner: repo.owner,
        description: repo.description,
        private: repo.private,
        defaultBranch: repo.default_branch,
        language: repo.language,
        htmlUrl: repo.html_url,
        githubUpdatedAt: repo.github_updated_at,
        commitSha: repo.commit_sha,
        fileCount: repo.file_count,
        sourceFileCount: repo.source_file_count,
        ignoredFileCount: repo.ignored_file_count,
        totalSourceSizeBytes: repo.total_source_size_bytes,
        ingestedAt: repo.ingested_at,
        latestJobId: repo.latest_job_id || null,
        latestJobStatus: repo.latest_job_status || null,
        latestJobStage: repo.latest_job_stage || null,
        isAnalyzed: Boolean(repo.is_analyzed),
        createdAt: repo.created_at,
        updatedAt: repo.updated_at
      }));

      return res.status(200).json({
        success: true,
        repositories
      });
    } catch (error) {
      console.error('Error fetching repositories:', error.message);
      return res.status(500).json({
        success: false,
        message: 'Failed to retrieve saved repositories'
      });
    }
  },

  /**
   * Get specific saved repository details with strict multi-tenant authorization
   * GET /api/repositories/:id
   */
  async getRepositoryById(req, res) {
    try {
      const { id } = req.params;

      if (!id || isNaN(Number(id))) {
        return res.status(400).json({
          success: false,
          message: 'Invalid repository ID parameter'
        });
      }

      // Enforces multi-tenant ownership check (user_id = req.user.id)
      const repo = await RepositoryModel.findByIdAndUserId(id, req.user.id);

      if (!repo) {
        return res.status(404).json({
          success: false,
          message: 'Repository not found or access denied'
        });
      }

      return res.status(200).json({
        success: true,
        repository: {
          id: repo.id,
          userId: repo.user_id,
          githubRepositoryId: repo.github_repository_id,
          name: repo.name,
          fullName: repo.full_name,
          owner: repo.owner,
          description: repo.description,
          private: repo.private,
          defaultBranch: repo.default_branch,
          language: repo.language,
          htmlUrl: repo.html_url,
          githubUpdatedAt: repo.github_updated_at,
          commitSha: repo.commit_sha,
          fileCount: repo.file_count,
          sourceFileCount: repo.source_file_count,
          ignoredFileCount: repo.ignored_file_count,
          totalSourceSizeBytes: repo.total_source_size_bytes,
          ingestedAt: repo.ingested_at,
          latestJobId: repo.latest_job_id || null,
          latestJobStatus: repo.latest_job_status || null,
          latestJobStage: repo.latest_job_stage || null,
          isAnalyzed: Boolean(repo.is_analyzed),
          createdAt: repo.created_at,
          updatedAt: repo.updated_at
        }
      });
    } catch (error) {
      console.error('Error fetching repository by ID:', error.message);
      return res.status(500).json({
        success: false,
        message: 'Failed to retrieve repository details'
      });
    }
  },

  /**
   * Delete a saved repository for the authenticated user
   * DELETE /api/repositories/:id
   */
  async deleteRepository(req, res) {
    try {
      const { id } = req.params;

      if (!id || isNaN(Number(id))) {
        return res.status(400).json({
          success: false,
          message: 'Invalid repository ID parameter'
        });
      }

      const deleted = await RepositoryModel.deleteByIdAndUserId(id, req.user.id);

      if (!deleted) {
        return res.status(404).json({
          success: false,
          message: 'Repository not found or access denied'
        });
      }

      return res.status(200).json({
        success: true,
        message: 'Repository removed successfully'
      });
    } catch (error) {
      console.error('Error deleting repository:', error.message);
      return res.status(500).json({
        success: false,
        message: 'Failed to delete repository'
      });
    }
  },

  /**
   * Get file content for source reference preview
   * GET /api/repositories/:repositoryId/file-content?path=...
   */
  async getFileContent(req, res) {
    try {
      const { repositoryId } = req.params;
      const filePath = req.query.path;

      if (!repositoryId || isNaN(Number(repositoryId))) {
        return res.status(400).json({
          success: false,
          message: 'Invalid repository ID parameter'
        });
      }

      if (!filePath || typeof filePath !== 'string') {
        return res.status(400).json({
          success: false,
          message: 'File path query parameter is required'
        });
      }

      // Check repository ownership
      const repo = await RepositoryModel.findByIdAndUserId(repositoryId, req.user.id);
      if (!repo) {
        return res.status(404).json({
          success: false,
          message: 'Repository not found or access denied'
        });
      }

      const fileRecord = await RepositoryFileModel.findByPath(repositoryId, req.user.id, filePath);
      if (!fileRecord) {
        return res.status(404).json({
          success: false,
          message: `File "${filePath}" not found in repository index`
        });
      }

      let content = fileRecord.content;

      // Never expose sensitive config files even if requested directly
      if (FileScanner.isSensitiveFile(fileRecord.path)) {
        content = '[REDACTED_SENSITIVE_CONFIGURATION]';
      } else if (content === null && !fileRecord.is_binary) {
        // Zero-retention mode: fetch file content on-demand from GitHub at analyzed commit/branch
        const ref = repo.commit_sha || repo.default_branch || 'main';
        const fetched = await fetchGithubFileContent({
          owner: repo.owner,
          repoName: repo.name,
          filePath: fileRecord.path,
          ref,
          userId: req.user.id
        });

        if (fetched.error) {
          return res.status(fetched.status || 502).json({
            success: false,
            message: fetched.error
          });
        }
        content = fetched.content;
      }

      return res.status(200).json({
        success: true,
        file: {
          id: fileRecord.id,
          path: fileRecord.path,
          name: fileRecord.name,
          extension: fileRecord.extension,
          language: fileRecord.language,
          sizeBytes: fileRecord.size_bytes,
          isBinary: fileRecord.is_binary,
          content,
          linesCount: content ? content.split('\n').length : 0
        }
      });
    } catch (error) {
      console.error('Error fetching file content:', error.message);
      return res.status(500).json({
        success: false,
        message: 'Failed to retrieve file content'
      });
    }
  }
};
