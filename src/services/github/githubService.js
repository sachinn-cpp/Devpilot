import axios from 'axios';
import { getGitHubConfig, LIMITS } from '../../config/settings.js';
import { NetworkError, RateLimitError, ValidationError } from '../../utils/errors.js';
import { validateGitHubUsername } from '../../utils/validators.js';

function createGitHubClient(customClient = null) {
  if (customClient) return customClient;
  const { token, apiBaseUrl } = getGitHubConfig();
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'DevPilot-CLI/1.0'
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return axios.create({
    baseURL: apiBaseUrl,
    timeout: LIMITS.httpTimeoutMs,
    headers
  });
}

function mapGitHubAxiosError(err, username) {
  if (err?.response) {
    const status = err.response.status;
    const headers = err.response.headers || {};
    const remaining = headers['x-ratelimit-remaining'];
    const resetEpoch = headers['x-ratelimit-reset'];
    const resetDate = resetEpoch ? new Date(Number(resetEpoch) * 1000).toISOString() : null;

    if (status === 404) {
      return new ValidationError(
        `GitHub profile "@${username}" was not found or has no public profile.`
      );
    }
    if (status === 401) {
      return new NetworkError(
        'GitHub authentication failed (401). Check or unset GITHUB_TOKEN in your environment.'
      );
    }
    if (status === 403 || status === 429 || remaining === '0') {
      const resetNote = resetDate ? ` Rate limit resets at ${resetDate}.` : '';
      return new RateLimitError(
        `GitHub API rate limit exceeded.${resetNote} Configure GITHUB_TOKEN in .env to increase the limit.`,
        resetDate,
        err
      );
    }
    return new NetworkError(`GitHub API responded with status ${status}.`, err);
  }

  if (err?.code === 'ECONNABORTED') {
    return new NetworkError('GitHub API request timed out. Please try again later.', err);
  }
  return new NetworkError(
    `Unable to reach GitHub API (${err?.message || 'network error'}). Check your internet connection.`,
    err
  );
}

/**
 * Fetch public profile, public repositories, and README status for top non-fork repos.
 * Private repositories are never accessed or inferred.
 */
export async function fetchPublicGitHubPortfolio(inputUsername, { httpClient = null, maxReadmeChecks = 8 } = {}) {
  const username = validateGitHubUsername(inputUsername);
  const client = createGitHubClient(httpClient);

  let profileRes;
  let reposRes;

  try {
    profileRes = await client.get(`/users/${encodeURIComponent(username)}`);
    reposRes = await client.get(
      `/users/${encodeURIComponent(username)}/repos?sort=updated&per_page=30&type=owner`
    );
  } catch (err) {
    throw mapGitHubAxiosError(err, username);
  }

  const profile = profileRes.data || {};
  const repos = Array.isArray(reposRes.data) ? reposRes.data : [];

  // Only inspect README for top non-fork public repositories
  const nonForkRepos = repos.filter((r) => !r.fork).slice(0, maxReadmeChecks);
  const readmeMap = new Map();

  for (const repo of nonForkRepos) {
    try {
      const readmeRes = await client.get(
        `/repos/${encodeURIComponent(username)}/${encodeURIComponent(repo.name)}/readme`
      );
      const data = readmeRes.data || {};
      let decodedContent = '';
      if (data.content && data.encoding === 'base64') {
        decodedContent = Buffer.from(data.content, 'base64').toString('utf8');
      }
      readmeMap.set(repo.name, {
        hasReadme: true,
        size: Number(data.size || decodedContent.length || 0),
        excerpt: decodedContent.slice(0, 1500)
      });
    } catch (err) {
      const status = err?.response?.status;
      if (status === 404) {
        readmeMap.set(repo.name, { hasReadme: false, size: 0, excerpt: '' });
      } else if (status === 403 || status === 429) {
        // Stop further README checks cleanly if rate limited mid-way
        break;
      } else {
        readmeMap.set(repo.name, { hasReadme: false, size: 0, excerpt: '' });
      }
    }
  }

  return {
    username: profile.login || username,
    profileUrl: profile.html_url || `https://github.com/${username}`,
    profile: {
      name: profile.name || '',
      bio: profile.bio || '',
      company: profile.company || '',
      location: profile.location || '',
      blog: profile.blog || '',
      followers: Number(profile.followers || 0),
      following: Number(profile.following || 0),
      publicReposCount: Number(profile.public_repos ?? repos.length),
      createdAt: profile.created_at || null
    },
    repositories: repos.map((r) => ({
      name: r.name,
      htmlUrl: r.html_url,
      description: r.description || '',
      language: r.language || null,
      stars: Number(r.stargazers_count || 0),
      forks: Number(r.forks_count || 0),
      openIssues: Number(r.open_issues_count || 0),
      topics: Array.isArray(r.topics) ? r.topics : [],
      hasHomepage: Boolean(r.homepage && String(r.homepage).trim()),
      license: r.license?.spdx_id || r.license?.name || null,
      isFork: Boolean(r.fork),
      archived: Boolean(r.archived),
      sizeKb: Number(r.size || 0),
      pushedAt: r.pushed_at || r.updated_at || null,
      readme: readmeMap.get(r.name) || null
    })),
    metadata: {
      inspectedScope: 'public_only',
      privateReposInspected: false
    }
  };
}
