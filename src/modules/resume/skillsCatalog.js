/**
 * Curated taxonomy of developer skills, aliases, and domain keyword clusters
 * used across Resume ATS Analysis, Job Matching, and Career Readiness.
 */
export const SKILL_TAXONOMY = [
  // Languages
  { canonical: 'JavaScript', aliases: ['javascript', 'js', 'es6', 'es2022', 'ecmascript'], category: 'Languages' },
  { canonical: 'TypeScript', aliases: ['typescript', 'ts'], category: 'Languages' },
  { canonical: 'Python', aliases: ['python', 'python3', 'py'], category: 'Languages' },
  { canonical: 'Java', aliases: ['java', 'jdk', 'jvm'], category: 'Languages' },
  { canonical: 'C++', aliases: ['c++', 'cpp'], category: 'Languages' },
  { canonical: 'C#', aliases: ['c#', 'csharp', '.net', 'dotnet'], category: 'Languages' },
  { canonical: 'Go', aliases: ['golang', 'go language'], category: 'Languages' },
  { canonical: 'Rust', aliases: ['rust', 'rustlang'], category: 'Languages' },
  { canonical: 'Kotlin', aliases: ['kotlin'], category: 'Languages' },
  { canonical: 'Swift', aliases: ['swift', 'swiftui'], category: 'Languages' },
  { canonical: 'PHP', aliases: ['php', 'laravel'], category: 'Languages' },
  { canonical: 'SQL', aliases: ['sql', 't-sql', 'pl/sql'], category: 'Languages' },
  { canonical: 'HTML5', aliases: ['html', 'html5'], category: 'Frontend' },
  { canonical: 'CSS3', aliases: ['css', 'css3', 'scss', 'sass'], category: 'Frontend' },

  // Frontend
  { canonical: 'React', aliases: ['react', 'reactjs', 'react.js'], category: 'Frontend' },
  { canonical: 'Next.js', aliases: ['next.js', 'nextjs'], category: 'Frontend' },
  { canonical: 'Vue.js', aliases: ['vue', 'vue.js', 'vuejs'], category: 'Frontend' },
  { canonical: 'Angular', aliases: ['angular', 'angularjs'], category: 'Frontend' },
  { canonical: 'Tailwind CSS', aliases: ['tailwind', 'tailwindcss', 'tailwind css'], category: 'Frontend' },
  { canonical: 'Redux', aliases: ['redux', 'redux toolkit'], category: 'Frontend' },
  { canonical: 'Webpack / Vite', aliases: ['webpack', 'vite', 'rollup', 'esbuild'], category: 'Frontend' },

  // Backend
  { canonical: 'Node.js', aliases: ['node.js', 'nodejs', 'node'], category: 'Backend' },
  { canonical: 'Express.js', aliases: ['express', 'express.js', 'expressjs'], category: 'Backend' },
  { canonical: 'NestJS', aliases: ['nestjs', 'nest.js'], category: 'Backend' },
  { canonical: 'Django', aliases: ['django'], category: 'Backend' },
  { canonical: 'Flask', aliases: ['flask'], category: 'Backend' },
  { canonical: 'FastAPI', aliases: ['fastapi'], category: 'Backend' },
  { canonical: 'Spring Boot', aliases: ['spring boot', 'spring', 'spring mvc'], category: 'Backend' },
  { canonical: 'GraphQL', aliases: ['graphql', 'apollo'], category: 'Backend' },
  { canonical: 'REST APIs', aliases: ['rest', 'restful', 'rest api', 'rest apis'], category: 'Backend' },
  { canonical: 'Microservices', aliases: ['microservices', 'microservice'], category: 'Backend' },

  // Databases
  { canonical: 'PostgreSQL', aliases: ['postgresql', 'postgres'], category: 'Databases' },
  { canonical: 'MySQL', aliases: ['mysql'], category: 'Databases' },
  { canonical: 'MongoDB', aliases: ['mongodb', 'mongo', 'mongoose'], category: 'Databases' },
  { canonical: 'SQLite', aliases: ['sqlite', 'sqlite3'], category: 'Databases' },
  { canonical: 'Redis', aliases: ['redis'], category: 'Databases' },
  { canonical: 'Firebase', aliases: ['firebase', 'firestore'], category: 'Databases' },

  // Cloud & DevOps
  { canonical: 'Docker', aliases: ['docker', 'dockerfile', 'docker-compose'], category: 'Cloud & DevOps' },
  { canonical: 'Kubernetes', aliases: ['kubernetes', 'k8s', 'helm'], category: 'Cloud & DevOps' },
  { canonical: 'AWS', aliases: ['aws', 'amazon web services', 'ec2', 's3', 'lambda'], category: 'Cloud & DevOps' },
  { canonical: 'Google Cloud', aliases: ['gcp', 'google cloud'], category: 'Cloud & DevOps' },
  { canonical: 'Azure', aliases: ['azure', 'microsoft azure'], category: 'Cloud & DevOps' },
  { canonical: 'CI/CD', aliases: ['ci/cd', 'github actions', 'jenkins', 'gitlab ci'], category: 'Cloud & DevOps' },
  { canonical: 'Linux', aliases: ['linux', 'ubuntu', 'bash', 'shell scripting'], category: 'Cloud & DevOps' },
  { canonical: 'Terraform', aliases: ['terraform', 'iac'], category: 'Cloud & DevOps' },
  { canonical: 'Nginx', aliases: ['nginx'], category: 'Cloud & DevOps' },

  // Testing & Tools
  { canonical: 'Git', aliases: ['git', 'github', 'gitlab'], category: 'Tools & Testing' },
  { canonical: 'Jest', aliases: ['jest'], category: 'Tools & Testing' },
  { canonical: 'Playwright / Cypress', aliases: ['playwright', 'cypress', 'selenium'], category: 'Tools & Testing' },
  { canonical: 'Pytest', aliases: ['pytest'], category: 'Tools & Testing' },
  { canonical: 'JUnit', aliases: ['junit'], category: 'Tools & Testing' },
  { canonical: 'Unit Testing', aliases: ['unit testing', 'integration testing', 'tdd', 'automated testing'], category: 'Tools & Testing' },

  // AI / Data
  { canonical: 'Machine Learning', aliases: ['machine learning', 'ml', 'scikit-learn', 'sklearn'], category: 'AI & Data' },
  { canonical: 'Deep Learning', aliases: ['deep learning', 'pytorch', 'tensorflow', 'keras'], category: 'AI & Data' },
  { canonical: 'NLP / LLMs', aliases: ['nlp', 'natural language processing', 'llm', 'langchain', 'rag'], category: 'AI & Data' },
  { canonical: 'Pandas / NumPy', aliases: ['pandas', 'numpy'], category: 'AI & Data' },
  { canonical: 'Data Structures & Algorithms', aliases: ['data structures', 'algorithms', 'dsa', 'leetcode'], category: 'CS Fundamentals' },
  { canonical: 'System Design', aliases: ['system design', 'distributed systems', 'scalability', 'caching'], category: 'CS Fundamentals' },
  { canonical: 'Cybersecurity', aliases: ['cybersecurity', 'owasp', 'oauth', 'jwt', 'encryption'], category: 'Security' },
  { canonical: 'Figma / UI/UX', aliases: ['figma', 'ui/ux', 'wireframing', 'prototyping'], category: 'Design' }
];

export const ACTION_VERBS = [
  'built', 'developed', 'designed', 'architected', 'implemented', 'engineered',
  'deployed', 'optimized', 'reduced', 'improved', 'automated', 'created',
  'launched', 'integrated', 'refactored', 'migrated', 'tested', 'resolved',
  'led', 'mentored', 'collaborated', 'scaled', 'secured', 'delivered'
];

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Extract canonical skills present in arbitrary text (resume or job description).
 */
export function extractSkillsFromText(text) {
  if (!text || typeof text !== 'string') {
    return { skills: [], byCategory: {} };
  }
  const lower = text.toLowerCase();
  const matched = [];
  const byCategory = {};

  for (const entry of SKILL_TAXONOMY) {
    const found = entry.aliases.some((alias) => {
      const pattern = new RegExp(
        `(^|[^a-z0-9+#.])${escapeRegex(alias)}(?=$|[^a-z0-9+#.]|\\.(?![a-z0-9]))`,
        'i'
      );
      return pattern.test(lower);
    });

    if (found) {
      matched.push(entry.canonical);
      if (!byCategory[entry.category]) {
        byCategory[entry.category] = [];
      }
      byCategory[entry.category].push(entry.canonical);
    }
  }

  return { skills: matched, byCategory };
}
