export type TrainingModule = {
  title: string;
  items: string[];
};

export type TrainingSkillGroup = {
  title: string;
  items: string[];
};

export type TrainingProgram = {
  slug: string;
  title: string;
  category: string;
  headline: string;
  quote: string;
  /** USD list price from amnext.tech shop */
  price: number;
  imageUrl?: string;
  highlights: string[];
  skills?: TrainingSkillGroup[];
  modules: TrainingModule[];
  ctaLabel?: string;
  resourceLinks?: { label: string; href: string }[];
};

const FDE_SKILLS: TrainingSkillGroup[] = [
  {
    title: "Python & FastAPI",
    items: ["uv", "Type hints", "OOP", "Pydantic v2", "async / await", "FastAPI", "JWT auth", "pytest + httpx"],
  },
  {
    title: "Data, Cache & Tasks",
    items: ["PostgreSQL", "SQLAlchemy 2.0", "Alembic", "Redis", "Cache-aside", "Rate limiting", "Celery", "Celery beat", "Flower"],
  },
  {
    title: "Agentic AI & LangGraph",
    items: ["Workflow patterns", "Structured outputs", "State graphs", "Checkpointers", "Human-in-the-Loop", "Agentic RAG", "MCP", "Guardrails", "LangSmith"],
  },
  {
    title: "Google ADK",
    items: ["Vertex AI Gemini", "Model routing", "Workflow agents", "Search grounding", "Vertex AI Search", "Memory service", "A2A & Agent Cards", "Cloud Trace"],
  },
  {
    title: "Framework Literacy",
    items: ["LangGraph", "Google ADK", "CrewAI", "AutoGen", "PydanticAI", "Framework ADR"],
  },
  {
    title: "GCP Deployment & Ops",
    items: ["Docker", "Artifact Registry", "Compute Engine", "Cloud Run", "App Engine", "Agent Engine", "Cloud SQL", "GitHub Actions CI/CD", "Runbooks"],
  },
];

/** Full FDE syllabus structured like the PDF (4 modules · 24 sessions + tools/projects). */
const FDE_SYLLABUS_MODULES: TrainingModule[] = [
  {
    title: "01 Python & FastAPI for the Field · Weeks 1–3 · 12 hrs",
    items: [
      "S1 — Toolchain, diagnostic & Python refresh: uv, VS Code, git, Docker, verification script, placement diagnostic, core Python drills.",
      "S2 — Functions, classes, errors & advanced Python: Typed signatures, dataclasses, composition, custom exceptions, decorators, context managers, generators.",
      "S3 — Pydantic, async & FastAPI core: Pydantic v2 models & settings, async/await, routing, params, request/response models, OpenAPI docs.",
      "S4 — Postgres, SQLAlchemy & Alembic in depth: Postgres in Compose, 2.0 models & relationships, autogenerate pitfalls, downgrades, data migrations.",
      "S5 — Auth, testing & Redis caching: DI, JWT routes, pytest + httpx; Redis TTLs, cache-aside, invalidation, rate limiting, token blocklist.",
      "S6 — Celery background work: Redis broker, idempotent tasks, retries with backoff, Celery beat, Flower monitoring · Project 1 due.",
    ],
  },
  {
    title: "02 Agentic AI Engineering with LangGraph · Weeks 4–6 · 12 hrs",
    items: [
      "S7 — LLM foundations & structured outputs: Model calls, tokens and sampling, persona, CoT and ReAct prompts, refinement, typed Pydantic output.",
      "S8 — Agentic workflow patterns: Agent vs chatbot, workflow diagrams, chaining, routing, fan-out, evaluator-optimizer, orchestrator-workers.",
      "S9 — Tools & LangGraph core: Tool schemas and function calling, nodes, edges, typed state, conditional routing, ReAct as a graph.",
      "S10 — State, memory & human-in-the-loop: Reducers, checkpointers and threads, resuming runs, short/long-term memory, approval interrupts.",
      "S11 — Grounding & guardrails: Agentic RAG, read-only text-to-SQL, web search, MCP tools, prompt-injection defense, tool authorization.",
      "S12 — Multi-agent, tracing & evaluation: Supervisor & hand-offs, LangSmith traces, trajectory evals, LLM-as-judge, FastAPI serving · Project 2 due.",
    ],
  },
  {
    title: "03 Google ADK on Vertex AI · Weeks 7–9 · 12 hrs",
    items: [
      "S13 — GCP, Gemini, model routing & ADK: IAM, service accounts, Gemini tiers, routing by task, context caching, ADK agents vs LangGraph graphs.",
      "S14 — ADK workflow agents: Sequential, parallel and loop agents, sub-agent delegation, porting a Module 2 workflow to ADK.",
      "S15 — ADK tools, state & MCP: Function tools, typed outputs, session state and tool context, callbacks, MCP toolsets.",
      "S16 — Grounding & memory on Google Cloud: Google Search grounding with citations, Vertex AI Search RAG, cross-session memory service.",
      "S17 — ADK multi-agent, A2A & evaluation: Coordinator/specialist hierarchies, A2A and Agent Cards, ADK eval sets, OpenTelemetry in Cloud Trace.",
      "S18 — Framework literacy — five frameworks: One task built in LangGraph, ADK, CrewAI, AutoGen and PydanticAI; framework ADR · Project 3 due.",
    ],
  },
  {
    title: "04 Deployment & Operations on GCP · Weeks 10–12 · 12 hrs",
    items: [
      "S19 — Containers, registry & CI: Multi-stage Dockerfiles, full Compose stack, Artifact Registry, GitHub Actions + Workload Identity · Capstone kickoff.",
      "S20 — Compute Engine VMs: Redis + Celery: VM provisioning, service accounts, firewall, systemd containers for Redis and workers, Nginx + TLS.",
      "S21 — Cloud Run, Cloud SQL & CD: Deploy from registry, autoscaling, Secret Manager, Cloud SQL, Alembic migration jobs, deploy pipeline.",
      "S22 — App Engine: Standard vs flexible, app.yaml, versions & traffic splitting, VM vs Cloud Run vs App Engine vs Agent Engine.",
      "S23 — Vertex AI Agent Engine & operations: Deploying ADK agents, managed sessions & memory, versioning, logging, alerts, budgets, runbook.",
      "S24 — Capstone demo day: Client-style team demos from production URLs, ADR review, runbook walkthrough, retrospective · Capstone due.",
    ],
  },
  {
    title: "Tools — 24 Core Tools · 4 GCP Compute Targets",
    items: [
      "Core tools: Python, uv, FastAPI, Pydantic, PostgreSQL, SQLAlchemy, Alembic, Redis, Celery, Docker, Git, GitHub Actions, LangChain, LangGraph, LangSmith, ChromaDB, MCP, Gemini, Google ADK, Vertex AI, CrewAI, AutoGen, PydanticAI, Google Cloud.",
      "Also used: pytest, ruff, httpx, Flower, Nginx, VS Code, Postman, Compute Engine, Cloud Run, App Engine, Agent Engine, Cloud SQL, Secret Manager, Artifact Registry, Vertex AI Search, Cloud Trace, OpenTelemetry, A2A Protocol, GitHub Codespaces.",
      "01 Python & FastAPI: Python, uv, Git, VS Code, FastAPI, Pydantic, PostgreSQL, SQLAlchemy, Alembic, Redis, Celery, Flower, pytest, ruff, httpx, Postman, Docker Compose.",
      "02 Agentic AI with LangGraph: LangChain, LangGraph, LangSmith, ChromaDB, MCP, Pydantic structured outputs, FastAPI serving.",
      "03 Google ADK on Vertex AI: Google Cloud, Vertex AI, Gemini, Google ADK, Vertex AI Search, A2A Protocol, Cloud Trace, OpenTelemetry, CrewAI, AutoGen, PydanticAI.",
      "04 Deployment & Operations: Docker, Artifact Registry, GitHub Actions, Compute Engine, Nginx, Cloud Run, Cloud SQL, Secret Manager, App Engine, Agent Engine.",
    ],
  },
  {
    title: "Projects — Build a Portfolio",
    items: [
      "Project 1 · Week 3 — MandiRate API: A commodity-price service for a fictional farmers' cooperative — Celery beat job ingests daily prices with retries, Postgres with a reviewed Alembic history, Redis-cached lookups with correct invalidation, rate-limited public routes, JWT admin routes, and a pytest suite.",
      "Project 2 · Week 6 — ClaimSense: A LangGraph assistant for a fictional motor insurer — agentic RAG over policy PDFs, read-only SQL for claim status, human approval before any claim note is written, a prompt-injection test set, LangSmith tracing, and a 25-case eval suite behind FastAPI.",
      "Project 3 · Week 9 — StayWise Concierge: An ADK multi-agent concierge for a fictional hotel group — coordinator delegates to bookings (MCP database), local-guide (Search grounding), and house-rules (Vertex AI Search) agents, calls a remote loyalty agent over A2A, and ships a five-framework ADR.",
      "Capstone · Weeks 10–12 — PlantPulse Copilot: A maintenance copilot for a fictional manufacturer — agent on Vertex AI Agent Engine, FastAPI + Cloud SQL on Cloud Run, supervisor dashboard on App Engine, Redis + Celery ingestion workers on a Compute Engine VM, CI/CD, hosting ADR, and handover runbook.",
    ],
  },
  {
    title: "How You Learn — The Delivery Model",
    items: [
      "Two in the room: An instructor teaches each concept; a lab coordinator runs every hands-on block, live debugging, and cloud troubleshooting.",
      "Three lanes: Every lab ships core, fast-track, and support versions, so experienced engineers and career-switchers both progress.",
      "Client-brief projects: Each project starts from a fictional client brief and ends with a demo, an ADR, and rubric-based grading.",
    ],
  },
  {
    title: "Why This Track — Learn to Deliver Like a Forward Deployed Engineer",
    items: [
      "01 Brief to production in one course: Python services with Postgres, Redis, and Celery, agent design, Google's agent stack, and GCP deployment taught as one continuous delivery path.",
      "02 Five frameworks, one defensible choice: Learners build with LangGraph and Google ADK, compare them against CrewAI, AutoGen, and PydanticAI on the same task, and defend a choice in a graded ADR.",
      "03 Four GCP deployment targets: The capstone spans Compute Engine, Cloud Run, App Engine, and Vertex AI Agent Engine, so graduates match hosting to a client's latency, cost, and control needs.",
      "04 Built for working professionals: Saturday and Sunday sessions, a weekday office-hours slot, and a coordinator in every class keep momentum high without leaving your job.",
    ],
  },
];

