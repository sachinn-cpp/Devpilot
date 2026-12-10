export const LEARNING_DOMAINS = [
  {
    id: 'frontend',
    name: 'Frontend Development',
    baseHours: [55, 75, 65],
    phase1: {
      topics: ['Semantic HTML5 & Accessibility (a11y)', 'Modern CSS3, Flexbox & CSS Grid', 'JavaScript ES6+, DOM & Async/Fetch', 'Git & GitHub workflows'],
      exercises: ['Build 3 responsive landing page layouts without frameworks', 'Implement a keyboard-accessible modal and tab component', 'Fetch and paginate public REST API data with error handling'],
      projects: ['Responsive Developer Portfolio Website', 'Interactive Weather or Movie Search App (Vanilla JS)'],
      milestones: ['Pass Lighthouse Accessibility & Responsive checks (>90)', 'Deploy static site with clean Git commit history']
    },
    phase2: {
      topics: ['React (Hooks, Context, Routing)', 'TypeScript fundamentals for React', 'State management & data fetching', 'Tailwind CSS or component styling systems'],
      exercises: ['Build reusable form validation and custom hooks', 'Convert a JavaScript React app to strict TypeScript', 'Implement client-side filtering, sorting, and URL sync'],
      projects: ['Task & Kanban Productivity App (React + TypeScript)', 'E-Commerce Storefront with Cart & Checkout State'],
      milestones: ['Ship 2 deployed SPA projects with clean component architecture', 'Write unit tests for critical UI state logic']
    },
    phase3: {
      topics: ['Next.js / SSR & Performance Optimization', 'Testing (Vitest/Jest + Playwright)', 'Core Web Vitals, bundling & caching', 'Frontend system design & portfolio polish'],
      exercises: ['Profile and eliminate unnecessary React re-renders', 'Write end-to-end tests for authentication and checkout flows', 'Practice 10 frontend machine-coding prompts'],
      projects: ['Full-Featured Dashboard with SSR, Auth & E2E Tests'],
      milestones: ['Complete mock frontend interviews', 'Publish polished case studies in GitHub READMEs']
    }
  },
  {
    id: 'backend',
    name: 'Backend Development',
    baseHours: [60, 80, 70],
    phase1: {
      topics: ['HTTP/HTTPS, REST principles & JSON', 'Node.js / Express or Python / FastAPI core', 'Relational Databases & SQL (PostgreSQL)', 'Git, environment variables & Linux basics'],
      exercises: ['Design normalized SQL tables with foreign keys and indexes', 'Build CRUD endpoints with proper HTTP status codes', 'Implement input validation and centralized error middleware'],
      projects: ['Personal Expense Tracker REST API', 'URL Shortener Service with SQL Persistence'],
      milestones: ['API passes Postman/automated integration tests', 'Zero hardcoded secrets in repository']
    },
    phase2: {
      topics: ['Authentication & Authorization (JWT, OAuth2, RBAC)', 'Caching with Redis & background queues', 'ORMs vs raw SQL & database migrations', 'Automated API & integration testing'],
      exercises: ['Implement refresh-token rotation and password hashing (bcrypt/argon2)', 'Add Redis caching to a slow aggregation endpoint', 'Write idempotent database migration scripts'],
      projects: ['Multi-Role Issue Tracker API with Auth & Rate Limiting', 'Event Notification & Job Queue Micro-Service'],
      milestones: ['Achieve >80% test coverage on business logic', 'Containerize API and database using Docker Compose']
    },
    phase3: {
      topics: ['System Design (load balancing, sharding, message brokers)', 'Observability (structured logging, metrics, tracing)', 'Security hardening (OWASP Top 10)', 'CI/CD deployment & backend interviews'],
      exercises: ['Benchmark API throughput and fix N+1 SQL queries', 'Design rate limiter and distributed lock architectures on paper', 'Set up GitHub Actions CI pipeline for lint + test'],
      projects: ['Scalable Booking/Inventory API with Caching, CI/CD & Load Test Report'],
      milestones: ['Complete 5 backend system design walkthroughs', 'Prepare STAR stories for production trade-offs']
    }
  },
  {
    id: 'fullstack',
    name: 'Full Stack Development',
    baseHours: [70, 90, 75],
    phase1: {
      topics: ['HTML5, CSS3 & Modern JavaScript', 'Git & Terminal productivity', 'Backend runtime basics (Node.js/Express)', 'SQL & Relational data modeling'],
      exercises: ['Build a responsive multi-page UI connected to a local JSON server', 'Write SQL queries with JOINs and aggregations', 'Connect a form UI to a backend POST endpoint'],
      projects: ['Full-Stack Notes / Bookmark Manager'],
      milestones: ['End-to-end data flow from browser UI to SQLite/PostgreSQL']
    },
    phase2: {
      topics: ['React + TypeScript frontend architecture', 'REST API design, JWT Auth & Validation', 'PostgreSQL + Migrations + File uploads', 'Docker for local full-stack environments'],
      exercises: ['Implement protected routes across frontend and backend', 'Build paginated search backed by SQL queries', 'Handle loading, optimistic UI, and error states cleanly'],
      projects: ['Developer Job Board & Application Tracker', 'Collaborative Team Project Tracker'],
      milestones: ['Deploy full-stack app to cloud/PaaS with managed database', 'Document architecture diagram in README']
    },
    phase3: {
      topics: ['Next.js / Full-stack SSR & Caching', 'Automated testing (API + E2E)', 'CI/CD pipelines & Web security', 'Full-stack system design & interview prep'],
      exercises: ['Add Playwright E2E test suite covering signup to CRUD', 'Configure automated CI checks on pull requests', 'Optimize database queries and API payload sizes'],
      projects: ['Production-Grade SaaS MVP with Auth, Billing Mock & Analytics'],
      milestones: ['Complete mock full-stack interviews', 'Align resume bullets with measurable project metrics']
    }
  },
  {
    id: 'mern',
    name: 'MERN Stack',
    baseHours: [65, 85, 70],
    phase1: {
      topics: ['Modern JavaScript (ES6+, async/await, closures)', 'MongoDB document modeling & CRUD', 'Express.js routing & middleware', 'React components, props & state'],
      exercises: ['Model embedded vs referenced documents in MongoDB', 'Build Express CRUD API with Mongoose schema validation', 'Create dynamic React lists and controlled forms'],
      projects: ['MERN Contact & Leads Manager'],
      milestones: ['Connect React client to Express + MongoDB Atlas locally']
    },
    phase2: {
      topics: ['React Router, Context/Redux Toolkit & Custom Hooks', 'JWT Authentication & Role-Based Access in Express', 'MongoDB Aggregation Pipeline & Indexing', 'Error boundaries, CORS & security middleware'],
      exercises: ['Write MongoDB aggregation queries for analytics dashboards', 'Implement secure login/signup with HTTP-only cookies or JWT', 'Add server-side pagination and search'],
      projects: ['MERN E-Commerce Platform with Admin Dashboard', 'Real-Time Chat / Collaboration App (Socket.io + MERN)'],
      milestones: ['Deploy frontend and backend cleanly with environment configs', 'Write Jest/Supertest tests for Express routes']
    },
    phase3: {
      topics: ['Performance tuning (React memoization, MongoDB explain plans)', 'Dockerizing MERN apps & CI/CD', 'TypeScript adoption in MERN', 'System design & MERN interview scenarios'],
      exercises: ['Analyze slow MongoDB queries with explain() and add compound indexes', 'Migrate core API modules to TypeScript', 'Set up GitHub Actions automated test pipeline'],
      projects: ['Production MERN Learning Management or SaaS App'],
      milestones: ['Pass full-stack mock interview', 'Publish live demo URL and architecture docs']
    }
  },
  {
    id: 'java',
    name: 'Java Development',
    baseHours: [65, 85, 75],
    phase1: {
      topics: ['Core Java (OOP, Generics, Collections, Streams)', 'Exception handling & File I/O', 'Maven/Gradle & Git basics', 'SQL & JDBC fundamentals'],
      exercises: ['Solve 30 Collections & Streams manipulation exercises', 'Build a console banking/inventory CLI with OOP design patterns', 'Write JUnit 5 unit tests for domain models'],
      projects: ['Java CLI Library / Inventory Management System'],
      milestones: ['Master OOP principles (SOLID) and JUnit testing']
    },
    phase2: {
      topics: ['Spring Boot & Spring Web (REST APIs)', 'Spring Data JPA / Hibernate & PostgreSQL', 'Bean Validation & Global Exception Handling', 'Spring Security & JWT'],
      exercises: ['Build DTOs, mappers, and service layers in Spring Boot', 'Implement Flyway/Liquibase database migrations', 'Write MockMvc integration tests'],
      projects: ['Spring Boot Banking / Order Management API', 'Employee & Payroll Portal with Spring Security'],
      milestones: ['Containerize Spring Boot app with Docker & PostgreSQL', 'Document API using OpenAPI/Swagger']
    },
    phase3: {
      topics: ['JVM internals, Concurrency & Multithreading', 'Microservices patterns (Spring Cloud, Kafka/RabbitMQ)', 'Caching (Redis) & Observability (Actuator/Prometheus)', 'Java & Spring interview preparation'],
      exercises: ['Implement producer-consumer tasks with ExecutorService', 'Build event-driven order notifications with Kafka or RabbitMQ', 'Profile memory and GC behavior on a sample load test'],
      projects: ['Event-Driven Microservices Order System (Spring Boot + Docker)'],
      milestones: ['Complete JVM + Spring Boot mock interviews', 'Quantify API latency and test coverage on resume']
    }
  },
  {
    id: 'python',
    name: 'Python Development',
    baseHours: [55, 75, 65],
    phase1: {
      topics: ['Python syntax, data structures & comprehensions', 'OOP, decorators, generators & virtual environments', 'Testing with pytest & type hints', 'SQL & API consumption'],
      exercises: ['Write CLI automation utilities using argparse/typer', 'Achieve 90% pytest coverage on a utility package', 'Add mypy/ruff linting to a Python repository'],
      projects: ['Automated File & Log Analyzer CLI Tool'],
      milestones: ['Comfortable writing clean PEP-8 Python with pytest']
    },
    phase2: {
      topics: ['FastAPI or Django web backend development', 'SQLAlchemy / Django ORM & Alembic migrations', 'AsyncIO & concurrent HTTP/IO programming', 'Authentication, validation (Pydantic) & Docker'],
      exercises: ['Build async FastAPI endpoints with Pydantic schemas', 'Implement JWT auth and role permissions', 'Write pytest fixtures with test database isolation'],
      projects: ['FastAPI SaaS Backend with PostgreSQL & Celery/RQ', 'Django Content & Analytics Platform'],
      milestones: ['Deploy containerized Python service with OpenAPI docs']
    },
    phase3: {
      topics: ['Performance profiling, caching & background workers', 'Packaging, CI/CD & cloud deployment', 'Design patterns in Python & system design', 'Python technical interview practice'],
      exercises: ['Profile CPU/memory bottlenecks using cProfile', 'Set up GitHub Actions for ruff, mypy, and pytest', 'Practice Python-specific internals questions (GIL, memory model)'],
      projects: ['Distributed Task Pipeline & Monitoring API'],
      milestones: ['Complete Python backend mock interviews']
    }
  },
  {
    id: 'android',
    name: 'Android Development',
    baseHours: [65, 85, 70],
    phase1: {
      topics: ['Kotlin fundamentals & Coroutines basics', 'Android Studio, Gradle & App lifecycle', 'Jetpack Compose UI layouts & Material 3', 'Git & Android debugging tools'],
      exercises: ['Build multi-screen Compose navigation flows', 'Handle configuration changes with ViewModel & StateFlow', 'Persist user preferences with DataStore'],
      projects: ['Habit Tracker App (Kotlin + Jetpack Compose)'],
      milestones: ['Understand Activity/Fragment/ViewModel lifecycles thoroughly']
    },
    phase2: {
      topics: ['MVVM / Clean Architecture', 'Retrofit / Ktor networking & Room local database', 'Dependency Injection with Hilt', 'Coroutines & Flow for reactive state'],
      exercises: ['Implement offline-first caching (Room + Retrofit)', 'Write unit tests for ViewModels and repositories', 'Add Compose UI tests'],
      projects: ['Offline-First News / Recipe Explorer App', 'Personal Finance Manager with Room & Charts'],
      milestones: ['Ship 2 architecture-clean Android apps on GitHub with screenshots/GIFs']
    },
    phase3: {
      topics: ['WorkManager, Push Notifications & Background tasks', 'App performance (LeakCanary, Baseline Profiles)', 'Play Store release signing & CI/CD', 'Android system design & interviews'],
      exercises: ['Profile app startup and Compose recompositions', 'Configure GitHub Actions to build signed release APKs/AABs', 'Practice Android lifecycle and concurrency interview questions'],
      projects: ['Production-Ready Location/Fitness Companion App'],
      milestones: ['Prepare demo videos and Play Store-ready portfolio']
    }
  },
  {
    id: 'ios',
    name: 'iOS Development',
    baseHours: [65, 85, 70],
    phase1: {
      topics: ['Swift fundamentals (Optionals, Protocols, Value vs Reference types)', 'Xcode, Swift Package Manager & Git', 'SwiftUI views, state & navigation', 'iOS app lifecycle'],
      exercises: ['Build reusable SwiftUI components with @State/@Binding', 'Model JSON APIs using Codable', 'Manage local settings with UserDefaults'],
      projects: ['SwiftUI Pomodoro & Focus Timer App'],
      milestones: ['Strong command of Swift type system and SwiftUI basics']
    },
    phase2: {
      topics: ['MVVM architecture & Swift Concurrency (async/await, Actors)', 'URLSession networking & SwiftData / CoreData', 'Combine / Observation framework', 'XCTest / Swift Testing unit tests'],
      exercises: ['Build an offline-capable list backed by SwiftData', 'Refactor callback networking to async/await with proper error handling', 'Write unit tests with mocked network protocols'],
      projects: ['Weather & Travel Planner App (SwiftUI + async/await)', 'Expense & Receipt Tracker with SwiftData'],
      milestones: ['Eliminate retain cycles (verify with Instruments)', 'Publish clean GitHub repos with simulator recordings']
    },
    phase3: {
      topics: ['Memory management (ARC), Instruments & Performance', 'Push notifications, Widgets & Accessibility (VoiceOver)', 'TestFlight, App Store review guidelines & CI/CD', 'iOS architecture & technical interviews'],
      exercises: ['Audit app for retain cycles using Xcode Memory Graph', 'Add VoiceOver labels and Dynamic Type support', 'Practice ARC, concurrency, and SwiftUI interview scenarios'],
      projects: ['Accessible Multi-Module iOS Productivity App'],
      milestones: ['Complete iOS mock interviews and portfolio walkthrough']
    }
  },
  {
    id: 'dsa',
    name: 'Data Structures and Algorithms',
    baseHours: [60, 90, 80],
    phase1: {
      topics: ['Time & Space Complexity (Big-O)', 'Arrays, Strings, Hashing & Two Pointers', 'Sliding Window, Stacks & Queues', 'Recursion & Sorting/Searching'],
      exercises: ['Solve 40 easy/medium problems across Arrays, Hashing, Two Pointers', 'Implement Stack, Queue, and Linked List from scratch', 'Analyze complexity of every solution before coding'],
      projects: ['Annotated DSA Pattern Playbook Repository with Unit Tests'],
      milestones: ['Solve unseen easy problems in <15 minutes consistently']
    },
    phase2: {
      topics: ['Linked Lists, Binary Trees & BSTs', 'Heaps / Priority Queues & Tries', 'Graphs (BFS, DFS, Topological Sort, Union-Find)', 'Backtracking & Greedy algorithms'],
      exercises: ['Solve 60 medium problems covering Trees, Graphs, and Heaps', 'Implement Dijkstra, Union-Find, and Trie from scratch', 'Practice explaining approach aloud while coding'],
      projects: ['Interactive Pathfinding or Algorithm Visualizer / CLI Benchmark Suite'],
      milestones: ['Solve standard medium graph/tree problems within 30 minutes']
    },
    phase3: {
      topics: ['Dynamic Programming (1D, 2D, Knapsack, Subsequences)', 'Bit manipulation & Segment/Fenwick basics', 'Timed coding rounds & edge-case testing', 'Company-style mock coding interviews'],
      exercises: ['Solve 35 DP problems using memoization and tabulation', 'Complete 8 timed 45-minute mock sessions (2 mediums each)', 'Review mistake log weekly and re-solve missed problems'],
      projects: ['Curated 150-Problem Spaced-Repetition Repo with Complexity Notes'],
      milestones: ['Consistent problem breakdown, clean dry-runs, and edge-case handling']
    }
  },
  {
    id: 'ai',
    name: 'Artificial Intelligence',
    baseHours: [60, 85, 75],
    phase1: {
      topics: ['Python for AI & Linear Algebra/Probability essentials', 'Search, heuristics & classical AI problem formulation', 'APIs & structured prompting with LLMs', 'Evaluation metrics & responsible AI fundamentals'],
      exercises: ['Implement A* search and minimax on grid/board puzzles', 'Build structured JSON extraction pipelines using LLM APIs', 'Evaluate prompt variations against a labeled test set'],
      projects: ['Intelligent CLI Document Summarizer & Quiz Generator'],
      milestones: ['Understand classical AI foundations and deterministic LLM integration']
    },
    phase2: {
      topics: ['Embeddings, Vector Databases & RAG (Retrieval-Augmented Generation)', 'AI Agents, tool calling & guardrails', 'Fine-tuning concepts & Hugging Face ecosystem', 'Latency, token cost & fallback engineering'],
      exercises: ['Build a chunking + embedding + cosine-similarity search pipeline', 'Implement tool-calling workflows with strict schema validation', 'Measure retrieval precision@k on sample documents'],
      projects: ['Local Documentation Q&A Assistant (RAG + Citations)', 'Multi-Step Code Review / Career Assistant Agent'],
      milestones: ['Ship RAG app with evaluation harness and hallucination checks']
    },
    phase3: {
      topics: ['LLM evaluation frameworks, observability & red-teaming', 'Deployment (FastAPI, caching, streaming, rate limiting)', 'Multimodal & open-weight model serving', 'AI Engineering interviews & architecture'],
      exercises: ['Build automated regression evals for prompts and RAG outputs', 'Add semantic caching and graceful fallback providers', 'Design scalable AI service architectures'],
      projects: ['Production-Ready RAG Platform with Automated Eval Dashboard'],
      milestones: ['Present quantified latency, accuracy, and cost metrics']
    }
  },
  {
    id: 'ml',
    name: 'Machine Learning',
    baseHours: [65, 90, 80],
    phase1: {
      topics: ['Linear Algebra, Calculus & Probability/Statistics', 'Python, NumPy, Pandas & Matplotlib', 'Supervised Learning (Linear/Logistic Regression, Trees)', 'Train/Val/Test splits & cross-validation'],
      exercises: ['Implement linear regression with gradient descent in NumPy', 'Perform exploratory data analysis and feature scaling on tabular datasets', 'Compare baseline models with scikit-learn pipelines'],
      projects: ['Housing Price / Churn Prediction Pipeline with Scikit-Learn'],
      milestones: ['Avoid data leakage and interpret precision/recall/ROC-AUC accurately']
    },
    phase2: {
      topics: ['Ensemble Methods (Random Forest, XGBoost, LightGBM)', 'Unsupervised Learning (K-Means, PCA, Anomaly Detection)', 'Neural Networks & PyTorch fundamentals', 'Hyperparameter tuning & experiment tracking'],
      exercises: ['Build end-to-end feature engineering + XGBoost pipelines', 'Train an MLP and CNN in PyTorch on benchmark datasets', 'Track experiments and metrics systematically'],
      projects: ['Credit Risk / Fraud Detection Model with Explainability (SHAP)', 'Image or Audio Classifier in PyTorch'],
      milestones: ['Reproducible training scripts with clear model cards']
    },
    phase3: {
      topics: ['MLOps (FastAPI model serving, Docker, drift monitoring)', 'Deep Learning specializations (NLP / Vision)', 'Model optimization (quantization, ONNX)', 'ML theory & case-study interviews'],
      exercises: ['Serve a trained model behind a FastAPI endpoint in Docker', 'Simulate data drift and write monitoring alerts', 'Practice ML math derivations and system design questions'],
      projects: ['End-to-End Deployed ML Recommendation or Forecasting Service'],
      milestones: ['Complete ML coding and ML system design mock interviews']
    }
  },
  {
    id: 'data-science',
    name: 'Data Science',
    baseHours: [55, 80, 70],
    phase1: {
      topics: ['Python / SQL for data manipulation', 'Statistics, probability distributions & hypothesis testing', 'Pandas data cleaning & exploratory data analysis', 'Data visualization (Matplotlib, Seaborn, Plotly)'],
      exercises: ['Write complex SQL window functions and CTE queries', 'Clean messy real-world CSV datasets with missing values/outliers', 'Run A/B test significance calculations'],
      projects: ['Public Dataset Exploratory Analysis & Executive Insights Notebook'],
      milestones: ['Translate raw data tables into clear visual stories']
    },
    phase2: {
      topics: ['Applied Machine Learning (Regression, Classification, Clustering)', 'Feature engineering & time-series forecasting', 'BI Dashboards (Tableau/Power BI or Streamlit)', 'Experimental design & causal thinking'],
      exercises: ['Build an interactive Streamlit analytics dashboard', 'Forecast weekly sales/traffic using time-series validation', 'Design an A/B test plan with power analysis'],
      projects: ['Customer Segmentation & Retention Dashboard', 'Demand Forecasting & Pricing Analytics Study'],
      milestones: ['Publish 2 business-focused data science case studies']
    },
    phase3: {
      topics: ['Big Data tools basics (Spark / DuckDB / dbt)', 'Storytelling for stakeholders & product metrics', 'Model deployment & reproducible pipelines', 'Data Science SQL + product case interviews'],
      exercises: ['Solve 30 SQL analytics interview questions', 'Practice product sense & metric diagnosis case studies', 'Automate ETL pipeline with DuckDB/dbt or Python'],
      projects: ['End-to-End Product Analytics & Churn Prediction Case Study'],
      milestones: ['Complete mock SQL, statistics, and product-case interviews']
    }
  },
  {
    id: 'cybersecurity',
    name: 'Cybersecurity',
    baseHours: [60, 85, 75],
    phase1: {
      topics: ['Networking fundamentals (TCP/IP, DNS, HTTP, TLS, Firewalls)', 'Linux administration & Bash/Python scripting', 'Security fundamentals (CIA triad, IAM, Cryptography basics)', 'Virtualization & safe home-lab setup'],
      exercises: ['Inspect packets using Wireshark in a local lab', 'Harden SSH and firewall rules on a Linux VM', 'Write a Python script to audit file permissions and open local ports'],
      projects: ['Hardened Linux Lab & Automated Security Baseline Checker'],
      milestones: ['Solid grasp of networking protocols and Linux internals']
    },
    phase2: {
      topics: ['OWASP Top 10 Web Vulnerabilities', 'Secure coding, threat modeling & Auth security', 'SIEM / Log analysis & Vulnerability scanning', 'Defensive monitoring & incident response basics'],
      exercises: ['Complete legal OWASP Juice Shop / TryHackMe defensive & web labs', 'Identify and patch SQLi, XSS, CSRF, and broken auth in sample apps', 'Analyze simulated web/auth logs for brute-force patterns'],
      projects: ['Vulnerable Web App Remediation Report & Patch PRs', 'Log Anomaly & Alerting Script for Auth Logs'],
      milestones: ['Document clear vulnerability write-ups and remediation steps']
    },
    phase3: {
      topics: ['Cloud Security (AWS/GCP IAM, Secrets, Container security)', 'DevSecOps (SAST/DAST in CI/CD, SBOMs)', 'Certification prep (Security+ / eJPT / BTL1 paths)', 'Security analyst & AppSec interviews'],
      exercises: ['Integrate dependency & SAST scanning in GitHub Actions', 'Audit Dockerfiles and IAM policies for least privilege', 'Practice incident triage scenarios'],
      projects: ['Automated DevSecOps CI Pipeline & Cloud Security Audit Checklist'],
      milestones: ['Complete AppSec/SOC mock interview scenarios']
    }
  },
  {
    id: 'cloud',
    name: 'Cloud Computing',
    baseHours: [55, 80, 70],
    phase1: {
      topics: ['Cloud concepts (IaaS/PaaS/SaaS, Regions, Availability Zones)', 'Linux, Networking (VPC, Subnets, DNS, Load Balancers)', 'IAM (Users, Roles, Policies, Least Privilege)', 'Core compute & storage (EC2/VMs, S3/Object Storage)'],
      exercises: ['Design a public/private VPC architecture diagram', 'Configure least-privilege IAM roles and bucket policies', 'Host a static website with CDN and HTTPS'],
      projects: ['Multi-Tier VPC & Static Site Hosting Architecture'],
      milestones: ['Understand cloud networking, IAM, and cost billing alerts']
    },
    phase2: {
      topics: ['Managed Databases, Serverless Functions & API Gateways', 'Containers in the cloud (ECS/Cloud Run/AKS)', 'Infrastructure as Code (Terraform basics)', 'Cloud monitoring, logging & cost optimization'],
      exercises: ['Provision compute, storage, and DB resources using Terraform', 'Build a serverless event processor (S3/Queue -> Function)', 'Set up budget alarms and centralized cloud logs'],
      projects: ['Serverless Image/Document Processing Pipeline', 'Terraform-Provisioned 3-Tier Web Infrastructure'],
      milestones: ['Reproducibly deploy and tear down cloud stacks via IaC']
    },
    phase3: {
      topics: ['High availability, disaster recovery & auto-scaling', 'Cloud security & compliance patterns', 'Cloud Architect / Associate certification readiness', 'Cloud architecture interviews'],
      exercises: ['Design multi-region failover and backup strategies', 'Audit cloud architectures for single points of failure and cost waste', 'Practice scenario-based cloud design questions'],
      projects: ['Highly Available Auto-Scaling App with IaC & Observability'],
      milestones: ['Pass practice cloud certification exams & architecture reviews']
    }
  },
  {
    id: 'devops',
    name: 'DevOps',
    baseHours: [60, 85, 75],
    phase1: {
      topics: ['Linux internals, Shell scripting & Process management', 'Git branching strategies & workflows', 'Networking (DNS, HTTP, Reverse Proxies / Nginx)', 'YAML, JSON & Python/Bash automation'],
      exercises: ['Write Bash scripts for automated backups and health checks', 'Configure Nginx as a reverse proxy with TLS', 'Troubleshoot simulated service/port failures on Linux'],
      projects: ['Automated Server Provisioning & Health Check Toolkit'],
      milestones: ['Comfortable managing Linux services, logs, and reverse proxies']
    },
    phase2: {
      topics: ['Docker & multi-stage builds / Docker Compose', 'CI/CD pipelines (GitHub Actions / GitLab CI)', 'Infrastructure as Code (Terraform & Ansible)', 'Cloud fundamentals & Artifact registries'],
      exercises: ['Reduce Docker image size by >60% with multi-stage builds', 'Build CI/CD workflow running lint, test, build, and container push', 'Provision cloud VMs and configure them via Terraform + Ansible'],
      projects: ['Zero-Downtime CI/CD Pipeline for a Multi-Service App', 'Terraform + Ansible Cloud Environment'],
      milestones: ['Fully automated commit-to-deploy pipeline on GitHub']
    },
    phase3: {
      topics: ['Kubernetes (Pods, Deployments, Services, Ingress, Helm)', 'Observability (Prometheus, Grafana, Loki/ELK)', 'SRE principles (SLIs, SLOs, Incident Postmortems)', 'DevOps & SRE technical interviews'],
      exercises: ['Deploy a multi-service app to local Kubernetes (kind/minikube) with Helm', 'Create Grafana dashboards and alert rules for latency/errors', 'Write a mock incident postmortem'],
      projects: ['Kubernetes-Deployed App with GitOps/CI & Prometheus/Grafana Stack'],
      milestones: ['Complete DevOps troubleshooting and architecture interviews']
    }
  },
  {
    id: 'database',
    name: 'Database Engineering',
    baseHours: [55, 75, 70],
    phase1: {
      topics: ['Relational Theory, Normalization (1NF-3NF) & ER Modeling', 'SQL Mastery (JOINs, Subqueries, CTEs, Window Functions)', 'Constraints, Transactions & ACID properties', 'SQLite & PostgreSQL setup'],
      exercises: ['Design schemas for e-commerce, SaaS, and booking domains', 'Solve 35 advanced SQL analytical queries', 'Demonstrate transaction isolation levels in PostgreSQL'],
      projects: ['Normalized Multi-Tenant SaaS Database Schema & Query Suite'],
      milestones: ['Write complex SQL confidently without ORM guesswork']
    },
    phase2: {
      topics: ['Indexing internals (B-Tree, Hash, GIN, Composite indexes)', 'Query execution plans (EXPLAIN ANALYZE) & tuning', 'NoSQL models (MongoDB, Redis) & when to use them', 'Schema migrations, backups & connection pooling'],
      exercises: ['Benchmark queries before and after indexing on 100k+ rows', 'Fix sequential scan bottlenecks using EXPLAIN ANALYZE', 'Implement safe zero-downtime migration patterns'],
      projects: ['Query Performance Benchmark & Optimization Case Study', 'Hybrid PostgreSQL + Redis Caching Architecture'],
      milestones: ['Diagnose and speed up slow queries systematically']
    },
    phase3: {
      topics: ['Replication, Partitioning & Sharding strategies', 'CAP theorem, distributed consensus & consistency models', 'Backup/recovery drills & observability', 'Database design & backend data interviews'],
      exercises: ['Configure PostgreSQL read-replica setup in Docker', 'Partition a large time-series table by date', 'Practice data-intensive system design scenarios'],
      projects: ['High-Throughput Event Store with Partitioning & Read Replicas'],
      milestones: ['Complete data modeling and scaling mock interviews']
    }
  },
  {
    id: 'uiux',
    name: 'UI/UX Design',
    baseHours: [50, 70, 60],
    phase1: {
      topics: ['Visual Design Principles (Typography, Color, Grid, Hierarchy)', 'UX Fundamentals (User flows, Information Architecture)', 'Figma mastery (Frames, Auto Layout, Components)', 'Accessibility (WCAG contrast, readable sizing)'],
      exercises: ['Recreate 3 well-designed app screens in Figma using Auto Layout', 'Conduct heuristic evaluation on an existing website', 'Create low-fidelity wireframes for a mobile workflow'],
      projects: ['Mobile App Redesign Wireframes & Visual Style Guide'],
      milestones: ['Clean Figma files using Auto Layout and consistent spacing tokens']
    },
    phase2: {
      topics: ['User Research, Personas & Usability Testing', 'Design Systems (Tokens, Variants, Component Libraries)', 'Interactive Prototyping & Micro-interactions', 'Responsive Web & Mobile UI patterns'],
      exercises: ['Run 3-5 moderated usability tests on an interactive prototype', 'Build a reusable Figma design system with light/dark tokens', 'Iterate designs based on user friction points'],
      projects: ['End-to-End SaaS Dashboard Case Study & Design System', 'Consumer Mobile App Prototype with Usability Test Findings'],
      milestones: ['Document problem -> research -> iteration -> outcome in case studies']
    },
    phase3: {
      topics: ['Developer Handoff (Specs, HTML/CSS awareness, Dev Mode)', 'UX Metrics & Conversion/Retention impact', 'Portfolio website & case-study storytelling', 'Whiteboard design challenges & portfolio reviews'],
      exercises: ['Practice 5 timed 30-minute whiteboard product design prompts', 'Prepare developer-ready specs for an engineering team', 'Refine 2-3 flagship portfolio case studies'],
      projects: ['Interactive Design Portfolio with 3 Deep Case Studies'],
      milestones: ['Complete mock portfolio walkthrough and app critique interviews']
    }
  },
  {
    id: 'qa',
    name: 'Software Testing and QA',
    baseHours: [50, 75, 65],
    phase1: {
      topics: ['SDLC, STLC & Testing Pyramid', 'Test case design (Boundary Value, Equivalence Partitioning)', 'Bug reporting, reproduction & tracking workflows', 'HTML/CSS, HTTP/REST & Git basics'],
      exercises: ['Write structured test plans and bug reports for a web app', 'Identify edge cases for forms, auth, and payment flows', 'Execute manual exploratory testing charters'],
      projects: ['Comprehensive Test Plan & Bug Report Suite for an Open-Source App'],
      milestones: ['Clear, reproducible bug reports and thorough edge-case coverage']
    },
    phase2: {
      topics: ['UI Test Automation (Playwright or Cypress)', 'API Testing & Automation (Postman + Supertest/Pytest)', 'Unit & Integration Testing concepts', 'Page Object Model & deterministic test data'],
      exercises: ['Automate login, search, and checkout flows in Playwright', 'Write automated API contract & negative tests', 'Eliminate flaky waits using proper assertions'],
      projects: ['Playwright E2E + API Automated Test Framework'],
      milestones: ['Zero-flake automated suite running headless locally']
    },
    phase3: {
      topics: ['CI/CD Test Integration (GitHub Actions)', 'Performance & Load Testing (k6 / JMeter)', 'Accessibility & Security testing basics', 'QA Automation & SDET interviews'],
      exercises: ['Run Playwright + API suites in GitHub Actions with HTML reports', 'Write a k6 load test script and analyze p95 latency', 'Practice JavaScript/Python coding & test design interview questions'],
      projects: ['CI-Integrated Full-Stack QA & Load Testing Suite'],
      milestones: ['Complete SDET coding and test-strategy mock interviews']
    }
  }
];

export function findDomainByNameOrId(input) {
  if (!input) return null;
  const norm = input.trim().toLowerCase();
  return (
    LEARNING_DOMAINS.find(
      (d) =>
        d.id === norm ||
        d.name.toLowerCase() === norm ||
        d.name.toLowerCase().includes(norm)
    ) || null
  );
}
