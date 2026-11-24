import React, { useState } from 'react';
import { invoke } from '@forge/bridge';

function ProjectAnalysis() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const analyzeProject = async () => {
    setLoading(true);
    setError('');

    try {
      const result = await invoke('analyzeProject');
      setData(result);
    } catch (err) {
      setError(err.message || 'Unable to analyze this Jira project.');
    } finally {
      setLoading(false);
    }
  };

  const metricStyle = {
    border: '1px solid #dfe1e6',
    borderRadius: 8,
    padding: 14,
    flex: '1 1 120px',
    minWidth: 100,
  };

  return (
    <section style={{ marginTop: 32 }}>
      <h2>Project-Wide Decision Analysis</h2>

      <p style={{ color: '#626f86', fontSize: 13 }}>
        Check Jira issues against approved project decisions to identify
        conflicts and requirements that need further evidence.
      </p>

      <button
        type="button"
        onClick={analyzeProject}
        disabled={loading}
        style={{
          padding: '10px 16px',
          background: '#0052cc',
          color: '#fff',
          border: 0,
          borderRadius: 5,
          cursor: loading ? 'wait' : 'pointer',
        }}
      >
        {loading ? 'Scanning project...' : 'Analyze entire project'}
      </button>

      {error && (
        <p style={{ color: '#c53030', marginTop: 12 }}>
          {error}
        </p>
      )}

      {data && (
        <div style={{ marginTop: 20 }}>
          <div style={{
            background: '#f4f5f7',
            borderRadius: 8,
            padding: 14,
            marginBottom: 16,
          }}>
            <strong>Project: {data.projectKey}</strong>
            <p style={{ marginBottom: 0, fontSize: 13 }}>
              {data.scannedIssueCount} issues scanned ·
              {' '}{data.approvedDecisionCount} approved decisions checked
            </p>
          </div>

          <div style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 10,
          }}>
            <div style={metricStyle}>
              <strong style={{ fontSize: 26 }}>
                {data.scannedIssueCount}
              </strong>
              <p style={{ margin: '4px 0 0', fontSize: 12 }}>
                Issues scanned
              </p>
            </div>

            <div style={metricStyle}>
              <strong style={{ fontSize: 26, color: '#c53030' }}>
                {data.conflictIssueCount}
              </strong>
              <p style={{ margin: '4px 0 0', fontSize: 12 }}>
                Issues with conflicts
              </p>
            </div>

            <div style={metricStyle}>
              <strong style={{ fontSize: 26, color: '#b7791f' }}>
                {data.unverifiedIssueCount}
              </strong>
              <p style={{ margin: '4px 0 0', fontSize: 12 }}>
                Issues needing evidence
              </p>
            </div>

            <div style={metricStyle}>
              <strong style={{ fontSize: 26, color: '#16803c' }}>
                {data.satisfiedCount}
              </strong>
              <p style={{ margin: '4px 0 0', fontSize: 12 }}>
                Satisfied requirements
              </p>
            </div>
          </div>

          {data.truncated && (
            <div style={{
              marginTop: 16,
              padding: 12,
              background: '#fff7e6',
              borderLeft: '3px solid #b7791f',
              borderRadius: 4,
            }}>
              <strong>Scan limit reached</strong>
              <p style={{ marginBottom: 0, fontSize: 13 }}>
                Only the first {data.scanLimit} issues were analyzed.
                Additional project issues may remain unscanned.
              </p>
            </div>
          )}

          {!data.truncated && (
            <p style={{ color: '#16803c', fontSize: 13 }}>
              Project scan completed for all issues returned by Jira
              that your account can access.
            </p>
          )}

          <h3>Issues requiring attention</h3>

          {data.findings.length === 0 ? (
            <p style={{ color: '#626f86' }}>
              No conflicts or unverified requirements were detected
              in the scanned issues.
            </p>
          ) : (
            data.findings.map(issue => (
              <article
                key={issue.key}
                style={{
                  border: '1px solid #dfe1e6',
                  borderRadius: 8,
                  padding: 14,
                  marginBottom: 12,
                }}
              >
                <strong>{issue.key}: {issue.summary}</strong>

                <p style={{ fontSize: 12, color: '#626f86' }}>
                  {issue.issueType} · {issue.status}
                </p>

                <div style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: 12,
                  fontSize: 13,
                }}>
                  {issue.conflictCount > 0 && (
                    <strong style={{ color: '#c53030' }}>
                      {issue.conflictCount} conflicts
                    </strong>
                  )}

                  {issue.unverifiedCount > 0 && (
                    <strong style={{ color: '#b7791f' }}>
                      {issue.unverifiedCount} unverified
                    </strong>
                  )}
                </div>

                {issue.results.map((result, index) => (
                  <div
                    key={`${result.decisionId}-${index}`}
                    style={{
                      borderTop: '1px solid #dfe1e6',
                      marginTop: 10,
                      paddingTop: 10,
                    }}
                  >
                    <strong>{result.decisionTitle}</strong>
                    <p style={{ fontSize: 13 }}>
                      {result.requirement}
                    </p>
                    <strong style={{
                      color: result.status === 'CONFLICT'
                        ? '#c53030'
                        : '#b7791f',
                      fontSize: 12,
                    }}>
                      {result.status}
                    </strong>
                    <p style={{
                      color: '#626f86',
                      fontSize: 12,
                    }}>
                      {result.explanation}
                    </p>
                    {result.evidenceText && (
                      <blockquote style={{
                        margin: 0,
                        padding: 10,
                        background: '#f4f5f7',
                        fontSize: 12,
                      }}>
                        {result.evidenceText}
                      </blockquote>
                    )}
                  </div>
                ))}
              </article>
            ))
          )}
        </div>
      )}
    </section>
  );
}

export default ProjectAnalysis;