export const TRAINING_PROGRAMS: TrainingProgram[] = [
  {
    slug: "devops-with-ai-automation-aws-azure-python",
    title: "DevOps with AI Automation (AWS/Azure + Python)",
    category: "DevOps & Scripting",
    headline: "Master DevOps With AI Automation (AWS/Azure + Python)",
    quote:
      "Learn to build, scale, and automate cloud infrastructure using AI-driven DevOps practices.",
    price: 8999,
    imageUrl: "https://amnext.tech/wp-content/uploads/1.jpeg",
    highlights: [
      "Duration: 8 Weeks / 40 Days",
      "Level: Intermediate to Advanced",
      "Certification: Included",
      "Price: $8,999 USD",
    ],
    modules: [
      {
        title: "Week 1: Cloud & Linux (Day 1-5)",
        items: [
          "Day 1: Cloud Architecture (AWS/Azure).",
          "Day 2: IAM & Network Security.",
          "Day 3: Linux Command Line Mastery.",
          "Day 4: Shell Scripting for Automation.",
          "Day 5: Setting up the Dev Environment.",
        ],
      },
      {
        title: "Week 2: Python for AI DevOps (Day 6-10)",
        items: [
          "Day 6: Python Basics for System Admins.",
          "Day 7: Automating Tasks with Python Libraries.",
          "Day 8: Working with JSON/YAML Configs.",
          "Day 9: Using AI (ChatGPT/Github Copilot) for Scripting.",
          "Day 10: Real-world Automation Project",
        ],
      },
      {
        title: "Week 3: Infrastructure as Code (IaC) with AI (Day 11-15)",
        items: [
          "Day 11: Introduction to Terraform & HCL Language.",
          "Day 12: Managing Cloud Infrastructure with Terraform Modules.",
          "Day 13: Terraform State Management & Backend Configurations.",
          "Day 14: AI for IaC: Using AI tools to write & debug Terraform code.",
          "Day 15: Deploying a Multi-tier Web App using IaC.",
        ],
      },
      {
        title: "Week 4: Configuration Management with Ansible (Day 16-20)",
        items: [
          "Day 16: Ansible Architecture & Playbook Basics.",
          "Day 17: Inventory Management & Ansible Roles.",
          "Day 18: Automating Security Patches & Software Updates.",
          "Day 19: Integrating Ansible with Terraform for end-to-end automation.",
          "Day 20: Project 2: Automating 50+ Servers Configuration in 5 minutes.",
        ],
      },
      {
        title: "Week 5: CI/CD Pipelines & Version Control (Day 21-25)",
        items: [
          "Day 21: Advanced Git: Branching Strategies & Conflict Resolution.",
          "Day 22: Setting up Jenkins & GitHub Actions.",
          "Day 23: Building CI/CD Pipelines for Java/Node.js Apps.",
          "Day 24: AI-Powered Code Review & Automated Bug Fixing.",
          "Day 25: Blue-Green & Canary Deployment Strategies.",
        ],
      },
      {
        title: "Week 6: Containerization (Docker & Kubernetes) (Day 26-30)",
        items: [
          "Day 26: Docker Fundamentals: Images, Containers, and Dockerfile.",
          "Day 27: Docker Compose for Multi-container Applications.",
          "Day 28: Kubernetes Architecture: Pods, Nodes, and Clusters.",
          "Day 29: Managing K8s Deployments & Services.",
          "Day 30: Project 3: Deploying a Microservices App on Kubernetes.",
        ],
      },
      {
        title: "Week 7: AI-Ops & Monitoring (Day 31-35)",
        items: [
          "Day 31: Monitoring with Prometheus & Visualization with Grafana.",
          "Day 32: Log Management using ELK Stack (Elasticsearch, Logstash, Kibana).",
          "Day 33: AI-Ops: Using AI for Predictive Incident Management.",
          "Day 34: Automated Scaling based on AI Insights.",
          "Day 35: Site Reliability Engineering (SRE) Principles.",
        ],
      },
      {
        title: "Week 8: Capstone Project & Certification Prep (Day 36-40)",
        items: [
          "Day 36: Final Project Setup: Full Stack AI-Driven DevOps Pipeline.",
          "Day 37: Security Audits & Compliance Automation.",
          "Day 38: Mock Interviews & Resume Building for DevOps Roles.",
          "Day 39: AWS/Azure Certification Guidance & Practice Exams.",
          "Day 40: Final Project Presentation & Certification Award.",
        ],
      },
    ],
  },
  {
    slug: "site-reliability-engineering-sre-devops-full-stack",
    title: "Site Reliability Engineering (SRE) (DevOps + Full Stack)",
    category: "DevOps & Scripting",
    headline: "Site Reliability Engineering (DevOps & Full Stack)",
    quote:
      "Stop just deploying—start scaling with 99.9% reliability. Our SRE course is designed to bridge the gap between development and operations. Learn to build fault-tolerant systems, automate ‘toil,’ and manage global-scale infrastructure using Google’s SRE principles.",
    price: 8999,
    imageUrl: "https://amnext.tech/wp-content/uploads/2.jpeg",
    highlights: [
      "Duration: 9 months",
      "Focus: High Availability & Zero Downtime",
      "Tools: Prometheus, Grafana, K8s, Chaos Mesh",
      "Outcome: Industry-Recognized SRE Training",
      "Price: $8,999 USD",
    ],
    modules: [
      {
        title: "Phase 1: The Core Foundation (Months 1–3)",
        items: [
          "Month 1: Advanced Linux & Networking — LVM, systemd, kernel tuning, SSH hardening, and deep networking (TCP/UDP, DNS, Load Balancing).",
          "Month 2: Programming (Python & Java) — automation scripts, OS module, APIs, JVM, build lifecycles, and resource consumption.",
          "Month 3: Frontend & Build Tools (React/Angular + Maven) — package apps, containerize builds, and manage Java dependencies.",
        ],
      },
      {
        title: "Phase 2: DevOps & Infrastructure as Code (Months 4–6)",
        items: [
          "Month 4: CI/CD & Configuration (Jenkins + Ansible) — Declarative Pipelines and automated server setups.",
          "Month 5: Containerization (Docker + Kubernetes) — image optimization, Pods, Services, Deployments, ConfigMaps, and Secrets.",
          "Month 6: Infrastructure as Code (Terraform + Cloud) — provision VPCs, EC2/VMs, and S3 buckets with code.",
        ],
      },
      {
        title: "Phase 3: SRE, AI Integration & Mastery (Months 7–9)",
        items: [
          "Month 7: Advanced Cloud & Multi-Cloud — Managed Kubernetes (EKS/AKS) and Serverless functions.",
          "Month 8: AI-Powered DevOps & Prompting — LLMs for logs/Terraform/K8s debugging and AIOps monitoring scripts.",
          "Month 9: Capstone Project & SRE Principles — deploy a full-stack app on K8s with monitoring, AI log analysis, SLIs, SLOs, and Error Budgets.",
        ],
      },
    ],
  },
  {
    slug: "scripting-expert-python-shell",
    title: "Scripting Expert: Python & Shell",
    category: "DevOps & Scripting",
    headline: "Scripting Expert: Python & Shell",
    quote:
      "Stop repeating manual tasks. Learn to write powerful scripts that manage servers, automate cloud workflows, and handle data like a pro. From basic commands to advanced AI-driven scripting, become the automation engine of your team.",
    price: 1999,
    imageUrl: "https://amnext.tech/wp-content/uploads/3.jpeg",
    highlights: [
      "Duration: 6 Weeks (30 Days Mastery)",
      "Focus: Linux Shell & Python 3.x Integration",
      "AI Edge: Auto-generate scripts using AI",
      "Projects: 15+ Real-world Automation Scripts",
      "Price: $1,999 USD",
    ],
    modules: [
      {
        title: "Week 1: Shell Scripting Foundations (Day 1-5)",
        items: [
          "Day 1: Linux Terminal & Architecture: The Power of CLI.",
          "Day 2: Variables, Data Types, and Basic Operators in Bash.",
          "Day 3: Conditional Logic (If-Else) & Advanced Loops.",
          "Day 4: Input/Output Redirection & Pipes (grep, awk, sed).",
          "Day 5: Functions & Error Handling in Shell Scripts.",
        ],
      },
      {
        title: "Week 2: Advanced Shell & Task Automation (Day 6-10)",
        items: [
          "Day 6: Scheduling Tasks with Cron Jobs & Systemd.",
          "Day 7: Managing Users, Permissions, and Files via Scripts.",
          "Day 8: Network Automation: curl, wget, and SSH automation.",
          "Day 9: Parsing Logs & Generating Automated System Reports.",
          "Day 10: Project 1: Building a Multi-Server Health Check Dashboard.",
        ],
      },
      {
        title: "Week 3: Python Foundations for Automation (Day 11-15)",
        items: [
          "Day 11: Python Setup & OS/Sys Modules for System Ops.",
          "Day 12: Data Structures: Lists, Dictionaries, and Tuples.",
          "Day 13: File Handling: Reading/Writing CSV, JSON, and Text files.",
          "Day 14: Exception Handling & Robust Code Design.",
          "Day 15: Python vs. Shell: When to use which tool.",
        ],
      },
      {
        title: "Week 4: Python for DevOps & Cloud (Day 16-20)",
        items: [
          "Day 16: Interacting with the OS using Subprocess & Shutil.",
          "Day 17: Web Scraping & API Interaction for Data Retrieval.",
          "Day 18: Automation for Cloud: Introduction to Boto3 (AWS).",
          "Day 19: Database Automation: Querying SQL/NoSQL via Python.",
          "Day 20: Project 2: Automating Cloud Resource Provisioning.",
        ],
      },
      {
        title: "Week 5: AI-Driven Scripting & Security (Day 21-25)",
        items: [
          "Day 21: Using AI (ChatGPT/Copilot) to write Complex Scripts.",
          "Day 22: Script Security: Preventing Injection & Data Leakage.",
          "Day 23: Password Management & Secret Keys in Scripts (Vaults).",
          "Day 24: Regular Expressions (Regex) for Data Mining.",
          "Day 25: Multi-threading & Parallel Processing in Scripts.",
        ],
      },
      {
        title: "Week 6: Capstone & Industry Deployment (Day 26-30)",
        items: [
          "Day 26: Version Control (Git) for Script Management.",
          "Day 27: Packaging Scripts into Executables/CLI Tools.",
          "Day 28: Creating Custom Python Modules for the Team.",
          "Day 29: Final Project: Build an AI-Integrated Automation Framework.",
          "Day 30: Final Assessment & Scripting Certification.",
        ],
      },
    ],
  },
  {
    slug: "scripting-expert-python-powershell",
    title: "Scripting Expert: Python & PowerShell",
    category: "DevOps & Scripting",
    headline: "Scripting Expert: Python & PowerShell",
    quote:
      "The ultimate automation duo. Master Python for cross-platform efficiency and PowerShell for deep Windows & Azure integration. Learn to automate everything from Active Directory and Cloud resources to complex data processing pipelines using AI-enhanced coding techniques.",
    price: 1999,
    imageUrl: "https://amnext.tech/wp-content/uploads/4.jpeg",
    highlights: [
      "Focus: Windows, Azure & Cross-Platform Automation",
      "Duration: 6 Weeks (30 Days Mastery)",
      "Tech: Python 3.x + PowerShell Core 7",
      "Skill: Secure Scripting & Identity Management",
      "Price: $1,999 USD",
    ],
    modules: [
      {
        title: "Week 1: PowerShell Foundations (Day 1-5)",
        items: [
          "Day 1: Introduction to PowerShell Pipeline & Object-Oriented CLI.",
          "Day 2: Variables, Arrays, and Hash Tables in PowerShell.",
          "Day 3: Control Flow: If/Else, Switch, and Advanced Loops.",
          "Day 4: Working with Cmdlets & Modules: The Get-Help Mastery.",
          "Day 5: Custom Functions & Script Parameters.",
        ],
      },
      {
        title: "Week 2: System & Network Management (Day 6-10)",
        items: [
          "Day 6: Managing Windows Services & Registry via Scripts.",
          "Day 7: Active Directory Automation (Users, Groups, & OU).",
          "Day 8: Remoting: Managing Multiple Servers with Invoke-Command.",
          "Day 9: Parsing XML and JSON data with PowerShell.",
          "Day 10: Project 1: Creating an automated System Health Report generator.",
        ],
      },
      {
        title: "Week 3: Python for Systems Automation (Day 11-15)",
        items: [
          "Day 11: Python Setup for Windows & Linux.",
          "Day 12: Data Handling: Advanced List Comprehension & Dictionaries.",
          "Day 13: Python OS and Subprocess modules for OS interaction.",
          "Day 14: Error Handling & Logging: Building robust fail-safe scripts.",
          "Day 15: Comparison: When to use PowerShell vs. Python.",
        ],
      },
      {
        title: "Week 4: Cloud & API Automation (Azure/M365) (Day 16-20)",
        items: [
          "Day 16: Azure PowerShell Module (Az): Automating VMs & Storage.",
          "Day 17: Python for Cloud: Introduction to Microsoft Graph API.",
          "Day 18: Automating Microsoft 365 (Users & Exchange) via Scripts.",
          "Day 19: Building Hybrid Scripts: Calling Python from PowerShell & vice versa.",
          "Day 20: Project 2: Automated Onboarding System (Cloud + On-prem).",
        ],
      },
      {
        title: "Week 5: AI-Driven Scripting & Security (Day 21-25)",
        items: [
          "Day 21: AI Prompt Engineering for PowerShell & Python Scripts.",
          "Day 22: Script Security: Execution Policies & Signed Scripts.",
          "Day 23: Handling Credentials Safely: Secret Management & Key Vaults.",
          "Day 24: Regular Expressions (Regex) in Python vs. PowerShell.",
          "Day 25: Testing Scripts: Pester (PowerShell) & PyTest (Python) basics.",
        ],
      },
      {
        title: "Week 6: Capstone & Industry Deployment (Day 26-30)",
        items: [
          "Day 26: Version Control (Git) for IT Administrators.",
          "Day 27: Creating Professional CLI Tools with Help Documentation.",
          "Day 28: Automating Software Installation & Updates.",
          "Day 29: Final Project: Building an AI-Integrated Server Maintenance Suite.",
          "Day 30: Final Assessment & Dual-Scripting Certification.",
        ],
      },
    ],
  },
  {
    slug: "scripting-expert-python-shell-powershell",
    title: "Scripting Expert: Python & Shell & PowerShell",
    category: "DevOps & Scripting",
    headline: "Scripting Expert: The Ultimate Trilogy (Python, PowerShell & Shell)",
    quote:
      "Become an unstoppable Automation Architect. This elite course combines the cross-platform power of Python, the deep Windows integration of PowerShell, and the lightning-fast Linux efficiency of Bash/Shell. Learn to automate any environment—on-prem or cloud—using AI-driven techniques.",
    price: 2999,
    imageUrl: "https://amnext.tech/wp-content/uploads/5.jpeg",
    highlights: [
      "Trilogy: 3 Engines (Python + PowerShell + Bash)",
      "Duration: 10 Weeks (50 Days Deep Dive)",
      "Scope: Windows, Linux, AWS, Azure & GCP",
      "Projects: 25+ Advanced Automation Workflows",
      "Price: $2,999 USD",
    ],
    modules: [
      {
        title: "Week 1-2: Linux Shell Mastery (Day 1-10)",
        items: [
          "Bash scripting foundations, pipes, filters (awk, sed), and system-level task automation.",
        ],
      },
      {
        title: "Week 3-4: PowerShell Core & Windows Ops (Day 11-20)",
        items: [
          "Object-oriented scripting, Active Directory automation, and managing hybrid Windows/Linux environments.",
        ],
      },
      {
        title: "Week 5-6: Python for Automation & API (Day 21-30)",
        items: [
          "Python data structures, os/sys modules, and interacting with REST APIs for multi-tool integration.",
        ],
      },
      {
        title: "Week 7: Cloud Automation (AWS/Azure/GCP) (Day 31-35)",
        items: [
          "Using Boto3 (Python) and Az-Modules (PowerShell) to manage global cloud infrastructure.",
        ],
      },
      {
        title: "Week 8: The Bridge Scripting (Day 36-40)",
        items: [
          "How to make Shell, Python, and PowerShell talk to each other in a single unified pipeline.",
        ],
      },
      {
        title: "Week 9: AI-Ops & Security (Day 41-45)",
        items: [
          "Using AI to refactor scripts, security hardening, and managing secrets/credentials across platforms.",
        ],
      },
      {
        title: "Week 10: Capstone Project (Day 46-50)",
        items: [
          "Final Project: Building a Global Command Center script that monitors and fixes issues across Windows and Linux servers automatically.",
        ],
      },
    ],
  },
  {
    slug: "cisa-cism-one-to-one",
    title: "CISA + CISM : One-to-One",
    category: "Audit & Security",
    headline: "CISA + CISM: Dual Training Masterclass (1-on-1)",
    quote:
      "Master the gold standards of IT Audit and Security. This personalized mentorship program is designed for professionals aiming to lead IT Governance, Risk Management, and Compliance (GRC) teams. Learn from experts and clear your ISACA exams with a structured, 6-month roadmap tailored to your pace.",
    price: 4999,
    highlights: [
      "Target Audience: IT Auditors, Security Managers, Risk Officers.",
      "Format: 1-on-1 Dedicated Sessions (Online/Live).",
      "Resources: ISACA QAE Database Access & Detailed Study Guides.",
      "Outcome: Readiness for CISA & CISM Official Exams.",
      "Bonus: Real-world GRC Frameworks (NIST, ISO 27001) Training.",
      "Price: $4,999 USD",
    ],
    modules: [
      {
        title: "The CISA Foundation (Audit & Governance) [Month 1 & 2]",
        items: [
          "Content: Deep dive into the Process of Auditing Information Systems. Understanding the Governance and Management of IT (Domain 1 & 2).",
          "Focus: Learning how to establish a risk-based audit strategy.",
        ],
      },
      {
        title: "CISA Core (Operations & Asset Protection) [Month 3]",
        items: [
          "Content: Information Systems Operations, Business Resilience, and Asset Protection (Domain 4 & 5).",
          "Focus: Mastering technical audit controls and disaster recovery planning.",
        ],
      },
      {
        title: "CISM Strategy (Security Governance & Risk) [Month 4]",
        items: [
          "Content: Information Security Governance and Information Security Risk Management (Domain 1 & 2).",
          "Focus: Aligning security strategy with business goals and managing organizational risk.",
        ],
      },
      {
        title: "CISM Operations (Program & Incident Management) [Month 5]",
        items: [
          "Content: Information Security Program Development and Incident Management (Domain 3 & 4).",
          "Focus: Building a security framework and responding to high-impact security incidents.",
        ],
      },
      {
        title: "Final Exam Prep & Mock Drills [Month 6]",
        items: [
          "Content: Intensive review of ISACA Questions, Answers & Explanations (QAE) database.",
          "Focus: Time management, exam-taking techniques, and full-length mock exams to ensure 100% confidence.",
        ],
      },
    ],
  },
  {
    slug: "cisa-cism-group-batch-fees-included",
    title: "CISA + CISM: Group Batch(Fees Included)",
    category: "Audit & Security",
    headline: "CISA + CISM: Enterprise Group Batch (Exam Fees Included)",
    quote:
      "Accelerate your career with our most popular training track. Join a collaborative group of professionals and get end-to-end support, from intensive coaching to exam registration. This bundle is a complete package—covering both CISA and CISM training along with your official ISACA exam fees, saving you the hassle of multiple transactions.",
    price: 5999,
    highlights: [
      "Batch Type: Interactive Group Sessions (Maximum 10-15 Peers)",
      "All-Inclusive: Official ISACA Exam Fees Included",
      "Exam Support: Step-by-step guidance for Exam Scheduling",
      "Resource Kit: Group-specific Mock Drills & QAE Discussions",
      "Networking: Lifetime access to our Alumni Security Community",
      "Price: $5,999 USD",
    ],
    modules: [
      {
        title: "Group Foundation (Audit Process) [Month 1 & 2]",
        items: [
          "Content: Collaborative deep dive into IT Audit standards (CISA Domains 1 & 2). Group discussions on real-world audit scenarios.",
          "Focus: Building a shared understanding of risk-based auditing.",
        ],
      },
      {
        title: "Technical Controls & Asset Protection [Month 3]",
        items: [
          "Content: Detailed sessions on CISA Domains 3, 4, & 5. Review of technical infrastructure and business resilience.",
          "Focus: Mastering audit controls in a peer-learning environment.",
        ],
      },
      {
        title: "Strategic Security Governance [Month 4]",
        items: [
          "Content: Transitioning to CISM (Domains 1 & 2). Aligning information security with corporate governance.",
          "Focus: Learning how to manage security from a management perspective.",
        ],
      },
      {
        title: "Incident Response & Program Management [Month 5]",
        items: [
          "Content: CISM Domains 3 & 4. Group workshops on building incident response plans and security programs.",
          "Focus: Developing and managing a robust security framework.",
        ],
      },
      {
        title: "Mock Marathons & Fee Redemption [Month 6]",
        items: [
          "Content: Final intensive mock exams and collective doubt clearing. Assistance with exam voucher redemption and final booking.",
          "Focus: Ensuring every batch member is exam-ready and registered.",
        ],
      },
    ],
  },
  {
    slug: "cisa-cism-group-batch-fees-excluded",
    title: "CISA + CISM: Group Batch (Fees Excluded)",
    category: "Audit & Security",
    headline: "CISA + CISM: Professional Group Batch (Training Only)",
    quote:
      "Focused on professionals who prefer to manage their own exam scheduling but want expert-led coaching. Join our collaborative group sessions to master the ISACA curriculum through peer learning, real-world case studies, and intensive doubt-clearing sessions.",
    price: 5499,
    highlights: [
      "Cost-Effective: Premium training at an affordable group rate",
      "Peer Learning: Weekly interactive sessions with industry peers",
      "Flexible Exams: Book your ISACA exam whenever you feel ready",
      "Quality Content: Access to curated study notes and mind maps",
      "Exam Strategy: Specialized workshops on how to crack ISACA questions",
      "Price: $5,499 USD",
    ],
    modules: [
      {
        title: "Audit Standards & IT Governance [Month 1 & 2]",
        items: [
          "Content: Detailed walkthrough of CISA Domains 1 & 2. Understanding audit charters and IT strategy alignment.",
          "Focus: Establishing a solid foundation in the audit process.",
        ],
      },
      {
        title: "Infrastructure & Asset Protection [Month 3]",
        items: [
          "Content: Deep dive into CISA Domains 3, 4, & 5. Focus on network security, BCP, and DRP.",
          "Focus: Practical understanding of technical audit controls.",
        ],
      },
      {
        title: "Information Security Management [Month 4]",
        items: [
          "Content: Starting CISM with Domains 1 & 2. Focus on Governance and Risk Management frameworks.",
          "Focus: Shifting mindset from Auditor to Security Manager.",
        ],
      },
      {
        title: "Security Program & Operations [Month 5]",
        items: [
          "Content: CISM Domains 3 & 4. Building security teams and managing incident response life cycles.",
          "Focus: Managing and monitoring an enterprise-grade security program.",
        ],
      },
      {
        title: "Mock Exams & Readiness Review [Month 6]",
        items: [
          "Content: Solving 500+ premium QAE questions in group sessions. Personalized feedback on weak areas.",
          "Focus: Final revision and confidence building for the exam day.",
          "Important Information: This batch covers the complete syllabus and mock exams. Please note that ISACA exam booking fees are excluded.",
        ],
      },
    ],
  },
  {
    slug: "6-month-one-to-one-expert-track-pmp-psm-safe-itil",
    title: "6-Month one-to-one Expert Track(PMP, PSM, Safe, ITIL)",
    category: "Project Management",
    headline: "6-Month One-to-One Expert Track: Project & Service Management",
    quote:
      "Become a versatile Project Leader with our 6-month elite mentorship program. We bridge the gap between traditional and modern management by combining PMP, PSM, SAFe, and ITIL 4 into one comprehensive roadmap. This track is designed for aspiring PMO leads and Senior Managers who want to master delivery excellence across any industry.",
    price: 5999,
    highlights: [
      "4-in-1 Certification Prep: PMP, PSM, SAFe, and ITIL 4",
      "Personalized Mentorship: Custom pace with dedicated weekly 1-on-1 calls",
      "Real-world Case Studies: Learn to handle complex multi-million dollar projects",
      "Exam Readiness: Access to premium simulators and mock exam banks",
      "Career Transformation: Resume review and interview prep for leadership roles",
      "Price: $5,999 USD",
    ],
    modules: [
      {
        title: "The Foundation (PMP - Waterfall & Hybrid) [Month 1&2]",
        items: [
          "Content: Deep dive into PMBOK Guide standards. Managing People, Process, and Business Environment.",
          "Focus: Mastering the traditional project management lifecycle and hybrid methodologies",
        ],
      },
      {
        title: "Agile Mastery (PSM I - Scrum Professional) [Month 3]",
        items: [
          "Content: Scrum theory, roles (PO, SM, Dev), events, and artifacts.",
          "Focus: Shifting to an Agile mindset and learning how to lead high-performing Scrum teams.",
        ],
      },
      {
        title: "Scaling Agile (SAFe - Scaled Agile Framework) [Month 4]",
        items: [
          "Content: Learning how Agile works at an enterprise level. PI Planning, ARTs, and Lean-Agile Leadership.",
          "Focus: Preparing you to manage large-scale digital transformations in big organizations.",
        ],
      },
      {
        title: "Service Management Excellence (ITIL 4 Foundation) [Month 5]",
        items: [
          "Content: The Service Value System (SVS) and the 4 Dimensions of Service Management.",
          "Focus: Understanding how to align IT services with business needs and ensure continuous improvement.",
        ],
      },
      {
        title: "Mock Marathons & Certification Strategy [Month 6]",
        items: [
          "Content: Focused revision for all 4 exams. Solving 1000+ combined practice questions.",
          "Focus: Final strategy for passing each certification and building a “Full-Stack Manager” profile.",
        ],
      },
    ],
  },
  {
    slug: "3-month-batch-fast-track-pmp-psm-safe-popm-itil",
    title: "3-Month Batch Fast-Track (PMP, PSM, Safe, POPM, ITIL)",
    category: "Project Management",
    headline: "3-Month Fast-Track: Global Management Mastery (5-in-1)",
    quote:
      "Don’t have 8 months? Get certified in weeks! Our 90-day Fast-Track program is designed for experienced professionals who need to stack their credentials quickly. This intensive batch covers PMP, PSM, SAFe, POPM, and ITIL 4 using our proprietary “Exam-First” methodology. High-impact sessions, zero fluff, and 100% focus on clearing the exams.",
    price: 3999,
    highlights: [
      "Rapid Certification: 5 Global Certifications in just 90 days",
      "Exam-Centric Coaching: Focused on QAE databases and passing patterns",
      "POPM Added: Exclusive Product Owner/Product Manager (POPM) module",
      "Weekend/Evening Batches: Designed for busy working professionals",
      "Cheat Sheets: Quick revision mind-maps for all 5 frameworks",
      "Price: $3,999 USD",
    ],
    modules: [
      {
        title: "Month 1 – The Power Duo (PMP & ITIL 4)",
        items: [
          "Content: Fast-track coverage of PMBOK concepts and Service Value Chain. Focus on high-weightage topics only.",
          "Focus: Clearing the foundational logic and PMP mindset in record time.",
        ],
      },
      {
        title: "Month 2 – Agile & Product Excellence (PSM I & POPM)",
        items: [
          "Content: Combined Scrum Master and Product Owner training. Learning roles, artifacts, and backlog management.",
          "Focus: Doubling your value by mastering both sides of the Scrum team (Delivery + Product).",
        ],
      },
      {
        title: "Month 3 – Enterprise Scaling (SAFe) & Final Drill",
        items: [
          "Content: Intensive Leading SAFe workshop. PI Planning and Enterprise Agility hacks.",
          "Focus: Completing the SAFe certification and final mock marathons for all 5 tracks.",
        ],
      },
    ],
  },
  {
    slug: "master-ai-ml-gen-ai-4-month",
    title: "Master AI + ML + Gen AI(4-Month)",
    category: "AI & Machine Learning",
    headline: "Master AI + ML + GenAI: 4-Month Professional Track",
    quote:
      "Go from a beginner to a certified AI Professional. This 4-month comprehensive journey covers the entire spectrum of Modern AI—from classical Machine Learning to the cutting-edge world of Generative AI. Designed for career switchers and tech enthusiasts, this track ensures you have the hands-on experience and deep conceptual knowledge to build real-world intelligent systems.",
    price: 2999,
    highlights: [
      "Holistic Curriculum: Covers AI, ML, Deep Learning & GenAI",
      "Real-World Projects: 8+ Industry-level projects and 1 Capstone",
      "Advanced Tech: Python, Scikit-learn, PyTorch & OpenAI",
      "Career Ready: Mock interviews and LinkedIn profile optimization",
      "Mentorship: Weekly doubt clearing and architecture reviews",
      "Price: $2,999 USD",
    ],
    modules: [
      {
        title: "Month 1: Data Science & Machine Learning Foundations",
        items: [
          "Exploratory Data Analysis (EDA) with Python (NumPy, Pandas).",
          "Supervised & Unsupervised Learning (Regression, Trees, Clustering).",
          "Project: Building a Housing Price Predictor or Customer Segmentation Model.",
        ],
      },
      {
        title: "Month 2: Deep Learning & Neural Networks",
        items: [
          "Introduction to Neural Networks and Backpropagation.",
          "Computer Vision (CNNs) and Sequence Models (RNNs/LSTMs).",
          "Project: Image Classification or Stock Trend Analysis.",
        ],
      },
      {
        title: "Month 3: Generative AI & LLM Engineering",
        items: [
          "Transformers Architecture and Attention Mechanisms.",
          "Master Prompt Engineering, RAG (Retrieval-Augmented Generation), and LangChain.",
          "Project: Deploying a Private AI Chatbot on custom data.",
        ],
      },
      {
        title: "Month 4: Production, Deployment & Final Capstone",
        items: [
          "Model deployment using Cloud Services (AWS/Azure) and FastAPI.",
          "Monitoring AI systems and handling model drift.",
          "Final Project: End-to-end AI SaaS application from scratch.",
        ],
      },
    ],
  },
  {
    slug: "advanced-ai-specialist-1-month-intensive",
    title: "Advanced AI Specialist (1-Month Intensive)",
    category: "AI & Machine Learning",
    headline: "Advanced AI Specialist: 1-Month Intensive Boot Camp",
    quote:
      "Master the AI revolution in just 30 days. This high-intensity program is designed for tech professionals who want to pivot into Artificial Intelligence, Machine Learning, and Generative AI. From building custom LLM agents to deploying computer vision models, we cover the full spectrum of modern AI with hands-on projects and 1-on-1 mentorship.",
    price: 7999,
    highlights: [
      "Project-Based Learning: Build 4+ real-world AI applications",
      "GenAI Focus: Prompt Engineering, RAG, and LLM Fine-tuning",
      "Tech Stack: Python, TensorFlow, PyTorch, and OpenAI API",
      "Certification: Industry-recognized Advanced AI Specialist Certificate",
      "Placement Support: Resume optimization for AI/ML roles",
      "Price: $7,999 USD",
    ],
    modules: [
      {
        title: "Week 1 – Python for AI & Data Foundation",
        items: [
          "Day 1-2: Advanced Python (NumPy, Pandas, Matplotlib).",
          "Day 3-5: Linear Algebra & Statistics for Machine Learning.",
          "Weekend: Project 1 – Exploratory Data Analysis on a real-world dataset.",
        ],
      },
      {
        title: "Week 2 – Machine Learning & Deep Learning",
        items: [
          "Day 1-2: Supervised vs Unsupervised Learning (Regression, KNN, Random Forest).",
          "Day 3-5: Introduction to Neural Networks and Deep Learning with Keras/PyTorch.",
          "Weekend: Project 2 – Building a Predictive Model from scratch.",
        ],
      },
      {
        title: "Week 3 – Computer Vision & NLP",
        items: [
          "Day 1-2: Computer Vision (OpenCV, CNNs, Image Classification).",
          "Day 3-5: Natural Language Processing (Tokenization, Word Embeddings, Transformers).",
          "Weekend: Project 3 – Object Detection or Sentiment Analysis App.",
        ],
      },
      {
        title: "Week 4 – Generative AI, LLMs & Deployment",
        items: [
          "Day 1-2: Prompt Engineering, OpenAI API, and LangChain.",
          "Day 3-4: RAG (Retrieval-Augmented Generation) and Fine-tuning basics.",
          "Day 5-7: Model Deployment using Streamlit/FastAPI and Cloud (AWS/Azure).",
        ],
      },
    ],
  },
  {
    slug: "machine-learning-specialist-1-month-intensive",
    title: "Machine Learning Specialist (1-Month Intensive)",
    category: "AI & Machine Learning",
    headline: "Machine Learning Specialist: 1-Month Intensive Boot Camp",
    quote:
      "Master the core of Data Science in 30 days. This intensive program is designed to turn you into a Machine Learning specialist, focusing on the mathematical foundations and real-world deployment of predictive models. From data preprocessing to advanced ensemble techniques, you will learn to build and optimize models that drive business decisions.",
    price: 7999,
    highlights: [
      "Core Algorithms: Regression, Classification, and Clustering",
      "Advanced Ensemble: Random Forest, XGBoost, and LightGBM",
      "Data Engineering: Feature Engineering and Pipeline Optimization",
      "Real-World Impact: 4+ End-to-end ML projects with deployment",
      "Industry Tools: Scikit-learn, Scipy, and Deployment with Flask/FastAPI",
      "Price: $7,999 USD",
    ],
    modules: [
      {
        title: "Week 1: Data Mastery & Statistical Foundation",
        items: [
          "Advanced Data Manipulation with Pandas & NumPy.",
          "Exploratory Data Analysis (EDA) & Data Visualization (Seaborn/Plotly).",
          "Project: Market Analysis & Data Cleaning on a massive dataset.",
        ],
      },
      {
        title: "Week 2: Supervised Learning – Regression & Classification",
        items: [
          "Linear & Logistic Regression, Decision Trees, and KNN.",
          "Understanding Overfitting, Underfitting, and Bias-Variance Tradeoff.",
          "Project: Credit Scoring System or Medical Diagnosis Model.",
        ],
      },
      {
        title: "Week 3: Advanced Models & Ensemble Techniques",
        items: [
          "Random Forest, Gradient Boosting (XGBoost/CatBoost).",
          "Support Vector Machines (SVM) & Dimensionality Reduction (PCA).",
          "Project: Customer Churn Prediction using Ensemble Methods.",
        ],
      },
      {
        title: "Week 4: Model Evaluation, Optimization & Deployment",
        items: [
          "Hyperparameter Tuning (GridSearch/RandomSearch).",
          "Model Evaluation Metrics (Precision, Recall, F1-Score, ROC-AUC).",
          "Final Project: Deploying a Predictive Model into Production using FastAPI.",
        ],
      },
    ],
  },
  {
    slug: "generative-ai-prompting-1-month-intensive",
    title: "Generative AI & Prompting (1-Month Intensive)",
    category: "AI & Machine Learning",
    headline: "Generative AI & Advanced Prompting: 1-Month Mastery",
    quote:
      "Don’t just use AI—master it. This 30-day intensive program takes you from a basic user to a Generative AI Expert. Learn to build AI-driven workflows, master complex prompt engineering techniques, and integrate LLMs into real-world business solutions. Whether you are a developer, marketer, or business owner, this track will redefine your productivity.",
    price: 2999,
    highlights: [
      "Prompt Engineering: Master Zero-shot, Few-shot, and Chain-of-Thought",
      "Tool Mastery: Deep dive into ChatGPT, Claude, Midjourney, and Gemini",
      "RAG Frameworks: Build your own AI \"Knowledge Base\" using LangChain",
      "AI Automation: Connect AI with Zapier and Make.com for hands-free tasks",
      "Custom GPTs: Create and deploy your own specialized AI agents",
      "Price: $2,999 USD",
    ],
    modules: [
      {
        title: "Week 1: The Art of Prompt Engineering",
        items: [
          "Anatomy of a Perfect Prompt (Context, Persona, Constraints).",
          "Advanced Techniques: N-Shot, Iterative Refinement, and Delimiters.",
          "Project: Build a Comprehensive Prompt Library",
        ],
      },
      {
        title: "Week 2: Multimodal AI & Creative Content",
        items: [
          "Image Generation (Midjourney, DALL-E 3) & Video AI (Runway).",
          "AI Voice Cloning and Audio Synthesis (ElevenLabs).",
          "Project: Launch an AI-driven Marketing Campaign.",
        ],
      },
      {
        title: "Week 3: Custom GPTs & Knowledge Integration",
        items: [
          "Building specialized Custom GPTs for business.",
          "Introduction to RAG (Retrieval-Augmented Generation) & Vector DBs.",
          "Project: Deploy an AI Assistant trained on private data.",
        ],
      },
      {
        title: "Week 4: AI Automation & Workflows",
        items: [
          "Connecting LLMs via API (OpenAI/Anthropic).",
          "Automating tasks with Zapier/Make and AI Agents.",
          "Project: End-to-end Automated AI Business Workflow.",
        ],
      },
    ],
  },
  {
    slug: "forward-deployed-engineer-9-month-one-to-one",
    title: "Forward Deployed Engineer One-to-One(9-Month)",
    category: "Forward Deployed Engineer",
    headline: "Master Forward Deployed Engineering — One-to-One(9-Month)",
    quote:
      "Forward Deployed Engineer is a project-driven course for developers who want to own AI delivery end to end — from a client's brief to a system running in production. Learners build FastAPI services on Postgres, Redis, and Celery, create stateful agents with LangGraph, move onto Google's ADK and Vertex AI Gemini, compare five agent frameworks, and deploy a client-style capstone across Compute Engine, Cloud Run, App Engine, and Vertex AI Agent Engine. Every session runs with an instructor and a lab coordinator, with three lab lanes for mixed-experience cohorts.",
    price: 8999,
    highlights: [
      "Duration: 9 Months · 4 Modules · 24 Sessions · ~48 contact hours",
      "Level: Mixed levels · Weekend Bootcamp style",
      "Format: 1-on-1 Dedicated Sessions (Online/Live)",
      "Price: $8,999 USD",
      "Prerequisites: Any programming language, terminal, and basic git (Week-0 Python pre-work available)",
      "Outcome: Brief → production portfolio with demos, ADRs & runbooks",
    ],
    skills: FDE_SKILLS,
    modules: FDE_SYLLABUS_MODULES,
    ctaLabel: "Enroll",
  },
  {
    slug: "forward-deployed-engineer-9-month-batch",
    title: "Forward Deployed Engineer Batch(9-Month)",
    category: "Forward Deployed Engineer",
    headline: "Master Forward Deployed Engineering — Batch(9-Month)",
    quote:
      "Forward Deployed Engineer is a weekend, project-driven course for developers who want to own AI delivery end to end — from a client's brief to a system running in production. Learners build FastAPI services on Postgres, Redis, and Celery, create stateful agents with LangGraph, move onto Google's ADK and Vertex AI Gemini, compare five agent frameworks, and deploy a client-style capstone across Compute Engine, Cloud Run, App Engine, and Vertex AI Agent Engine. Every session runs with an instructor and a lab coordinator, with three lab lanes for mixed-experience cohorts.",
    price: 4999,
    highlights: [
      "Duration: 9 Months · 4 Modules · 24 Sessions · ~48 contact hours",
      "Level: Mixed levels · Weekend Bootcamp · Sat + Sun · 2 hrs",
      "Format: Group Batch (Live cohort + lab coordinator)",
      "Price: $4,999 USD",
      "Prerequisites: Any programming language, terminal, and basic git (Week-0 Python pre-work available)",
      "Outcome: Shared capstone demos from production URLs",
    ],
    skills: FDE_SKILLS,
    modules: FDE_SYLLABUS_MODULES,
    ctaLabel: "Enroll",
  },
];

