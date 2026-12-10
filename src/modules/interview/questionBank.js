export const INTERVIEW_DOMAINS = [
  'Frontend Development',
  'Backend Development',
  'Full Stack Development',
  'JavaScript / Node.js',
  'Python Development',
  'Java Development',
  'Data Structures and Algorithms',
  'Database Engineering',
  'Cloud & DevOps',
  'AI / Machine Learning',
  'Cybersecurity',
  'Software Testing and QA'
];

export const QUESTION_BANK = {
  'Frontend Development': {
    Beginner: [
      {
        topic: 'DOM & Event Handling',
        question: 'What is event delegation in JavaScript, and why is it useful for performance and dynamic lists?',
        expectedConcepts: ['bubbling', 'parent', 'listener', 'target', 'memory', 'dynamic'],
        approachKeywords: ['attach', 'single', 'container', 'check', 'event.target'],
        idealExplanation:
          'Event delegation attaches a single event listener to a common parent element rather than individual listeners on each child. Because DOM events bubble up, the parent inspects event.target to handle interactions, reducing memory usage and automatically supporting dynamically added child elements.'
      },
      {
        topic: 'CSS Layout',
        question: 'When would you choose CSS Flexbox versus CSS Grid for a page layout?',
        expectedConcepts: ['one-dimensional', 'two-dimensional', 'row', 'column', 'grid', 'flex'],
        approachKeywords: ['alignment', 'layout', 'component', 'track', 'responsive'],
        idealExplanation:
          'Flexbox is designed for one-dimensional layouts (either a row or a column, ideal for navbars, toolbars, and item alignment), whereas CSS Grid excels at two-dimensional layouts (rows and columns simultaneously, ideal for overall page templates and complex card grids).'
      },
      {
        topic: 'Semantic HTML & Accessibility',
        question: 'Why does semantic HTML matter for accessibility and SEO, and give two examples of semantic tags?',
        expectedConcepts: ['screen reader', 'accessibility', 'meaning', 'nav', 'main', 'article', 'button'],
        approachKeywords: ['keyboard', 'assistive', 'structure', 'landmark'],
        idealExplanation:
          'Semantic HTML tags (such as <main>, <nav>, <article>, <header>, <button>) convey document structure and role to screen readers, keyboard navigation tools, and search engines, improving accessibility without extra ARIA workarounds.'
      }
    ],
    Intermediate: [
      {
        topic: 'React Rendering & State',
        question: 'Explain why mutating React state directly causes bugs, and how immutable updates work with useState or reducers.',
        expectedConcepts: ['reference', 're-render', 'shallow', 'immutable', 'copy', 'comparison'],
        approachKeywords: ['spread', 'new object', 'object.is', 'detect'],
        idealExplanation:
          'React compares previous and next state references using Object.is. If you mutate an object or array in place, the reference stays identical so React may skip re-rendering or break memoized children. Creating a new copy (e.g., spread syntax or map/filter) updates the reference cleanly.'
      },
      {
        topic: 'Asynchronous JavaScript',
        question: 'How does the JavaScript event loop prioritize microtasks (Promises) relative to macrotasks (setTimeout)?',
        expectedConcepts: ['call stack', 'microtask', 'macrotask', 'queue', 'promise', 'settimeout'],
        approachKeywords: ['drain', 'order', 'after', 'render', 'execution'],
        idealExplanation:
          'After the current synchronous call stack clears, the event loop drains the entire microtask queue (Promise .then/catch/finally, queueMicrotask) before executing the next macrotask (setTimeout, I/O callback) or repainting.'
      },
      {
        topic: 'Web Security (XSS)',
        question: 'What is Cross-Site Scripting (XSS), and how do modern frontend frameworks and CSP headers help prevent it?',
        expectedConcepts: ['script', 'injection', 'sanitize', 'escape', 'csp', 'innerhtml'],
        approachKeywords: ['untrusted', 'encode', 'dangerouslysetinnerhtml', 'validate'],
        idealExplanation:
          'XSS occurs when untrusted user input is rendered as executable JavaScript in the browser. Frameworks like React escape text interpolations by default (unless dangerouslySetInnerHTML is used), and Content Security Policy (CSP) restricts inline scripts and allowed script origins.'
      }
    ],
    Advanced: [
      {
        topic: 'Frontend Performance',
        question: 'How would you diagnose and fix a slow React dashboard experiencing dropped frames and high Largest Contentful Paint (LCP)?',
        expectedConcepts: ['profiler', 'lcp', 'memoization', 'code splitting', 'virtualization', 'bundle'],
        approachKeywords: ['measure', 'devtools', 'lazy', 're-render', 'network', 'preload'],
        idealExplanation:
          'Start by measuring with Chrome DevTools Performance/Lighthouse and React Profiler. For LCP, reduce bundle size via route/component code splitting, optimize/preload hero images or fonts, and enable SSR/caching. For dropped frames, eliminate unnecessary re-renders, virtualize long lists, and offload heavy computation to Web Workers.'
      },
      {
        topic: 'Browser Caching & State Sync',
        question: 'Explain stale-while-revalidate caching and how you handle race conditions in search-as-you-type UIs.',
        expectedConcepts: ['abortcontroller', 'stale', 'cache', 'race condition', 'cancel', 'revalidate'],
        approachKeywords: ['debounce', 'request', 'out of order', 'sequence', 'cleanup'],
        idealExplanation:
          'Stale-while-revalidate serves cached data immediately for fast UX while fetching fresh data in the background. For search-as-you-type race conditions where older slow responses arrive after newer ones, combine debouncing with AbortController (or request sequence IDs) inside effect cleanup so outdated responses are cancelled or ignored.'
      }
    ]
  },

  'Backend Development': {
    Beginner: [
      {
        topic: 'REST API Design',
        question: 'What is the difference between PUT and PATCH, and what does idempotency mean in HTTP APIs?',
        expectedConcepts: ['replace', 'partial', 'idempotent', 'same result', 'put', 'patch'],
        approachKeywords: ['retry', 'safe', 'status code', 'resource'],
        idealExplanation:
          'PUT replaces an entire resource representation and is idempotent (repeating the exact request leaves the server in the same state). PATCH applies a partial update to specific fields and may or may not be idempotent depending on the operation.'
      },
      {
        topic: 'Authentication Basics',
        question: 'Why should passwords never be encrypted with reversible encryption or plain SHA-256, and what should be used instead?',
        expectedConcepts: ['hash', 'salt', 'bcrypt', 'argon2', 'slow', 'rainbow'],
        approachKeywords: ['one-way', 'work factor', 'brute force', 'unique'],
        idealExplanation:
          'Passwords must be hashed one-way using slow, salted adaptive algorithms like Argon2id or bcrypt. Plain SHA-256 is too fast on GPUs, and reversible encryption risks exposing all passwords if the key leaks. Per-user salts defeat rainbow tables.'
      },
      {
        topic: 'Databases & SQL',
        question: 'What is SQL injection and how do parameterized queries prevent it?',
        expectedConcepts: ['parameterized', 'prepared', 'concatenate', 'data', 'code', 'escape'],
        approachKeywords: ['separate', 'placeholder', 'bind', 'query structure'],
        idealExplanation:
          'SQL injection happens when untrusted input is concatenated into a SQL string, altering query logic. Parameterized queries (prepared statements) send the SQL structure and bound values separately so the database treats input strictly as literal data, never executable SQL.'
      }
    ],
    Intermediate: [
      {
        topic: 'Database Performance',
        question: 'What is the N+1 query problem in backend APIs/ORMs, and how do you detect and resolve it?',
        expectedConcepts: ['loop', 'join', 'eager', 'batch', 'query', 'latency'],
        approachKeywords: ['log', 'in clause', 'preload', 'explain', 'profile'],
        idealExplanation:
          'The N+1 problem occurs when fetching N parent records triggers 1 query plus N separate queries inside a loop for child records. Detect it via SQL query logging/APM, and resolve it using SQL JOINs, eager loading, or batched IN (...) queries.'
      },
      {
        topic: 'Caching & Rate Limiting',
        question: 'Compare Cache-Aside vs Write-Through caching, and name two pitfalls of caching.',
        expectedConcepts: ['cache-aside', 'write-through', 'invalidation', 'stale', 'ttl', 'stampede'],
        approachKeywords: ['miss', 'consistency', 'eviction', 'fallback'],
        idealExplanation:
          'In Cache-Aside, the application reads the cache first and populates it from the DB on a miss. In Write-Through, writes go synchronously to cache and DB together. Key pitfalls include stale data / invalidation bugs, cache stampedes on popular expired keys, and cold-start latency.'
      },
      {
        topic: 'API Reliability',
        question: 'How would you implement graceful shutdown and health checks in a Node.js or backend HTTP service?',
        expectedConcepts: ['sigterm', 'connections', 'drain', 'health', 'readiness', 'close'],
        approachKeywords: ['stop accepting', 'timeout', 'database', 'liveness'],
        idealExplanation:
          'Listen for SIGTERM/SIGINT, mark readiness checks as unhealthy so load balancers stop routing new traffic, close the HTTP server to finish in-flight requests within a timeout, then cleanly close database/Redis connections before exiting. Separate liveness (process alive) from readiness (dependencies reachable).'
      }
    ],
    Advanced: [
      {
        topic: 'Distributed Systems',
        question: 'How would you design an idempotent payment or order-processing endpoint that tolerates network retries and duplicate webhooks?',
        expectedConcepts: ['idempotency key', 'unique constraint', 'transaction', 'outbox', 'retry', 'state'],
        approachKeywords: ['atomic', 'deduplicate', 'store', 'lock', 'webhook'],
        idealExplanation:
          'Require clients to send an Idempotency-Key stored with a unique DB constraint alongside request hash and response state inside a database transaction. Use transactional outbox or atomic state transitions so retries return the recorded outcome without double-charging.'
      },
      {
        topic: 'Rate Limiting Architecture',
        question: 'Design a distributed rate limiter across multiple API server instances. Compare Token Bucket vs Sliding Window Log.',
        expectedConcepts: ['redis', 'token bucket', 'sliding window', 'atomic', 'lua', 'burst'],
        approachKeywords: ['race condition', 'memory', 'fail-open', 'ttl'],
        idealExplanation:
          'Use centralized Redis with atomic Lua scripts (or INCR + EXPIRE) to avoid race conditions across API instances. Token Bucket allows controlled short bursts while enforcing an average rate using small state (tokens + timestamp); Sliding Window Log is exact but stores per-request timestamps, costing more memory.'
      }
    ]
  },

  'Data Structures and Algorithms': {
    Beginner: [
      {
        topic: 'Complexity & Hashing',
        question: 'Explain how a hash map achieves O(1) average lookup time and what happens during hash collisions.',
        expectedConcepts: ['hash function', 'bucket', 'collision', 'o(1)', 'o(n)', 'load factor'],
        approachKeywords: ['chaining', 'probing', 'resize', 'worst case'],
        idealExplanation:
          'A hash function maps keys to array bucket indices in O(1) time. Collisions (two keys hashing to the same bucket) are handled via separate chaining (linked list/tree per bucket) or open addressing/probing. When load factor exceeds a threshold, resizing/rehashing keeps average operations O(1); worst-case degrades to O(n).'
      },
      {
        topic: 'Arrays & Two Pointers',
        question: 'How does the Two Pointers technique improve on brute-force nested loops for sorted array pair problems?',
        expectedConcepts: ['o(n)', 'o(n^2)', 'sorted', 'left', 'right', 'space'],
        approachKeywords: ['converge', 'sum', 'discard', 'in-place'],
        idealExplanation:
          'On a sorted array, placing pointers at both ends lets you compare the sum against the target and move only one pointer (left++ if too small, right-- if too large), reducing time from O(n^2) to O(n) with O(1) extra space.'
      }
    ],
    Intermediate: [
      {
        topic: 'Trees & Graph Traversal',
        question: 'Compare BFS and DFS in terms of data structures, memory usage, and when to choose each.',
        expectedConcepts: ['queue', 'stack', 'shortest path', 'unweighted', 'recursion', 'memory'],
        approachKeywords: ['level', 'depth', 'cycle', 'visited'],
        idealExplanation:
          'BFS uses a queue to explore level by level and guarantees the shortest path in unweighted graphs, though it can use high memory on wide graphs. DFS uses a stack/recursion, uses O(height/depth) memory, and is ideal for cycle detection, topological sort, and exhaustive path/backtracking search.'
      },
      {
        topic: 'Heaps / Priority Queues',
        question: 'How would you find the K largest elements in a stream of N numbers, and what is the time and space complexity?',
        expectedConcepts: ['min-heap', 'size k', 'o(n log k)', 'o(k)', 'stream', 'root'],
        approachKeywords: ['pop', 'compare', 'maintain', 'efficient'],
        idealExplanation:
          'Maintain a min-heap of size K. For each incoming number, push it if heap size < K, or if it is larger than the heap root (minimum), pop the root and push the new number. This runs in O(N log K) time and O(K) space, much better than sorting O(N log N) for streams.'
      }
    ],
    Advanced: [
      {
        topic: 'Dynamic Programming',
        question: 'What two properties indicate a problem can be solved with Dynamic Programming, and how do top-down memoization and bottom-up tabulation compare?',
        expectedConcepts: ['overlapping subproblems', 'optimal substructure', 'memoization', 'tabulation', 'space', 'recursion'],
        approachKeywords: ['state', 'transition', 'base case', 'stack overflow'],
        idealExplanation:
          'DP applies when a problem exhibits overlapping subproblems and optimal substructure. Top-down memoization uses recursion + cache (computes only needed states, risks call-stack overflow), while bottom-up tabulation fills a table iteratively (avoids recursion overhead and often allows space optimization).'
      },
      {
        topic: 'Graph Algorithms',
        question: 'Why does Dijkstra’s algorithm fail with negative edge weights, and what algorithm handles negative weights or detects negative cycles?',
        expectedConcepts: ['greedy', 'negative', 'bellman-ford', 'relax', 'cycle', 'shortest'],
        approachKeywords: ['revisit', 'v-1', 'priority queue', 'invariance'],
        idealExplanation:
          'Dijkstra greedily finalizes the closest unvisited node assuming future edges only add non-negative cost. A negative edge later could produce a shorter path to an already finalized node. Bellman-Ford relaxes all edges V-1 times to handle negative weights and detects negative cycles on the V-th pass.'
      }
    ]
  },

  'Database Engineering': {
    Beginner: [
      {
        topic: 'Normalization & Keys',
        question: 'What is database normalization (up to 3NF), and when might you intentionally denormalize?',
        expectedConcepts: ['redundancy', 'anomaly', 'foreign key', '3nf', 'read', 'denormalize'],
        approachKeywords: ['join', 'update', 'trade-off', 'performance'],
        idealExplanation:
          'Normalization organizes tables to minimize data redundancy and update/delete anomalies (e.g., 3NF ensures non-key columns depend only on the primary key). You may intentionally denormalize for read-heavy analytics or caching where avoiding expensive JOINs outweighs update complexity.'
      },
      {
        topic: 'Transactions',
        question: 'Explain what ACID stands for in relational databases.',
        expectedConcepts: ['atomicity', 'consistency', 'isolation', 'durability', 'rollback', 'commit'],
        approachKeywords: ['all or nothing', 'concurrent', 'crash'],
        idealExplanation:
          'Atomicity means all operations in a transaction succeed or roll back together; Consistency preserves schema/business invariants; Isolation prevents concurrent transactions from corrupting each other; Durability guarantees committed changes survive crashes.'
      }
    ],
    Intermediate: [
      {
        topic: 'Indexing & Query Plans',
        question: 'How does a B-Tree index speed up queries, and why can too many indexes hurt performance?',
        expectedConcepts: ['b-tree', 'o(log n)', 'write', 'insert', 'update', 'storage', 'selectivity'],
        approachKeywords: ['scan', 'explain', 'column order', 'overhead'],
        idealExplanation:
          'A B-Tree keeps sorted keys in a balanced tree so lookups/range scans take O(log n) instead of full table scans. However, every INSERT/UPDATE/DELETE must update each index, slowing writes and consuming extra disk/RAM.'
      }
    ],
    Advanced: [
      {
        topic: 'Scaling & Replication',
        question: 'Compare vertical scaling, read replicas, and horizontal sharding, including challenges introduced by sharding.',
        expectedConcepts: ['replica', 'lag', 'sharding', 'shard key', 'cross-shard', 'rebalance'],
        approachKeywords: ['join', 'transaction', 'hotspot', 'consistency'],
        idealExplanation:
          'Vertical scaling upgrades a single server (simple, hardware ceiling). Read replicas offload read traffic but introduce replication lag. Sharding splits data across nodes by a shard key, adding operational complexity: cross-shard JOINs, distributed transactions, hot shards, and resharding.'
      }
    ]
  },

  'Cloud & DevOps': {
    Beginner: [
      {
        topic: 'Containers',
        question: 'What is the difference between a Docker image, a Docker container, and a virtual machine?',
        expectedConcepts: ['kernel', 'image', 'container', 'vm', 'hypervisor', 'lightweight'],
        approachKeywords: ['layer', 'isolation', 'os', 'startup'],
        idealExplanation:
          'A Docker image is an immutable layered template; a container is a running instance of that image sharing the host OS kernel via namespaces/cgroups, making it lightweight and fast to start compared to a VM, which virtualizes hardware and runs a full guest OS via a hypervisor.'
      },
      {
        topic: 'CI/CD',
        question: 'Explain the purpose of Continuous Integration (CI) and Continuous Delivery/Deployment (CD).',
        expectedConcepts: ['automated', 'test', 'build', 'merge', 'deploy', 'pipeline'],
        approachKeywords: ['lint', 'feedback', 'release', 'regression'],
        idealExplanation:
          'CI automatically builds and tests code on every commit/PR to catch regressions early. CD automates packaging and releasing verified builds to staging or production reliably and repeatably.'
      }
    ],
    Intermediate: [
      {
        topic: 'Docker & Infrastructure as Code',
        question: 'Why are multi-stage Docker builds useful, and what problems does Infrastructure as Code (Terraform) solve?',
        expectedConcepts: ['size', 'build', 'runtime', 'declarative', 'state', 'reproducible'],
        approachKeywords: ['security', 'attack surface', 'drift', 'version control'],
        idealExplanation:
          'Multi-stage Docker builds separate build tools/compilers from the slim runtime image, shrinking image size and attack surface. IaC tools like Terraform declare infrastructure in version-controlled code, preventing manual configuration drift and enabling repeatable environments.'
      }
    ],
    Advanced: [
      {
        topic: 'Kubernetes & Observability',
        question: 'Compare Kubernetes Deployment rolling updates vs Blue-Green deployments, and distinguish SLIs, SLOs, and SLAs.',
        expectedConcepts: ['rolling', 'blue-green', 'rollback', 'sli', 'slo', 'sla'],
        approachKeywords: ['traffic', 'error budget', 'zero downtime', 'contract'],
        idealExplanation:
          'Rolling updates incrementally replace pods in place (resource-efficient, mixed versions briefly), while Blue-Green runs two full environments and switches traffic cleanly for instant rollback. SLIs are measured metrics (e.g., p99 latency), SLOs are internal reliability targets, and SLAs are external contractual promises.'
      }
    ]
  },

  'Python Development': {
    Beginner: [
      {
        topic: 'Data Structures & Mutability',
        question: 'Compare Python lists and tuples, and explain why mutable default function arguments (e.g., def f(x=[])) are risky.',
        expectedConcepts: ['mutable', 'immutable', 'shared', 'default', 'definition', 'none'],
        approachKeywords: ['append', 'persist', 'if x is none', 'hashable'],
        idealExplanation:
          'Lists are mutable and dynamic; tuples are immutable (and hashable if elements are hashable). Default arguments in Python are evaluated once at function definition time, so a mutable default list is shared across calls unless initialized as None inside the function body.'
      }
    ],
    Intermediate: [
      {
        topic: 'Concurrency & Generators',
        question: 'What is the Python GIL, and when should you use asyncio, threading, or multiprocessing?',
        expectedConcepts: ['gil', 'cpu-bound', 'io-bound', 'multiprocessing', 'asyncio', 'thread'],
        approachKeywords: ['bytecode', 'event loop', 'parallel', 'core'],
        idealExplanation:
          'The Global Interpreter Lock (GIL) allows only one thread to execute Python bytecode at a time in standard CPython. Use asyncio or threading for I/O-bound tasks (network/disk waits) and multiprocessing (or C extensions) for CPU-bound parallelism across cores.'
      }
    ],
    Advanced: [
      {
        topic: 'Memory & Architecture',
        question: 'How do Python generators and context managers help build memory-efficient and resource-safe services?',
        expectedConcepts: ['lazy', 'yield', 'iterator', 'with', '__enter__', '__exit__', 'cleanup'],
        approachKeywords: ['stream', 'memory', 'exception', 'file'],
        idealExplanation:
          'Generators (yield) compute values lazily one at a time instead of loading entire datasets into RAM. Context managers (with statement / __enter__ and __exit__) guarantee deterministic resource cleanup (files, locks, DB sessions) even when exceptions occur.'
      }
    ]
  },

  'Java Development': {
    Beginner: [
      {
        topic: 'OOP & Collections',
        question: 'Explain the difference between == and .equals() in Java, and why hashCode() must be overridden alongside equals().',
        expectedConcepts: ['reference', 'value', 'contract', 'hashmap', 'hashcode', 'equals'],
        approachKeywords: ['bucket', 'equal objects', 'string', 'consistent'],
        idealExplanation:
          '== compares primitive values or object references, while .equals() checks logical equality. By contract, equal objects must return the same hashCode(); otherwise hash-based collections like HashMap and HashSet fail to locate stored keys.'
      }
    ],
    Intermediate: [
      {
        topic: 'Spring Boot & JPA',
        question: 'How does Spring Dependency Injection work, and what are the pros/cons of constructor injection vs field injection?',
        expectedConcepts: ['ioc', 'bean', 'constructor', 'immutability', 'testing', 'final'],
        approachKeywords: ['mock', 'autowired', 'circular', 'null'],
        idealExplanation:
          'Spring IoC container manages bean lifecycles and injects dependencies. Constructor injection is preferred because dependencies can be final, objects are always initialized in a valid state, and unit tests can pass mocks without reflection or Spring context.'
      }
    ],
    Advanced: [
      {
        topic: 'JVM & Concurrency',
        question: 'Compare synchronized, ReentrantLock, and volatile in Java concurrency.',
        expectedConcepts: ['visibility', 'atomicity', 'monitor', 'volatile', 'lock', 'happens-before'],
        approachKeywords: ['timeout', 'fairness', 'race condition', 'cpu cache'],
        idealExplanation:
          'volatile guarantees cross-thread visibility and prevents reordering (happens-before) but not compound atomicity (like i++). synchronized provides mutual exclusion and visibility via intrinsic monitors. ReentrantLock adds tryLock, timeouts, interruptible waiting, and fairness options.'
      }
    ]
  },

  'AI / Machine Learning': {
    Beginner: [
      {
        topic: 'Model Evaluation',
        question: 'Why is accuracy a misleading metric for imbalanced classification datasets, and what metrics would you use instead?',
        expectedConcepts: ['imbalanced', 'precision', 'recall', 'f1', 'roc', 'pr-auc'],
        approachKeywords: ['false negative', 'false positive', 'confusion matrix', 'majority'],
        idealExplanation:
          'On a 99% negative dataset, predicting all negatives achieves 99% accuracy while missing every positive case. Precision, Recall, F1-score, and Precision-Recall AUC (or ROC-AUC) properly measure performance on the minority class.'
      }
    ],
    Intermediate: [
      {
        topic: 'Generalization & RAG',
        question: 'Explain overfitting vs underfitting, and name three practical ways to reduce overfitting.',
        expectedConcepts: ['bias', 'variance', 'regularization', 'dropout', 'cross-validation', 'data'],
        approachKeywords: ['early stopping', 'l1', 'l2', 'generalize'],
        idealExplanation:
          'Underfitting (high bias) fails to capture patterns even on training data; overfitting (high variance) memorizes training noise and fails on unseen test data. Mitigate overfitting with regularization (L1/L2, dropout), more diverse training data/augmentation, simpler models, and early stopping.'
      }
    ],
    Advanced: [
      {
        topic: 'LLM & ML Systems',
        question: 'How do you evaluate a Retrieval-Augmented Generation (RAG) system and reduce hallucinations in production?',
        expectedConcepts: ['retrieval', 'faithfulness', 'grounding', 'chunking', 'citations', 'eval'],
        approachKeywords: ['precision', 'recall', 'rerank', 'abstention', 'guardrail'],
        idealExplanation:
          'Evaluate retrieval (recall@k, MRR) separately from generation (faithfulness/groundedness to retrieved context, answer relevance). Reduce hallucinations via hybrid search + reranking, better chunking, strict grounding instructions with citations, and abstention when context is missing.'
      }
    ]
  },

  'Cybersecurity': {
    Beginner: [
      {
        topic: 'Web Security',
        question: 'Explain the difference between authentication and authorization, and describe Broken Access Control (IDOR).',
        expectedConcepts: ['identity', 'permission', 'idor', 'authorization', 'server-side', 'ownership'],
        approachKeywords: ['verify', 'role', 'object', 'user id'],
        idealExplanation:
          'Authentication verifies who a user is; authorization verifies what resources/actions they are permitted to access. IDOR (Insecure Direct Object Reference) occurs when an API trusts a user-supplied ID (e.g., /orders/102) without checking server-side ownership/permissions.'
      }
    ],
    Intermediate: [
      {
        topic: 'Transport & Token Security',
        question: 'Compare storing session tokens in HttpOnly cookies vs localStorage, including CSRF and XSS trade-offs.',
        expectedConcepts: ['httponly', 'xss', 'csrf', 'samesite', 'localstorage', 'cookie'],
        approachKeywords: ['javascript', 'token', 'steal', 'header'],
        idealExplanation:
          'localStorage is accessible to any JavaScript on the page, making tokens vulnerable to XSS theft. HttpOnly cookies cannot be read by JS (protecting against token theft via XSS), but cookies are sent automatically on cross-site requests unless mitigated with SameSite=Lax/Strict and CSRF tokens.'
      }
    ],
    Advanced: [
      {
        topic: 'AppSec & Architecture',
        question: 'How would you design a secrets-management and defense-in-depth strategy for a cloud-native microservice platform?',
        expectedConcepts: ['least privilege', 'kms', 'rotation', 'vault', 'zero trust', 'audit'],
        approachKeywords: ['iam', 'short-lived', 'network policy', 'encrypt'],
        idealExplanation:
          'Avoid static secrets in code or env files in repos; use a secret manager/KMS with short-lived dynamic credentials and automatic rotation. Apply defense-in-depth: least-privilege IAM, mTLS/network policies between services, SAST/dependency scanning in CI, and centralized audit logging.'
      }
    ]
  },

  'Software Testing and QA': {
    Beginner: [
      {
        topic: 'Testing Strategy',
        question: 'Explain the Testing Pyramid and why end-to-end UI tests should not be the largest layer.',
        expectedConcepts: ['unit', 'integration', 'e2e', 'fast', 'flaky', 'cost'],
        approachKeywords: ['feedback', 'isolated', 'maintenance', 'pyramid'],
        idealExplanation:
          'The Testing Pyramid emphasizes many fast, isolated unit tests at the base, moderate integration tests in the middle, and fewer slow, brittle E2E tests at the top for critical user journeys. Over-relying on E2E tests slows CI and increases flaky failures.'
      }
    ],
    Intermediate: [
      {
        topic: 'Test Reliability',
        question: 'What causes flaky UI/integration tests, and how do you eliminate flakiness systematically?',
        expectedConcepts: ['sleep', 'race condition', 'deterministic', 'isolation', 'wait', 'test data'],
        approachKeywords: ['auto-wait', 'state', 'mock', 'seed', 'parallel'],
        idealExplanation:
          'Flakiness usually stems from hardcoded sleep() delays, async race conditions, shared mutable test data, or external network dependencies. Fix it by using event/assertion-based auto-waiting, isolating per-test database state, seeding deterministic fixtures, and mocking unstable third-party APIs.'
      }
    ],
    Advanced: [
      {
        topic: 'Quality Engineering',
        question: 'How would you design a CI quality gate and contract-testing strategy for a team shipping microservices daily?',
        expectedConcepts: ['contract', 'consumer', 'provider', 'ci', 'smoke', 'canary'],
        approachKeywords: ['breaking change', 'parallel', 'rollback', 'slo'],
        idealExplanation:
          'Run fast lint + unit + API contract tests (e.g., Pact/OpenAPI schema checks) on every PR to catch breaking API changes before integration. Run targeted E2E smoke tests in staging, and pair automated canary metrics/alerts in production for rapid rollback.'
      }
    ]
  }
};

