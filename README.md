# DecisionLock Forge

Decision governance, requirement validation, and risk analysis for Jira — powered by Atlassian Forge, Rovo, and MCP.

[![Atlassian Forge](https://img.shields.io/badge/Atlassian-Forge-0052CC?logo=atlassian)](https://developer.atlassian.com/platform/forge/)
[![Jira](https://img.shields.io/badge/Platform-Jira-0052CC?logo=jira)](https://www.atlassian.com/software/jira)
[![Rovo](https://img.shields.io/badge/Integration-Rovo-6554C0)](https://www.atlassian.com/software/rovo)
[![MCP](https://img.shields.io/badge/Protocol-MCP-333333)](https://modelcontextprotocol.io/)
[![Runtime](https://img.shields.io/badge/Runtime-Node.js%2024-339933?logo=node.js)](https://nodejs.org/)

DecisionLock Forge is an Atlassian Forge application that brings structured decision governance into Jira.

It helps teams evaluate Jira issues against previously approved project decisions, identify contradictory requirements, detect missing acceptance criteria, measure evidence completeness, and calculate a consistent risk recommendation.

DecisionLock also exposes its analysis capability through an Atlassian Rovo agent and a Model Context Protocol (MCP) tool, allowing compatible AI clients to request the same structured analysis.

The goal is simple:

Make important project decisions traceable, measurable, and reviewable before implementation proceeds.

---

## Table of Contents

- [The Problem](#the-problem)
- [The Solution](#the-solution)
- [Key Features](#key-features)
- [How DecisionLock Works](#how-decisionlock-works)
- [Risk Scoring Model](#risk-scoring-model)
- [Decision Governance](#decision-governance)
- [Evidence and Requirement Analysis](#evidence-and-requirement-analysis)
- [Architecture](#architecture)
- [Rovo and MCP Integration](#rovo-and-mcp-integration)
- [Example Analysis](#example-analysis)
- [Technology Stack](#technology-stack)
- [Project Structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Installation and Setup](#installation-and-setup)
- [Development and Testing](#development-and-testing)
- [Deployment](#deployment)
- [Permissions and Security](#permissions-and-security)
- [Current Limitations](#current-limitations)
- [Roadmap](#roadmap)
- [Contributing](#contributing)
- [License](#license)

---

## The Problem

Teams make important decisions throughout the software development lifecycle.

Examples include:

- Which requirements must a feature satisfy?
- Which product behaviors have already been approved?
- Does a new Jira issue contradict an existing decision?
- Does a story contain sufficient acceptance criteria?
- Is there enough supporting evidence to justify implementation?
- Should a potentially conflicting change receive human review?

These decisions are frequently scattered across Jira descriptions, project discussions, documentation, and individual team knowledge.

As a result, teams can encounter:

- Requirements that contradict previously approved decisions.
- Stories with incomplete or placeholder acceptance criteria.
- Implementation work without sufficient supporting evidence.
- Repeated discussions about decisions that were already approved.
- Changes that proceed without appropriate human review.

Traditional issue tracking records work. DecisionLock adds a decision-governance layer to help evaluate whether that work remains consistent with approved requirements.

## The Solution

DecisionLock connects Jira issues to a structured registry of project decisions.

It evaluates issue content against approved decisions and produces a deterministic analysis containing:

1. Decision and requirement checks.
2. Evidence classification.
3. Conflict detection.
4. Acceptance criteria validation.
5. Evidence completeness assessment.
6. Weighted risk scoring.
7. A recommended action.

The analysis is available through the Jira issue panel and through the registered Rovo/MCP integration.

DecisionLock is designed to support human judgment, not replace it.

---

## Key Features

### 1. Project decision registry

Create and maintain structured project decisions containing:

- Decision title.
- Rationale.
- Requirements.
- Project association.
- Approval status.
- Creation and update timestamps.
- Decision history.

Decisions follow a lifecycle:

| Status | Meaning |
|---|---|
| DRAFT | Decision created but not approved |
| APPROVED | Decision available for governance analysis |
| RETIRED | Decision no longer active |

Only approved decisions are intended to participate in the approved-decision analysis.

### 2. Requirement conflict detection

DecisionLock compares Jira issue content with requirements from approved decisions.

It identifies evidence that explicitly contradicts an approved requirement.

For example:

Approved requirement:

-Each product search result must display the product name.

Conflicting Jira issue:

-Product search results must not display the product name.

DecisionLock identifies the contradiction and classifies the requirement as `CONFLICT`.

### 3. Requirement evidence classification

Each analyzed requirement receives one of three classifications:

| Classification | Meaning |
|---|---|
| SATISFIED | Matching textual evidence was identified |
| CONFLICT | Explicit contradictory evidence was identified |
| UNVERIFIED | Sufficient matching evidence was not identified |

The analysis includes the relevant evidence text and an explanation for each result.

### 4. Acceptance criteria validation

DecisionLock checks whether a Jira issue contains recognizable acceptance criteria.

It supports structured acceptance criteria and complete Given/When/Then patterns.

It also rejects placeholder content such as:

- TBD
- TODO
- N/A
- None

A placeholder heading does not count as meaningful acceptance criteria.

### 5. Supporting evidence assessment

The engine checks whether an issue contains supporting descriptive content.

It uses description completeness and requirement evidence to identify issues that need additional clarification.

### 6. Weighted risk scoring

DecisionLock calculates a risk score based on identified risk factors.

The score is converted into a risk level and recommended action.

### 7. Jira integration

DecisionLock runs within Atlassian Forge and analyzes Jira issues using Jira's APIs.

### 8. Atlassian Rovo integration

A DecisionLock Rovo agent can request authoritative issue analysis through the registered Forge action.

### 9.MCP integration

DecisionLock exposes an MCP-compatible read-only tool:

`analyze-issue-for-rovo`

Compatible MCP clients can request issue analysis and receive structured results.

---

## How DecisionLock Works

The analysis follows a consistent pipeline:

```text
                  Jira Issue
                      |
                      v
             Retrieve Issue Data
                      |
                      v
          Extract Summary and Description
                      |
                      v
            Validate Acceptance Criteria
                      |
                      v
          Retrieve Project Decision Records
                      |
                      v
             Select Approved Decisions
                      |
                      v
          Compare Requirements with Evidence
                      |
             +--------+--------+
             |        |        |
             v        v        v
          SATISFIED CONFLICT UNVERIFIED
             |        |        |
             +--------+--------+
                      |
                      v
              Calculate Risk Score
                      |
                      v
               Determine Risk Level
                      |
                      v
             Generate Recommendation
                      |
             +--------+--------+
             |        |        |
             v        v        v
            Jira     Rovo      MCP
            Panel    Agent     Client
```

The same underlying analysis engine is used to generate the structured results.

This helps keep the Jira and MCP analysis paths consistent.

---

## Risk Scoring Model

DecisionLock uses weighted risk factors.

| Risk factor | Weight |
|---|---:|
| Approved decision conflict | +40 |
| Requirement violation | +25 |
| Missing acceptance criteria | +20 |
| Insufficient supporting evidence | +15 |

The total score is capped at 100.

### Risk levels and recommended actions

| Score | Risk level | Recommended action |
|---|---|---|
| 0–24 | LOW | PROCEED |
| 25–49 | MODERATE | REVIEW_RECOMMENDED |
| 50–74 | HIGH | REQUIRE_HUMAN_APPROVAL |
| 75–100 | CRITICAL | BLOCK_PENDING_HUMAN_REVIEW |

Thresholds are inclusive.

### Example calculations

LOW

All requirements have matching evidence and acceptance criteria are present.

`0/100 — PROCEED`

MODERATE

Missing acceptance criteria (+20) and insufficient evidence (+15).

`35/100 — REVIEW_RECOMMENDED`

HIGH

An approved decision conflict (+40) and insufficient evidence (+15).

`55/100 — REQUIRE_HUMAN_APPROVAL`

CRITICAL

A conflict (+40), missing acceptance criteria (+20), and insufficient evidence (+15).

`75/100 — BLOCK_PENDING_HUMAN_REVIEW`

These actions are governance recommendations returned by the engine. They do not, by themselves, enforce Jira workflow restrictions.

---

## Decision Governance

DecisionLock stores structured decision records in Forge KVS.

A decision contains:

- Unique identifier.
- Title.
- Rationale.
- Requirement list.
- Project key.
- Status.
- Creation timestamp.
- Last update timestamp.
- Approval information.
- Audit history.

The registry supports decision creation, retrieval, listing, approval, and retirement.

Decision records are associated with Jira projects so that analysis can retrieve the relevant project decisions.

The application uses the storage prefix:

`decisionlock:decision:`

This allows decision records to be retrieved and filtered by project.

---

## Evidence and Requirement Analysis

DecisionLock evaluates requirements using the available Jira issue text.

The analysis considers:

- Issue summary.
- Issue description.
- Issue labels.

For each approved requirement, it attempts to identify matching evidence and explicit contradictory language.

Example structured result:

```json
{
  "requirement": "Each product search result must display the product name.",
  "status": "CONFLICT",
  "evidenceText": "The search results do not display the product name.",
  "explanation": "The issue explicitly contradicts the requirement."
}
```

An important distinction:

`SATISFIED` means matching textual evidence was found. It does not independently prove that the feature has been implemented or tested successfully.

Likewise, `UNVERIFIED` means the available issue content did not provide sufficient evidence. It does not automatically mean the requirement has been violated.

---

## Architecture

DecisionLock is built on Atlassian Forge.

### Main components

| Component | Responsibility |
|---|---|
| Jira Issue Panel | Presents issue-level DecisionLock analysis |
| Forge Resolver | Handles Jira panel operations |
| Decision Registry | Stores and retrieves project decisions |
| Risk Engine | Calculates risk scores and recommendations |
| Decision Checker | Evaluates requirements and conflicts |
| Acceptance Criteria Engine | Detects meaningful acceptance criteria |
| Rovo Action | Exposes issue analysis to the Rovo agent |
| MCP Module | Publishes the analysis tool to MCP-compatible clients |
| Forge KVS | Persists decision records |

### Analysis modules

The main engine components are organized under:

`src/engine/`

Important modules include:

- `risk-engine.js`
- `decision-checker.js`
- `acceptance-criteria.js`

The decision registry is located at:

`src/decisions/registry.js`

The Rovo analysis handler is located at:

`src/rovo-actions.js`

### Platform architecture

```text
                Atlassian Cloud
                       |
              +--------+--------+
              |                 |
              v                 v
          Jira Issue         Rovo Agent
              |                 |
              v                 v
         Forge Resolver     Forge Action
              |                 |
              +--------+--------+
                       |
                       v
              DecisionLock Engine
                       |
          +------------+------------+
          |            |            |
          v            v            v
       Decision     Acceptance    Risk
       Checker      Criteria      Engine
          |            |            |
          +------------+------------+
                       |
                       v
                  Forge KVS
                       |
                       v
              Structured Analysis
                       ^
                       |
                 MCP Interface
                       ^
                       |
               MCP-compatible client
```

---

## Rovo and MCP Integration

DecisionLock integrates with Atlassian's Rovo and the Model Context Protocol.

### Rovo agent

Agent key:

`decisionlock-reviewer`

The Rovo agent uses the registered analysis action to retrieve authoritative DecisionLock results.

### MCP server

MCP module key:

`decisionlock-mcp`

### MCP tool

Tool name:

`analyze-issue-for-rovo`

Description:

Retrieve a Jira issue and evaluate its requirements against approved DecisionLock decisions. Returns deterministic evidence, conflicts, and risk analysis.

### Tool input

The tool accepts an optional Jira issue key.

Example:

```json
{
  "issueKey": "MSD-25"
}
```

If no key is supplied, the handler can attempt to use the current Jira issue context.

### Tool output

The tool returns structured JSON containing:

- Issue key.
- Project key.
- Summary.
- Issue type.
- Status.
- Risk score.
- Risk level.
- Recommended action.
- Evidence checks.
- Decision analysis.
- Requirement results.

### MCP characteristics

The registered tool is:

- Read-only.
- Idempotent.
- Designed for issue analysis.
- Structured for compatible MCP clients.

The tool retrieves and analyzes information; it does not create or modify Jira issues.

### Enabling MCP access

For the Forge app to expose its tools to MCP-compatible applications:

1. Open Atlassian Administration.
2. Select the relevant Jira site.
3. Open Connected Apps.
4. Select DecisionLock Forge.
5. Locate the MCP-compatible tools setting.
6. Enable **Expose tools to MCP-compatible apps**.

An authorized MCP client can then connect to the app's Atlassian MCP endpoint.

---

## Example Analysis

The following examples are based on verified DecisionLock production test scenarios.

### Example 1: Complete evidence

Issue:MSD-19

Scenario:Product search results contain the required name and price evidence, along with acceptance criteria.

Result:

```json
{
  "risk": {
    "score": 0,
    "level": "LOW",
    "action": "PROCEED"
  },
  "decisionAnalysis": {
    "checkedDecisionCount": 1,
    "totalRequirements": 3,
    "conflictCount": 0,
    "unverifiedCount": 0,
    "satisfiedCount": 3
  }
}
```

### Example 2: Missing acceptance criteria

Issue:MSD-23

Result:

```json
{
  "risk": {
    "score": 35,
    "level": "MODERATE",
    "action": "REVIEW_RECOMMENDED"
  },
  "evidence": {
    "acceptanceCriteriaFound": false
  },
  "decisionAnalysis": {
    "conflictCount": 0,
    "unverifiedCount": 3
  }
}
```

### Example 3: Approved decision conflict

Issue:MSD-20

Result:

```json
{
  "risk": {
    "score": 55,
    "level": "HIGH",
    "action": "REQUIRE_HUMAN_APPROVAL"
  },
  "decisionAnalysis": {
    "conflictCount": 1,
    "unverifiedCount": 2,
    "hasConflict": true
  }
}
```

### Example 4: Critical escalation

Issue:MSD-25

Result:

```json
{
  "risk": {
    "score": 75,
    "level": "CRITICAL",
    "action": "BLOCK_PENDING_HUMAN_REVIEW"
  },
  "decisionAnalysis": {
    "conflictCount": 1,
    "unverifiedCount": 2,
    "hasConflict": true
  }
}
```

### Verified risk test matrix

| Jira issue | Expected score | Risk level | Result |
|---|---:|---|---|
| MSD-19 | 0 | LOW | PASS |
| MSD-23 | 35 | MODERATE | PASS |
| MSD-20 | 55 | HIGH | PASS |
| MSD-25 | 75 | CRITICAL | PASS |

These scenarios were successfully executed through the production MCP Inspector integration.

---

## Technology Stack

| Technology | Purpose |
|---|---|
| JavaScript | Application implementation |
| Node.js 24 | Forge runtime |
| Atlassian Forge | Serverless application platform |
| Jira REST API | Jira issue retrieval |
| Forge KVS | Persistent decision storage |
| Atlassian Rovo | AI-assisted agent integration |
| Model Context Protocol | External tool interoperability |
| MCP Inspector | MCP connection and tool testing |
| Node.js Test Runner | Automated tests |

---

## Project Structure

```text
decisionlock-forge-app/
│
├── src/
│   ├── decisions/
│   │   └── registry.js
│   │
│   ├── engine/
│   │   ├── risk-engine.js
│   │   ├── decision-checker.js
│   │   └── acceptance-criteria.js
│   │
│   ├── index.js
│   └── rovo-actions.js
│
├── static/
│   └── hello-world/
│
├── test/
│   └── acceptance-criteria.test.js
│
├── manifest.yml
├── package.json
├── package-lock.json
├── README.md
├── PRIVACY.md
└── TERMS.md
```

Additional test files and supporting modules may be present in the repository.

---

## Prerequisites

Before installing DecisionLock, make sure you have:

- Node.js 24 or a Forge-supported Node.js version.
- npm.
- An Atlassian account.
- Access to an Atlassian Jira site.
- Atlassian Forge CLI.
- Permission to install Forge applications on the target site.

Official documentation:

- [Atlassian Forge documentation](https://developer.atlassian.com/platform/forge/)
- [Forge CLI documentation](https://developer.atlassian.com/platform/forge/cli-reference/)
- [Jira Cloud REST API](https://developer.atlassian.com/cloud/jira/platform/rest/v3/intro/)
- [Atlassian Rovo documentation](https://developer.atlassian.com/platform/forge/manifest-reference/modules/rovo/)
- [Model Context Protocol](https://modelcontextprotocol.io/)

---

## Installation and Setup

### 1. Clone the repository

```bash
git clone https://github.com/Sule-Bashir/decisionlock-forge-app.git

cd decisionlock-forge-app
```

### 2. Install dependencies

```bash
npm install
```

### 3. Install Forge CLI

```bash
npm install -g @forge/cli
```

### 4. Authenticate with Atlassian

Authenticate the Forge CLI using an Atlassian account that has access to the target development site.

Verify the session:

```bash
forge whoami
```

### 5. Review the application manifest

Inspect:

```bash
cat manifest.yml
```

Confirm the configured modules, functions, permissions, and runtime.

### 6. Validate the application

```bash
forge lint
```

### 7. Run automated tests

```bash
node --test test/*.test.js
```

### 8. Deploy to development

```bash
forge deploy -e development
```

### 9. Install on a Jira site

```bash
forge install --site your-site.atlassian.net --product jira -e development
```

Replace the example hostname with your Jira site.

Follow any installation and permission approval prompts.

---

## Development and Testing

DecisionLock includes automated tests for core analysis functionality.

Run the test suite:

```bash
node --test test/*.test.js
```

Validate the Forge application:

```bash
forge lint
```

### Recommended manual test scenarios

Test the following conditions before releasing changes:

1. A Jira issue with complete acceptance criteria.
2. An issue with missing acceptance criteria.
3. An issue containing placeholder acceptance criteria.
4. An issue with complete supporting evidence.
5. An issue with vague or incomplete evidence.
6. An issue contradicting an approved decision.
7. An issue with multiple unverified requirements.
8. An issue producing a CRITICAL risk recommendation.

### MCP testing

The MCP Inspector can be launched using:

```bash
npx @modelcontextprotocol/inspector
```

Use the configured DecisionLock Atlassian MCP endpoint.

Select:

`analyze-issue-for-rovo`

Example input:

```json
{
  "issueKey": "MSD-25"
}
```

Verify the returned structured output, risk calculation, and requirement classifications.

---

## Deployment

Forge deployments are environment-specific.

Deploy to development:

```bash
forge deploy -e development
```

Deploy to production:

```bash
forge deploy -e production
```

Install the application on a site:

```bash
forge install --site your-site.atlassian.net --product jira -e production
```

For an application that is already installed, a new deployment updates the deployed application version without requiring a fresh installation in the normal update workflow.

Before production releases:

- Run automated tests.
- Run Forge lint.
- Review permission changes.
- Check the deployment output.
- Verify the installation.
- Test the Jira issue panel.
- Test the Rovo action.
- Test MCP tool discovery and execution.

Useful commands:

```bash
forge deploy list --verbose
forge install list
forge logs -e production -n 100
```

---

## Permissions and Security

DecisionLock uses Atlassian Forge's application environment and permission model.

The configured application scopes include:

- `read:jira-work`
- `read:jira-user`
- `storage:app`

These support Jira issue access, relevant user context, and application storage.

### Security design principles

- Decision analysis is read-only when invoked through the MCP tool.
- The MCP analysis action is designed to be idempotent.
- Decision records are stored using Forge KVS.
- Jira issue data is retrieved through the Forge API.
- The analysis tool does not create or update Jira issues.
- Human review remains part of the governance process.

Review [PRIVACY.md](PRIVACY.md) and [TERMS.md](TERMS.md) for the project's privacy and usage information.

---

## Current Limitations

DecisionLock is an evolving governance application.

The following limitations are important:

1. **Text-based evidence:** Requirement matching relies on available issue text and deterministic matching rules.
2. **No implementation verification:** A satisfied requirement indicates matching textual evidence, not proof that the software behavior exists.
3. **No automatic workflow blocking:** Risk recommendations do not independently prevent Jira transitions or deployments.
4. **Human oversight:** High-risk and critical findings require human interpretation and review.
5. **Project-scoped decisions:** Analysis depends on relevant decision records being maintained and approved.
6. **Acceptance criteria recognition:** The detection engine recognizes supported structured patterns; unusual formats may require refinement.
7. **No automatic decision approval:** The application does not treat an unreviewed decision as approved.

These limitations are deliberate areas for continued development rather than claims of capabilities the application does not currently provide.

---

## Roadmap

Potential future development areas include:

- Jira workflow enforcement for critical decisions.
- Configurable risk weights and thresholds.
- Richer evidence provenance and traceability.
- Decision versioning and supersession.
- Expanded requirement matching and semantic analysis.
- Project-level governance dashboards.
- Decision impact analysis across related Jira issues.
- Human approval workflows.
- Additional MCP-compatible tools.
- Improved reporting and audit capabilities.

---

## Contributing

Contributions, issue reports,and improvement suggestions are welcome.

Suggested contribution workflow:

1. Fork the repository.
2. Create a feature branch.
3. Implement the change.
4. Add or update automated tests.
5. Run the test suite.
6. Run Forge lint.
7. Submit a pull request describing the change.

Please include relevant test evidence for changes to risk scoring, requirement matching, decision storage, and Forge integration.

---

## Project Information

Project:DecisionLock Forge  
Platform:Atlassian Forge / Jira Cloud  
Integrations:Atlassian Rovo and Model Context Protocol  
Repository:[Sule-Bashir/decisionlock-forge-app](https://github.com/Sule-Bashir/decisionlock-forge-app)

---

## Final Note

DecisionLock is built around one principle:

An approved decision should not silently disappear when new work enters the development pipeline.

By connecting Jira issues to approved decisions, validating evidence, detecting contradictions,and recommending appropriate human review, DecisionLock helps teams preserve consistency between what they agreed to build and what they are actually planning to build.

Build with context. Ship with confidence.
