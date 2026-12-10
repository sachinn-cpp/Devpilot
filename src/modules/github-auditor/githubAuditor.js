import { fetchPublicGitHubPortfolio } from '../../services/github/githubService.js';

function evaluateReadmeQuality(readme) {
  if (!readme || !readme.hasReadme) {
    return { status: 'missing', score: 0, note: 'No README found.' };
  }
  const excerpt = readme.excerpt || '';
  const hasHeadings = /^#{1,3}\s+/m.test(excerpt);
  const hasSetupOrUsage = /\b(?:install|setup|usage|getting started|run|features|tech stack)\b/i.test(excerpt);
  const length = readme.size || excerpt.length;

  if (length >= 500 && hasHeadings && hasSetupOrUsage) {
    return { status: 'strong', score: 100, note: 'Well-structured README with headings and usage/setup details.' };
  }
  if (length >= 180) {
    return { status: 'basic', score: 65, note: 'README exists but could use clearer headings, setup steps, or screenshots.' };
  }
  return { status: 'minimal', score: 30, note: 'Very brief README; expand with project purpose, stack, and setup instructions.' };
}

/**
 * Audit a fetched public GitHub portfolio object deterministically.
 * Exposed separately for unit testing with mock GitHub payloads.
 */
export function evaluateGitHubPortfolio(portfolioData, nowDate = new Date()) {
  const { username, profileUrl, profile, repositories, metadata } = portfolioData;
  const originalRepos = repositories.filter((r) => !r.isFork && !r.archived);
  const forkedRepos = repositories.filter((r) => r.isFork);

  // Language distribution across original repos (fallback to all repos if none)
  const langSource = originalRepos.length > 0 ? originalRepos : repositories;
  const languageCounts = {};
  for (const repo of langSource) {
    if (repo.language) {
      languageCounts[repo.language] = (languageCounts[repo.language] || 0) + 1;
    }
  }

  // Activity check (pushed within 90 days / 180 days)
  const msPerDay = 24 * 60 * 60 * 1000;
  let active90Days = 0;
  let active180Days = 0;
  for (const repo of originalRepos) {
    if (repo.pushedAt) {
      const daysAgo = (nowDate.getTime() - new Date(repo.pushedAt).getTime()) / msPerDay;
      if (daysAgo <= 90) active90Days += 1;
      if (daysAgo <= 180) active180Days += 1;
    }
  }

  // Descriptions, topics, licenses, READMEs
  const withDescription = originalRepos.filter((r) => r.description.trim().length >= 12).length;
  const withTopics = originalRepos.filter((r) => r.topics.length > 0).length;
  const withLicense = originalRepos.filter((r) => Boolean(r.license)).length;

  const readmeChecked = originalRepos.filter((r) => r.readme !== null);
  const readmeEvaluations = readmeChecked.map((r) => ({
    repo: r.name,
    ...evaluateReadmeQuality(r.readme)
  }));
  const avgReadmePct =
    readmeEvaluations.length > 0
      ? Math.round(
          readmeEvaluations.reduce((sum, r) => sum + r.score, 0) / readmeEvaluations.length
        )
      : 0;

  // Transparent Scoring (max 100)
  // 1. Repository Substance (max 22)
  const repoSubstanceScore = Math.min(22, originalRepos.length * 3 + (originalRepos.length >= 3 ? 4 : 0));

  // 2. Documentation & README Quality (max 24)
  const docScore =
    originalRepos.length === 0
      ? 0
      : Math.round((avgReadmePct / 100) * 24);

  // 3. Project Organization (descriptions, topics, licenses) (max 18)
  const descRatio = originalRepos.length > 0 ? withDescription / originalRepos.length : 0;
  const topicRatio = originalRepos.length > 0 ? withTopics / originalRepos.length : 0;
  const licenseRatio = originalRepos.length > 0 ? withLicense / originalRepos.length : 0;
  const organizationScore = Math.round(descRatio * 10 + topicRatio * 4 + licenseRatio * 4);

  // 4. Recent Activity (max 18)
  let activityScore = 0;
  if (active90Days >= 3) activityScore = 18;
  else if (active90Days >= 1) activityScore = 13;
  else if (active180Days >= 1) activityScore = 8;

  // 5. Language Diversity & Profile Presentation (max 18)
  const langCount = Object.keys(languageCounts).length;
  let presentationScore = Math.min(8, langCount * 2.5);
  if (profile.name) presentationScore += 2;
  if (profile.bio && profile.bio.trim().length >= 10) presentationScore += 4;
  if (profile.blog && profile.blog.trim().length > 0) presentationScore += 2;
  if (profile.location) presentationScore += 2;
  presentationScore = Math.min(18, Math.round(presentationScore));

  const portfolioScore = Math.min(
    100,
    Math.round(repoSubstanceScore + docScore + organizationScore + activityScore + presentationScore)
  );

  // Strengths, weaknesses, suggestions
  const strengths = [];
  const weaknesses = [];
  const suggestions = [];

  if (originalRepos.length >= 4) {
    strengths.push(`Maintains ${originalRepos.length} original public repositories.`);
  } else {
    weaknesses.push(`Only ${originalRepos.length} original (non-fork) public repositories found.`);
    suggestions.push('Build and publish 3-5 original projects demonstrating end-to-end problem solving.');
  }

  if (avgReadmePct >= 65) {
    strengths.push('Good README documentation across inspected public repositories.');
  } else if (originalRepos.length > 0) {
    weaknesses.push('Several repositories are missing detailed README documentation.');
    suggestions.push('Add clear README.md files with project overview, tech stack, setup steps, and usage examples.');
  }

  if (descRatio >= 0.7 && originalRepos.length > 0) {
    strengths.push('Most repositories include informative descriptions.');
  } else if (originalRepos.length > 0) {
    weaknesses.push('Some public repositories lack concise descriptions.');
    suggestions.push('Add a 1-line summary description and repository topics/tags to every showcase project.');
  }

  if (active90Days >= 1) {
    strengths.push(`Active public development (${active90Days} repo(s) updated in the last 90 days).`);
  } else {
    weaknesses.push('No public repository updates detected in the last 90 days.');
    suggestions.push('Keep your pinned/featured projects active with clean commits, tests, or documentation updates.');
  }

  if (!profile.bio || profile.bio.trim().length < 10) {
    weaknesses.push('GitHub profile bio is missing or too brief.');
    suggestions.push('Add a concise GitHub bio stating your developer focus and primary tech stack.');
  } else {
    strengths.push('Profile includes a descriptive developer bio.');
  }

  if (withLicense === 0 && originalRepos.length > 0) {
    suggestions.push('Add an open-source license (e.g., MIT) to your showcase repositories.');
  }

  if (forkedRepos.length > originalRepos.length && originalRepos.length > 0) {
    suggestions.push('Pin your original projects on your GitHub profile so forked repositories do not overshadow your own work.');
  }

  // Per-repository observations (top 8 original repos)
  const repoObservations = originalRepos.slice(0, 8).map((repo) => {
    const readmeEval = repo.readme ? evaluateReadmeQuality(repo.readme) : null;
    const notes = [];
    if (!repo.description) notes.push('Missing description');
    if (readmeEval) notes.push(`README: ${readmeEval.status}`);
    if (repo.topics.length === 0) notes.push('No topics');
    if (!repo.license) notes.push('No license');

    return {
      name: repo.name,
      url: repo.htmlUrl,
      language: repo.language || 'Unspecified',
      stars: repo.stars,
      forks: repo.forks,
      pushedAt: repo.pushedAt,
      readmeStatus: readmeEval ? readmeEval.status : 'not_checked',
      observations: notes.length > 0 ? notes : ['Well-organized repository']
    };
  });

  return {
    username,
    profileUrl,
    portfolioScore,
    publicReposCount: profile.publicReposCount,
    originalReposCount: originalRepos.length,
    forkedReposCount: forkedRepos.length,
    languages: languageCounts,
    breakdown: {
      repositorySubstance: { score: repoSubstanceScore, max: 22 },
      documentationQuality: { score: docScore, max: 24 },
      projectOrganization: { score: organizationScore, max: 18 },
      recentActivity: { score: activityScore, max: 18 },
      presentationAndDiversity: { score: presentationScore, max: 18 }
    },
    strengths,
    weaknesses,
    repoObservations,
    suggestions,
    rawSummary: {
      name: profile.name,
      bio: profile.bio,
      followers: profile.followers,
      active90Days,
      active180Days,
      inspectedScope: metadata?.inspectedScope || 'public_only',
      privateReposInspected: false
    },
    disclaimer:
      'Only publicly accessible GitHub profile and repository data was analyzed. Private repositories and private contributions are not inspected.'
  };
}

export async function auditGitHubPortfolio(inputUsername, options = {}) {
  const portfolioData = await fetchPublicGitHubPortfolio(inputUsername, options);
  return evaluateGitHubPortfolio(portfolioData);
}
