# Agents Usage Guide

## Daily Workflow Overview

Refactor-agent integrates into your development workflow by automatically analyzing code and creating improvement merge requests:

1. **Developer pushes** to feature branch or runs pipeline manually
2. **Pipeline triggers** refactor-agent analysis modules
3. **Issues are identified** and stored in database
4. **AI fixes issues** and creates merge request with improvements
5. **Developer reviews** and merges improvements

## Understanding the Module Flow

Refactor-agent runs modules in sequence, with each building on previous results:

```bash
refactor.sh . "scan,analyze,test,lint,fix,review"
```

**Phase 1: Issue Discovery**

- `scan`, `lint`, `analyze` modules identify issues and store them in the database
- Issues include severity, location, and detailed AI analysis

**Phase 2: Issue Resolution & Review**

- `fix` module loads stored issues, deduplicates them, and generates code fixes
- `review` module creates comprehensive MR with metadata and metrics

## Module Deep Dive

### Scan Module: Security and Quality Scanning

Uses Semgrep to find security vulnerabilities and code quality issues. Automatically fixes simple issues when `autofix: true`, records complex issues for later fixing.

**Configuration:**

```yaml
modules:
  scan:
    enabled: true
    autofix: true
    rulesets:
      - "p/security-audit"    # Security vulnerabilities
      - "p/typescript"        # Language-specific rules
      - "p/owasp-top-ten"     # OWASP Top 10 risks
```

### Test Module: AI Test Generation and Coverage Improvement

Improves test coverage by generating comprehensive test suites. Maps test files to source files, analyzes missing coverage, and generates new tests using AI through multiple improvement iterations.

**How it works:**

1. Discovers existing test files and maps them to source files
2. AI selects relevant context files for analysis
3. Generates improvements through multiple attempts
4. AI selects the best overall test suite from all attempts

**Configuration:**

```yaml
modules:
  test:
    enabled: true
    test_directory: "tests"
    test_command: "pnpm test:coverage"
    coverage:
      desired: 80
      max_iterations: 5
```

### Lint Module: Code Style Analysis

Runs your existing linter and provides AI insights on code style issues. AI parses linter output, groups issues by file, and provides detailed analysis for each issue.

**Configuration:**

```yaml
modules:
  lint:
    enabled: true
    command: "pnpm lint"
```

### Analyze Module: Code Review and Complexity

AI-powered code review combined with cyclomatic complexity analysis using Lizard. Runs in two modes: diff analysis (changed files only) and full repository analysis.

**Configuration:**

```yaml
modules:
  analyze:
    enabled: true
    ccn_threshold: 15        # Complexity threshold
    complexity: true         # Enable Lizard analysis
```

### Fix Module: Automated Issue Resolution

Uses AI to automatically fix issues recorded by other modules. Loads all issues, deduplicates similar ones, prioritizes by severity, generates surgical code patches, and applies them safely using fuzzy matching.

**Multi-file Issue Handling:**
Coordinates fixes across multiple files for issues like API contract mismatches or shared interface changes.

**Configuration:**

```yaml
modules:
  fix:
    enabled: true
```

### Review Module: MR Generation and Metadata

Creates comprehensive merge requests with detailed metadata. Analyzes all changes, executes commands to gather metrics, and generates MR descriptions with context, categorized changes, metrics comparisons, and review guidance.

**Configuration:**

```yaml
modules:
  review:
    enabled: true
    commands:
      - command: "pnpm run test:coverage"
        description: "Run test coverage analysis"
```

### QA Module: Pre-deployment Quality Analysis

Provides quality analysis for merge requests targeting main branches. Triggered by `qa-agent` command, analyzes changes between source and target branches, and evaluates deployment readiness.

**Usage in Pipeline:**

```yaml
qa-analysis:
  stage: qa
  image: registry.rrfo.de/rrfoorg/devops/agents/agents:latest
  script:
    - qa-agent analyze --source-branch="$CI_MERGE_REQUEST_SOURCE_BRANCH_NAME" --target-branch="$CI_MERGE_REQUEST_TARGET_BRANCH_NAME"
  rules:
    - if: $CI_PIPELINE_SOURCE == "merge_request_event" && $CI_MERGE_REQUEST_TARGET_BRANCH_NAME == $CI_DEFAULT_BRANCH
```

## Understanding Analysis Reports

### Issue Severity Levels

- **Critical**: Security vulnerabilities, data corruption risks - immediate fix required
- **High**: Logic errors, potential runtime failures - should be fixed
- **Medium**: Code quality, maintainability issues - consider fixing
- **Low**: Style violations, minor improvements - optional

### Issue Types

- **Security**: Vulnerabilities, hardcoded secrets, injection risks
- **Logic**: Algorithm errors, incorrect conditions, edge cases
- **Performance**: Inefficient code, resource leaks, bottlenecks  
- **Complexity**: High cyclomatic complexity, deeply nested code
- **Architecture**: Design pattern violations, coupling issues
- **Testing**: Missing tests, inadequate coverage

