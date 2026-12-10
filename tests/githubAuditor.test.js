import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { auditGitHubPortfolio, evaluateGitHubPortfolio } from '../src/modules/github-auditor/githubAuditor.js';
import { NetworkError, RateLimitError, ValidationError } from '../src/utils/errors.js';

describe('GitHub Portfolio Auditor & API Error Handling (Mocked Responses)', () => {
  it('evaluates simulated public GitHub portfolio data accurately and never inspects private repos', async () => {
    const recentIso = new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString();
    const readmeText = '# DevPilot Sample\n\n## Setup\nInstall dependencies and run tests.\n'.repeat(12);
    const readmeBase64 = Buffer.from(readmeText, 'utf8').toString('base64');

    const mockHttp = {
      async get(url) {
        if (url === '/users/alexdev') {
          return {
            data: {
              login: 'alexdev',
              html_url: 'https://github.com/alexdev',
              name: 'Alex Dev',
              bio: 'Full Stack Developer building Node.js and React tools.',
              location: 'Bengaluru',
              blog: 'https://alexdev.example.com',
              followers: 15,
              following: 8,
              public_repos: 3
            }
          };
        }
        if (url.startsWith('/users/alexdev/repos')) {
          return {
            data: [
              {
                name: 'api-starter',
                html_url: 'https://github.com/alexdev/api-starter',
                description: 'Production Node.js REST API starter with Docker and tests.',
                language: 'JavaScript',
                stargazers_count: 12,
                forks_count: 3,
                topics: ['nodejs', 'rest-api'],
                license: { spdx_id: 'MIT' },
                fork: false,
                archived: false,
                size: 450,
                pushed_at: recentIso
              },
              {
                name: 'react-ui-kit',
                html_url: 'https://github.com/alexdev/react-ui-kit',
                description: 'Accessible React component library built with TypeScript.',
                language: 'TypeScript',
                stargazers_count: 5,
                forks_count: 1,
                topics: ['react', 'typescript'],
                license: { spdx_id: 'MIT' },
                fork: false,
                archived: false,
                size: 320,
                pushed_at: recentIso
              },
              {
                name: 'forked-lib',
                html_url: 'https://github.com/alexdev/forked-lib',
                description: 'Forked repo',
                language: 'Python',
                fork: true,
                archived: false,
                pushed_at: recentIso
              }
            ]
          };
        }
        if (url.endsWith('/readme')) {
          return {
            data: {
              encoding: 'base64',
              content: readmeBase64,
              size: readmeText.length
            }
          };
        }
        throw new Error(`Unexpected URL ${url}`);
      }
    };

    const audit = await auditGitHubPortfolio('https://github.com/alexdev', { httpClient: mockHttp });
    assert.equal(audit.username, 'alexdev');
    assert.equal(audit.originalReposCount, 2);
    assert.equal(audit.forkedReposCount, 1);
    assert.equal(audit.rawSummary.privateReposInspected, false);
    assert.ok(audit.portfolioScore >= 65);
    assert.ok(audit.languages.JavaScript === 1);
    assert.ok(audit.languages.TypeScript === 1);
  });

  it('handles 404 not found, 403/429 rate limits, and network timeouts properly', async () => {
    const client404 = {
      async get() {
        const err = new Error('Not Found');
        err.response = { status: 404, headers: {} };
        throw err;
      }
    };
    await assert.rejects(
      () => auditGitHubPortfolio('nonexistentuser12345', { httpClient: client404 }),
      ValidationError
    );

    const clientRateLimit = {
      async get() {
        const err = new Error('Forbidden');
        err.response = {
          status: 403,
          headers: { 'x-ratelimit-remaining': '0', 'x-ratelimit-reset': '1760000000' }
        };
        throw err;
      }
    };
    await assert.rejects(
      () => auditGitHubPortfolio('octocat', { httpClient: clientRateLimit }),
      RateLimitError
    );

    const clientTimeout = {
      async get() {
        const err = new Error('timeout');
        err.code = 'ECONNABORTED';
        throw err;
      }
    };
    await assert.rejects(
      () => auditGitHubPortfolio('octocat', { httpClient: clientTimeout }),
      NetworkError
    );
  });

  it('flags empty public repository portfolios without fabricating scores', () => {
    const emptyAudit = evaluateGitHubPortfolio({
      username: 'emptydev',
      profileUrl: 'https://github.com/emptydev',
      profile: { name: '', bio: '', blog: '', location: '', followers: 0, publicReposCount: 0 },
      repositories: [],
      metadata: { inspectedScope: 'public_only', privateReposInspected: false }
    });
    assert.equal(emptyAudit.portfolioScore, 0);
    assert.ok(emptyAudit.weaknesses.length > 0);
  });
});
