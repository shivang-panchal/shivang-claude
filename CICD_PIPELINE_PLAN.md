# Complete CI/CD Pipeline Plan

A comprehensive, step-by-step guide covering every stage from source control to
production monitoring.

---

## Table of Contents

1. [Phase 1 — Source Control & GitHub Setup](#phase-1--source-control--github-setup)
2. [Phase 2 — Git Workflow & Branching Strategy](#phase-2--git-workflow--branching-strategy)
3. [Phase 3 — Automated Testing](#phase-3--automated-testing)
4. [Phase 4 — Continuous Integration with GitHub Actions](#phase-4--continuous-integration-with-github-actions)
5. [Phase 5 — Continuous Delivery & Deployment](#phase-5--continuous-delivery--deployment)
6. [Phase 6 — Monitoring, Rollback & Maintenance](#phase-6--monitoring-rollback--maintenance)
7. [Best Practices Summary](#best-practices-summary)

---

## Phase 1 — Source Control & GitHub Setup

### 1.1 Initialize a Local Repository

```bash
# Navigate to your project root
cd your-project

# Initialize Git
git init

# Create a .gitignore appropriate for your stack (e.g. Node/React)
echo "node_modules/\ndist/\n.env\n.env.local\n*.log" > .gitignore

# Stage everything
git add .

# First commit
git commit -m "chore: initial project setup"
```

### 1.2 Create a Remote Repository on GitHub

1. Go to **github.com → New repository**
2. Name it, set visibility (public/private), do **NOT** initialize with README
   (your local repo already has a commit)
3. Copy the remote URL (HTTPS or SSH)

```bash
# Link local repo to GitHub
git remote add origin https://github.com/<org>/<repo>.git

# Rename default branch to main
git branch -M main

# Push and set upstream
git push -u origin main
```

### 1.3 Protecting the Main Branch

In **GitHub → Settings → Branches → Add rule** for `main`:

| Setting | Value |
|---|---|
| Require pull request reviews | ✅ (minimum 1 reviewer) |
| Require status checks to pass | ✅ (CI must be green) |
| Require branches to be up to date | ✅ |
| Include administrators | ✅ |
| Restrict who can push | Team leads only |

### 1.4 Daily Git Operations

```bash
# Always pull before starting work
git pull origin main

# Stage specific files (never git add . blindly)
git add src/components/ThemeToggle.tsx

# Commit with a conventional message
git commit -m "feat(theme): add system-preference dark mode toggle"

# Push your feature branch
git push origin feat/dark-mode
```

---

## Phase 2 — Git Workflow & Branching Strategy

### 2.1 Branch Naming Convention

```
main                          ← production-ready code only
develop                       ← integration branch (optional for larger teams)
feat/<short-description>      ← new features
fix/<short-description>       ← bug fixes
chore/<short-description>     ← tooling, deps, config
hotfix/<short-description>    ← urgent production fixes
release/<version>             ← release candidates
```

### 2.2 Feature Branch Lifecycle

```
main
 │
 ├── feat/user-auth           ← branch off main
 │      │
 │      ├── commit: add login form
 │      ├── commit: add JWT handling
 │      └── commit: add logout
 │             │
 │             └──► Pull Request ──► code review ──► merge ──► main
```

```bash
# Step 1: Create and switch to a feature branch
git checkout -b feat/user-auth

# Step 2: Work, commit incrementally
git add .
git commit -m "feat(auth): add login form component"

# Step 3: Keep branch up to date with main (rebase is cleaner)
git fetch origin
git rebase origin/main

# Step 4: Push feature branch
git push origin feat/user-auth

# Step 5: Open Pull Request on GitHub (see section 2.3)
```

### 2.3 Pull Request (PR) Checklist

Every PR should include:

- [ ] **Title** follows Conventional Commits: `feat(scope): description`
- [ ] **Description** — what changed and why
- [ ] **Screenshots** — for UI changes
- [ ] **Test evidence** — all new code has tests
- [ ] **No secrets** — no `.env` values, API keys, or passwords
- [ ] **Self-reviewed** before requesting a review

### 2.4 Code Review Guidelines

**For reviewers:**
- Approve only when CI passes AND code is correct
- Leave actionable comments: suggest the fix, not just the problem
- Focus on logic, security, performance — not style (linters handle that)

**For authors:**
- Address all comments before merging
- Use "Request changes" when the PR needs significant work
- Prefer "Squash and merge" to keep `main`'s history clean

### 2.5 Hotfix Workflow

```bash
# Branch off main directly
git checkout main
git checkout -b hotfix/fix-auth-crash

# Fix, commit, push, open PR with expedited review
git commit -m "fix(auth): prevent crash on empty token"
git push origin hotfix/fix-auth-crash
# After merge: tag the release
git tag -a v1.2.1 -m "hotfix: auth crash"
git push origin --tags
```

---

## Phase 3 — Automated Testing

### 3.1 Test Pyramid

```
        ▲  E2E Tests (few, slow, expensive)
       ▲▲  Integration Tests (moderate)
     ▲▲▲▲  Unit Tests (many, fast, cheap)
```

Run **unit → integration → E2E** in that order in CI. Fail fast on cheaper tests.

### 3.2 Unit Tests (Vitest + React Testing Library)

```bash
npm install -D vitest @testing-library/react @testing-library/user-event jsdom
```

**`src/hooks/useTheme.test.ts`**
```ts
import { renderHook, act } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import { ThemeProvider } from '../context/ThemeContext'
import { useTheme } from './useTheme'

describe('useTheme', () => {
  it('reads the initial system preference', () => {
    // Mock prefers-color-scheme: dark
    Object.defineProperty(window, 'matchMedia', {
      value: vi.fn().mockReturnValue({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }),
    })
    const { result } = renderHook(() => useTheme(), { wrapper: ThemeProvider })
    expect(result.current.isDark).toBe(true)
  })

  it('toggles theme when toggle() is called', () => {
    const { result } = renderHook(() => useTheme(), { wrapper: ThemeProvider })
    act(() => result.current.toggle())
    expect(result.current.isDark).toBe(false)
  })

  it('throws when used outside ThemeProvider', () => {
    expect(() => renderHook(() => useTheme())).toThrow('useTheme must be used within a ThemeProvider')
  })
})
```

**`vitest.config.ts`**
```ts
import { defineConfig } from 'vitest/config'
export default defineConfig({
  test: {
    environment: 'jsdom',
    globals: true,
    coverage: { reporter: ['text', 'lcov'], thresholds: { lines: 80 } },
  },
})
```

**Run:**
```bash
npx vitest run               # single run
npx vitest --coverage        # with coverage report
```

### 3.3 Integration Tests

Integration tests exercise multiple modules working together (e.g., a component
that reads from context AND updates the DOM).

```ts
// src/components/ThemeToggle.test.tsx
import { render, screen, fireEvent } from '@testing-library/react'
import { ThemeProvider } from '../context/ThemeContext'
import { ThemeToggle } from './ThemeToggle'

describe('ThemeToggle integration', () => {
  it('clicking toggle adds .dark class to <html>', () => {
    render(
      <ThemeProvider>
        <ThemeToggle />
      </ThemeProvider>
    )
    // Assume light mode initially
    expect(document.documentElement.classList.contains('dark')).toBe(false)
    fireEvent.click(screen.getByRole('button', { name: /toggle theme/i }))
    expect(document.documentElement.classList.contains('dark')).toBe(true)
  })
})
```

### 3.4 Linting & Formatting

```bash
npm install -D eslint @typescript-eslint/parser @typescript-eslint/eslint-plugin prettier eslint-config-prettier
```

**`eslint.config.js`**
```js
import tseslint from '@typescript-eslint/eslint-plugin'
import tsparser from '@typescript-eslint/parser'

export default [
  { files: ['**/*.{ts,tsx}'], languageOptions: { parser: tsparser },
    plugins: { '@typescript-eslint': tseslint },
    rules: { '@typescript-eslint/no-unused-vars': 'error', 'no-console': 'warn' }
  },
]
```

**`.prettierrc`**
```json
{ "semi": false, "singleQuote": true, "printWidth": 100, "trailingComma": "es5" }
```

**`package.json` scripts:**
```json
{
  "scripts": {
    "test": "vitest run",
    "test:coverage": "vitest run --coverage",
    "lint": "eslint src --max-warnings 0",
    "format:check": "prettier --check src",
    "format": "prettier --write src",
    "typecheck": "tsc --noEmit"
  }
}
```

---

## Phase 4 — Continuous Integration with GitHub Actions

### 4.1 Workflow Overview

Every push to any branch and every PR triggers the CI pipeline:

```
Push / PR
    │
    ▼
┌───────────┐   ┌──────────┐   ┌──────────┐   ┌──────────┐
│  Checkout │──►│  Install │──►│  Lint &  │──►│   Test   │
│   Code    │   │   deps   │   │ Typecheck│   │+Coverage │
└───────────┘   └──────────┘   └──────────┘   └──────────┘
                                                     │
                                                     ▼
                                              ┌──────────┐
                                              │   Build  │
                                              │ artifact │
                                              └──────────┘
```

### 4.2 GitHub Actions Workflow File

**`.github/workflows/ci.yml`**
```yaml
name: CI

on:
  push:
    branches: ["**"]          # Run on every branch push
  pull_request:
    branches: [main, develop]

env:
  NODE_VERSION: "20"

jobs:
  # ── Job 1: Lint & Type Check ────────────────────────────────────
  lint:
    name: Lint & Typecheck
    runs-on: ubuntu-latest
    steps:
      - name: Checkout
        uses: actions/checkout@v4

      - name: Setup Node
        uses: actions/setup-node@v4
        with:
          node-version: ${{ env.NODE_VERSION }}
          cache: "npm"

      - name: Install dependencies
        run: npm ci              # ci is stricter than install (uses lockfile)

      - name: Run ESLint
        run: npm run lint

      - name: Check formatting
        run: npm run format:check

      - name: TypeScript check
        run: npm run typecheck

  # ── Job 2: Test ─────────────────────────────────────────────────
  test:
    name: Unit & Integration Tests
    runs-on: ubuntu-latest
    needs: lint                  # Only run if lint passes
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: ${{ env.NODE_VERSION }}
          cache: "npm"

      - run: npm ci

      - name: Run tests with coverage
        run: npm run test:coverage

      - name: Upload coverage report
        uses: actions/upload-artifact@v4
        with:
          name: coverage-report
          path: coverage/

      - name: Coverage gate (80% minimum)
        run: npx vitest run --coverage --reporter=verbose

  # ── Job 3: Build ─────────────────────────────────────────────────
  build:
    name: Production Build
    runs-on: ubuntu-latest
    needs: test
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: ${{ env.NODE_VERSION }}
          cache: "npm"

      - run: npm ci

      - name: Build
        run: npm run build

      - name: Upload build artifact
        uses: actions/upload-artifact@v4
        with:
          name: dist
          path: dist/
          retention-days: 7
```

### 4.3 Caching for Speed

```yaml
# In each job, replace the setup-node step with this for faster installs:
- uses: actions/setup-node@v4
  with:
    node-version: ${{ env.NODE_VERSION }}
    cache: "npm"               # caches ~/.npm between runs

# Also cache node_modules if you have a large dependency tree:
- name: Cache node_modules
  uses: actions/cache@v4
  with:
    path: node_modules
    key: ${{ runner.os }}-node-${{ hashFiles('package-lock.json') }}
    restore-keys: ${{ runner.os }}-node-
```

### 4.4 Branch Protection + Required Status Checks

After the CI workflow runs once, go to:
**GitHub → Settings → Branches → main → Edit rule → Require status checks:**
- `Lint & Typecheck`
- `Unit & Integration Tests`
- `Production Build`

These checks must be **green** before any PR can merge.

---

## Phase 5 — Continuous Delivery & Deployment

### 5.1 Environment Strategy

```
developer machine
      │ push
      ▼
  GitHub (CI runs)
      │ merge to main
      ▼
  Staging environment     ← automatic deployment
      │ manual approval
      ▼
  Production environment  ← gated deployment
```

| Environment | Trigger | Purpose |
|---|---|---|
| **Preview** | Every PR | Visual review of UI changes |
| **Staging** | Merge to `main` | QA / stakeholder sign-off |
| **Production** | Manual approval or tag | Live users |

### 5.2 Environment Configuration

**Never hardcode secrets.** Use GitHub Secrets for CI and `.env` files locally.

**GitHub → Settings → Secrets and variables → Actions:**
```
STAGING_API_URL       = https://api-staging.example.com
PROD_API_URL          = https://api.example.com
DOCKER_USERNAME       = myuser
DOCKER_PASSWORD       = ••••••
DEPLOY_SSH_KEY        = -----BEGIN OPENSSH PRIVATE KEY-----...
```

**Local `.env` files (never committed):**
```
# .env.development
VITE_API_URL=http://localhost:4000

# .env.staging
VITE_API_URL=https://api-staging.example.com

# .env.production
VITE_API_URL=https://api.example.com
```

**`vite.config.ts`** uses `import.meta.env.VITE_*` automatically per environment.

### 5.3 Containerisation with Docker

**`Dockerfile`**
```dockerfile
# ── Stage 1: Build ───────────────────────────────────────────────
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# ── Stage 2: Serve (nginx) ────────────────────────────────────────
FROM nginx:alpine AS production
COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

**`nginx.conf`**
```nginx
server {
    listen 80;
    root /usr/share/nginx/html;
    index index.html;

    # SPA fallback — sends all routes to index.html
    location / {
        try_files $uri $uri/ /index.html;
    }

    # Cache static assets aggressively
    location /assets {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
}
```

**`docker-compose.yml`** (local dev simulation)
```yaml
version: "3.9"
services:
  app:
    build: .
    ports:
      - "3000:80"
    environment:
      - NODE_ENV=production
```

### 5.4 Deployment Workflow (GitHub Actions)

**`.github/workflows/deploy.yml`**
```yaml
name: Deploy

on:
  push:
    branches: [main]           # Auto-deploy to staging
  workflow_dispatch:
    inputs:
      environment:
        description: "Target environment"
        required: true
        default: "staging"
        type: choice
        options: [staging, production]

jobs:
  # ── Build & push Docker image ───────────────────────────────────
  docker:
    name: Build & Push Docker Image
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - name: Log in to Docker Hub
        uses: docker/login-action@v3
        with:
          username: ${{ secrets.DOCKER_USERNAME }}
          password: ${{ secrets.DOCKER_PASSWORD }}

      - name: Build and push
        uses: docker/build-push-action@v5
        with:
          context: .
          push: true
          tags: |
            ${{ secrets.DOCKER_USERNAME }}/myapp:latest
            ${{ secrets.DOCKER_USERNAME }}/myapp:${{ github.sha }}

  # ── Deploy to Staging ───────────────────────────────────────────
  deploy-staging:
    name: Deploy → Staging
    runs-on: ubuntu-latest
    needs: docker
    environment:
      name: staging
      url: https://staging.example.com
    steps:
      - name: SSH deploy to staging server
        uses: appleboy/ssh-action@v1
        with:
          host: ${{ secrets.STAGING_HOST }}
          username: deploy
          key: ${{ secrets.DEPLOY_SSH_KEY }}
          script: |
            docker pull ${{ secrets.DOCKER_USERNAME }}/myapp:${{ github.sha }}
            docker stop myapp-staging || true
            docker rm myapp-staging || true
            docker run -d --name myapp-staging \
              -p 3000:80 \
              -e VITE_API_URL=${{ secrets.STAGING_API_URL }} \
              ${{ secrets.DOCKER_USERNAME }}/myapp:${{ github.sha }}

  # ── Deploy to Production (manual gate) ─────────────────────────
  deploy-production:
    name: Deploy → Production
    runs-on: ubuntu-latest
    needs: deploy-staging
    environment:
      name: production
      url: https://example.com
    # Requires a manual approval configured in GitHub Environments settings
    steps:
      - name: SSH deploy to production server
        uses: appleboy/ssh-action@v1
        with:
          host: ${{ secrets.PROD_HOST }}
          username: deploy
          key: ${{ secrets.DEPLOY_SSH_KEY }}
          script: |
            docker pull ${{ secrets.DOCKER_USERNAME }}/myapp:${{ github.sha }}
            # Blue-green: start new container, then stop old
            docker run -d --name myapp-prod-new \
              -p 3001:80 \
              ${{ secrets.DOCKER_USERNAME }}/myapp:${{ github.sha }}
            sleep 5
            docker stop myapp-prod || true
            docker rm myapp-prod || true
            docker rename myapp-prod-new myapp-prod
            # Nginx reload to switch traffic
            sudo nginx -s reload
```

### 5.5 Deployment Strategies Compared

| Strategy | How it works | Downtime | Risk | Best for |
|---|---|---|---|---|
| **Recreate** | Stop old, start new | Yes | High | Dev/staging only |
| **Rolling** | Replace instances one by one | No | Medium | Most production apps |
| **Blue-Green** | Run two identical envs, flip traffic | No | Low | High-traffic apps |
| **Canary** | Route % of traffic to new version | No | Very low | Large-scale, risky changes |
| **Feature flags** | Ship code, toggle feature at runtime | No | Lowest | Enterprise teams |

### 5.6 Cloud Hosting Alternatives

**Vercel / Netlify (simplest for React):**
```yaml
# No Docker needed — just connect GitHub repo and set:
# Build command: npm run build
# Output dir:    dist
# Auto-deploys on push to main
```

**AWS / GCP / Azure (scalable):**
- Use **ECS / Cloud Run / App Service** for containers
- Use **S3 + CloudFront** for static site hosting
- Use **Terraform** or **Pulumi** for infrastructure-as-code

---

## Phase 6 — Monitoring, Rollback & Maintenance

### 6.1 Application Monitoring

**Error tracking — Sentry:**
```bash
npm install @sentry/react
```
```ts
// src/main.tsx
import * as Sentry from '@sentry/react'
Sentry.init({
  dsn: import.meta.env.VITE_SENTRY_DSN,
  environment: import.meta.env.MODE,
  tracesSampleRate: 0.1,   // 10% of transactions
})
```

**Metrics to track:**
| Metric | Tool | Alert threshold |
|---|---|---|
| Error rate | Sentry | > 1% of sessions |
| Core Web Vitals (LCP, CLS, FID) | Vercel Analytics / Datadog | LCP > 2.5s |
| Uptime | UptimeRobot / Pingdom | < 99.9% |
| Deployment frequency | GitHub Insights | — |
| Mean time to recovery (MTTR) | PagerDuty | > 30 min |

### 6.2 Health Checks

```yaml
# Add to your deploy workflow — verify deployment succeeded
- name: Health check
  run: |
    for i in {1..5}; do
      STATUS=$(curl -s -o /dev/null -w "%{http_code}" https://staging.example.com)
      if [ "$STATUS" == "200" ]; then
        echo "✅ Health check passed"
        exit 0
      fi
      echo "⏳ Attempt $i failed (status $STATUS), retrying..."
      sleep 10
    done
    echo "❌ Health check failed — triggering rollback"
    exit 1
```

### 6.3 Rollback Strategy

**Immediate rollback (Docker):**
```bash
# Each deploy tags the image with the Git SHA
# Rolling back = deploying the previous SHA tag

docker pull myuser/myapp:<previous-sha>
docker stop myapp-prod
docker run -d --name myapp-prod -p 80:80 myuser/myapp:<previous-sha>
```

**GitHub Actions rollback workflow:**
```yaml
name: Rollback

on:
  workflow_dispatch:
    inputs:
      sha:
        description: "Git SHA to roll back to"
        required: true

jobs:
  rollback:
    runs-on: ubuntu-latest
    environment: production
    steps:
      - name: Deploy previous image
        uses: appleboy/ssh-action@v1
        with:
          host: ${{ secrets.PROD_HOST }}
          username: deploy
          key: ${{ secrets.DEPLOY_SSH_KEY }}
          script: |
            docker pull ${{ secrets.DOCKER_USERNAME }}/myapp:${{ inputs.sha }}
            docker stop myapp-prod
            docker rm myapp-prod
            docker run -d --name myapp-prod -p 80:80 \
              ${{ secrets.DOCKER_USERNAME }}/myapp:${{ inputs.sha }}
```

**Git-level rollback (for code emergencies):**
```bash
# Revert a bad commit (safe — creates a new commit)
git revert <bad-commit-sha>
git push origin main

# Hard reset (destructive — only if revert is not possible)
git reset --hard <last-good-sha>
git push --force origin main   # use with extreme caution
```

### 6.4 Pipeline Maintenance Checklist

Run these on a regular cadence:

**Weekly:**
- [ ] Review Dependabot / Renovate PRs and merge dependency updates
- [ ] Check CI run times — if > 10 min, investigate caching
- [ ] Review and triage Sentry errors

**Monthly:**
- [ ] Rotate secrets and API keys
- [ ] Audit GitHub Actions permissions (`permissions: read-all` where possible)
- [ ] Review branch protection rules
- [ ] Archive or clean up stale branches

**Quarterly:**
- [ ] Review and update Node/runtime versions in CI
- [ ] Audit Docker base image versions
- [ ] Run a full disaster recovery drill (simulate rollback)
- [ ] Review cost of cloud resources

### 6.5 Dependency Automation (Dependabot)

**`.github/dependabot.yml`**
```yaml
version: 2
updates:
  - package-ecosystem: "npm"
    directory: "/"
    schedule:
      interval: "weekly"
    open-pull-requests-limit: 5
    labels: ["dependencies", "automated"]

  - package-ecosystem: "github-actions"
    directory: "/"
    schedule:
      interval: "monthly"
```

---

## Best Practices Summary

### Security
- ✅ Store **all secrets** in GitHub Secrets, never in code
- ✅ Use **short-lived tokens** over long-lived credentials
- ✅ Pin GitHub Actions to specific commit SHAs (not just tags)
- ✅ Apply the **principle of least privilege** to all service accounts
- ✅ Scan for secrets in code with `git-secrets` or `truffleHog`

### Reliability
- ✅ **Fail fast** — lint and typecheck before running tests
- ✅ **Never deploy directly to production** — always through staging
- ✅ **Tag every production release** with semantic versioning (`v1.2.3`)
- ✅ Keep a **deployment log** (who deployed what, when, and why)
- ✅ Always have a **tested rollback procedure**

### Speed & Developer Experience
- ✅ **Cache aggressively** — `node_modules`, Docker layers, build output
- ✅ **Parallelise jobs** where there are no dependencies
- ✅ Target **< 5 minute CI** for the feedback loop to feel immediate
- ✅ Use **preview deployments** per PR so reviewers can test visually
- ✅ Automate the boring stuff — formatting, changelog, release notes

### Scalability
- ✅ Keep workflows **composable** — use reusable workflows for shared logic
- ✅ Use **environment variables** for all config, never hardcoded values
- ✅ Design for **horizontal scaling** from the start (stateless containers)
- ✅ Version your infrastructure (Terraform, Bicep, Pulumi)
- ✅ Document your pipeline in a `CONTRIBUTING.md`

---

## Complete Pipeline at a Glance

```
Developer
  │  git commit + push
  ▼
GitHub (PR opened)
  │
  ├──► CI Pipeline (.github/workflows/ci.yml)
  │        ├── Lint + Typecheck
  │        ├── Unit + Integration Tests
  │        └── Production Build
  │
  │    (all checks green + 1 approval)
  │
  ├──► Merge to main
  │
  └──► CD Pipeline (.github/workflows/deploy.yml)
           │
           ├── Build Docker image → push to registry
           │
           ├──► Auto-deploy to Staging
           │         └── Health check
           │
           └──► Manual approval gate
                     │
                     └──► Deploy to Production
                               ├── Health check
                               └── Monitor (Sentry, uptime)
                                         │
                                    If broken
                                         │
                                         └──► Rollback workflow
```