## Working with Generated MRs

### Reviewing MR Content

Focus on these sections when reviewing generated MRs:

1. **Context Section**: Why changes were made
2. **Technical Approach**: How AI solved the problems
3. **Change Categories**: Types of improvements (security, tests, etc.)
4. **Metrics**: Quantified improvements (coverage, complexity, etc.)
5. **Review Guidance**: What to focus on during review

### Common Scenarios

**Scenario 1: All Changes Look Good**
Simply review and merge the MR through GitLab UI.

**Scenario 2: Some Changes Need Adjustment**

```bash
git checkout refactor-branch-name
# Make adjustments
git add . && git commit -m "Adjust AI suggestions"
git push origin refactor-branch-name
```

**Scenario 3: Reject Specific Changes**
Cherry-pick only the changes you want or manually apply specific improvements.

## Customization and Configuration

### Adjusting AI Behavior

**Model Selection for Different Tasks:**

```yaml
project:
  model: "openrouter/anthropic/claude-sonnet-4"  # Default

modules:
  analyze:
    model: "openrouter/anthropic/claude-sonnet-4"    # Complex analysis (Always preferred)
  lint:
    model: "openrouter/anthropic/claude-haiku-3"     # Simple tasks
```

**Task-specific Instructions:**

```yaml
modules:
  test:
    additional_instructions: |
      Focus on edge cases and error conditions.
      Mock external dependencies appropriately.
      
  fix:
    additional_instructions: |
      Prioritize security vulnerabilities first.
      Preserve existing API contracts.
      Keep changes minimal and surgical.
```

### Module Combinations

Run specific module combinations for different scenarios:

```bash
# Security-focused analysis
refactor.sh . "scan,fix"

# Test coverage improvement only
refactor.sh . "test"

# Code quality review
refactor.sh . "analyze,lint,fix"

# Full analysis with MR creation
refactor.sh . "scan,analyze,test,lint,fix,review"
```

### Managing False Positives

Adjust configuration if AI consistently flags code that shouldn't be changed:

```yaml
modules:
  analyze:
    additional_instructions: |
      Ignore these patterns:
      - Legacy API endpoints (maintain compatibility)
      - Test helper functions with high complexity
      - Configuration files with repetitive patterns
```

## Advanced Usage Patterns

### Custom Command Integration

Add custom commands to gather project-specific metrics:

```yaml
modules:
  qa:
    commands:
      - command: "pnpm run bundle:analyze"
        description: "Analyze bundle size"
      - command: "docker build . --dry-run"
        description: "Verify Docker build"
```

### Environment-specific Configuration

```yaml
modules:
  scan:
    rulesets: 
      - "p/security-audit"
      - "p/owasp-top-ten"
      - "p/secrets"
  analyze:
    ccn_threshold: 10  # Stricter for production code
```

## Team Collaboration

### Code Review Process

**Best Practices for Reviewers:**

- Review AI reasoning in MR descriptions
- Validate that business logic wasn't changed incorrectly
- Check that changes don't break downstream services
- Test critical paths manually

**Review Checklist:**

- AI reasoning makes sense for each change
- No breaking changes to public APIs
- Security improvements are valid
- Test coverage improvements are meaningful

## Workflow Examples

### Feature Development

1. Developer creates feature branch and pushes code
2. Pipeline automatically runs analysis modules
3. AI creates MR with improvements
4. Developer reviews and merges improvement MR
5. Developer merges original feature

### Legacy Code Improvement

```bash
# Focus on specific legacy module
cd legacy/payment-processor
# Run security-focused analysis via pipeline with PROJECT_PATH set
```

### Pre-release Quality Check

Run comprehensive analysis on release branches using full module set before major releases.

## Troubleshooting

### Performance Issues

For slow analysis, use faster models for non-critical modules:

```yaml
modules:
  lint:
    model: "openrouter/anthropic/claude-haiku-3"
  scan:
    model: "openrouter/anthropic/claude-haiku-3"
```

For large codebases, focus on critical areas:

```yaml
project:
  source_directories: ["src/core", "src/api"]  # Focus on critical areas
  exclude_directories: ["src/legacy", "src/experimental"]
```

### Quality Issues

Too many false positives:

```yaml
modules:
  analyze:
    additional_instructions: |
      Be more conservative - only flag issues that would cause runtime failures.
```

Missing important issues:

```yaml
modules:
  analyze:
    additional_instructions: |
      Be more thorough - check for edge cases and security vulnerabilities.
```

## Best Practices

**For Development Teams:**

- Start with conservative module selection (`scan,analyze,lint`)
- Always review AI-generated changes before merging
- Customize configuration based on continuous feedback

**For Project Configuration:**

- Adjust complexity thresholds based on project maturity
- Provide context about your architecture in additional instructions
- Enable modules that provide value for your specific workflow
- Before using test module, create inital test cases such that test suite is working with some initial coverage

**For Code Quality:**

- Use test module to improve coverage systematically
- Apply fixes gradually rather than all at once