/** Common amnext.tech / email-link aliases → canonical academy slugs */
const TRAINING_SLUG_ALIASES: Record<string, string> = {
  "forward-deployed-engineer-one-to-one-9-month":
    "forward-deployed-engineer-9-month-one-to-one",
  "forward-deployed-engineer-one-to-one-9-months":
    "forward-deployed-engineer-9-month-one-to-one",
  "forward-deployed-engineer-batch-9-month":
    "forward-deployed-engineer-9-month-batch",
  "forward-deployed-engineer-batch-9-months":
    "forward-deployed-engineer-9-month-batch",
};

export function normalizeTrainingSlug(slug: string) {
  return slug.trim().toLowerCase().replace(/_/g, "-");
}

export function resolveTrainingSlug(slug: string) {
  const normalized = normalizeTrainingSlug(slug);
  return TRAINING_SLUG_ALIASES[normalized] ?? normalized;
}

export function getTrainingProgram(slug: string) {
  const resolved = resolveTrainingSlug(slug);
  return (
    TRAINING_PROGRAMS.find((program) => program.slug === resolved) ??
    TRAINING_PROGRAMS.find(
      (program) => normalizeTrainingSlug(program.slug) === resolved,
    )
  );
}

export function getTrainingProgramSlugs() {
  return TRAINING_PROGRAMS.map((program) => program.slug);
}