const DOMAIN_ALIAS_MAP = {
  'Frontend Development': 'Frontend Development',
  'UI/UX Design': 'Frontend Development',
  'Backend Development': 'Backend Development',
  'Full Stack Development': 'Backend Development',
  'MERN Stack': 'Frontend Development',
  'JavaScript / Node.js': 'Backend Development',
  'Python Development': 'Python Development',
  'Java Development': 'Java Development',
  'Android Development': 'Java Development',
  'iOS Development': 'Frontend Development',
  'Data Structures and Algorithms': 'Data Structures and Algorithms',
  'Artificial Intelligence': 'AI / Machine Learning',
  'Machine Learning': 'AI / Machine Learning',
  'Data Science': 'AI / Machine Learning',
  'AI / Machine Learning': 'AI / Machine Learning',
  'Database Engineering': 'Database Engineering',
  'Cloud Computing': 'Cloud & DevOps',
  'DevOps': 'Cloud & DevOps',
  'Cloud & DevOps': 'Cloud & DevOps',
  'Cybersecurity': 'Cybersecurity',
  'Software Testing and QA': 'Software Testing and QA'
};

export function selectInterviewQuestions(domain, difficulty = 'Intermediate', count = 3) {
  const mappedDomain = DOMAIN_ALIAS_MAP[domain] || 'Backend Development';
  const bankForDomain = QUESTION_BANK[mappedDomain] || QUESTION_BANK['Backend Development'];
  const normalizedDiff = ['Beginner', 'Intermediate', 'Advanced'].find(
    (d) => d.toLowerCase() === String(difficulty).trim().toLowerCase()
  ) || 'Intermediate';

  const primaryPool = bankForDomain[normalizedDiff] || [];
  // Supplement from adjacent difficulties or Full Stack pool if user requests more questions than exist in exact bucket
  const fallbackOrder = [
    ...primaryPool,
    ...(bankForDomain.Intermediate || []),
    ...(bankForDomain.Beginner || []),
    ...(bankForDomain.Advanced || []),
    ...(QUESTION_BANK['Data Structures and Algorithms'][normalizedDiff] || []),
    ...(QUESTION_BANK['Backend Development'][normalizedDiff] || [])
  ];

  const seen = new Set();
  const selected = [];
  for (const item of fallbackOrder) {
    if (!seen.has(item.question)) {
      seen.add(item.question);
      selected.push(item);
      if (selected.length >= count) break;
    }
  }
  return selected;
}
