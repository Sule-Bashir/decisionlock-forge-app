# DecisionLock Privacy Policy

**Effective date:** November 29, 2026

## 1. Overview

DecisionLock is an Atlassian Forge application that supports project decision governance and Jira issue analysis.

This policy explains the information processed by DecisionLock.

## 2. Information processed

DecisionLock may process and store:

- Jira user display names and account IDs for decision approval and retirement audit records.
- Jira project keys associated with decisions.
- Decision titles, rationales, requirements, statuses and audit history.
- Timestamps associated with decision lifecycle events.

When an issue is analyzed, DecisionLock accesses relevant Jira issue information, including summaries, descriptions and labels.

## 3. Purpose of processing

Information is processed to:

- Maintain project decision records.
- Record decision approval and retirement history.
- Compare Jira issues against approved project requirements.
- Generate evidence classifications and risk analysis.

## 4. Storage and infrastructure

DecisionLock uses Atlassian Forge platform services, including Forge Key-Value Store (KVS), for application data.

Jira information is accessed through Atlassian Forge APIs and the permissions granted during installation.

## 5. Rovo and MCP processing

When DecisionLock is used through the DecisionLock Reviewer agent or its MCP tool, relevant Jira issue information is retrieved through Atlassian Forge APIs using the authenticated user's access. The issue is analyzed against approved project decisions. The resulting issue summary, risk assessment, evidence indicators and decision-analysis findings are returned to the calling Rovo or MCP service.

This information may therefore be processed by Atlassian Rovo or an MCP client as part of a user-requested analysis. DecisionLock's analysis action does not independently send issue information to an unrelated external API.

## 6. Data sharing

DecisionLock does not operate an independent advertising or data-broker service. Information is processed within the application and Atlassian platform services to provide its functionality.

## 6. Data retention

Decision records and associated audit information remain stored while retained by the application. Retiring a decision changes its status; it does not automatically delete its history.

## 7. Security

DecisionLock uses Atlassian Forge platform security and declared application permissions. No internet-connected service can guarantee absolute security.

## 8. Your choices and questions

Access to Jira information is governed by the permissions and access controls of the connected Atlassian site.

For privacy questions or requests concerning DecisionLock data, contact the project maintainer through:

https://github.com/Sule-Bashir/decisionlock-forge-app/issues

## 9. Policy changes

This policy may be updated when the application's functionality or data practices change.
