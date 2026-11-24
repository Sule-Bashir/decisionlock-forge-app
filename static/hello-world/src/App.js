import React, { useCallback, useEffect, useState } from 'react';
import { events, invoke } from '@forge/bridge';
import DecisionRegistry from './DecisionRegistry';
import ProjectAnalysis from './ProjectAnalysis';

function App() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const analyzeIssue = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const result = await invoke('analyzeIssue');
      setData(result);
    } catch (err) {
      setError(err.message || 'Unable to analyze this Jira issue.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    analyzeIssue();

    let subscription;

    events.on('JIRA_ISSUE_CHANGED', () => {
      analyzeIssue();
    }).then((result) => {
      subscription = result;
    });

    return () => {
      if (subscription) {
        subscription.unsubscribe();
      }
    };
  }, [analyzeIssue]);

  const risk = data?.risk;

  const colors = {
    LOW: '#16803c',
    MODERATE: '#b7791f',
    HIGH: '#c05621',
    CRITICAL: '#c53030',
  };

  return (
    <div style={{
      padding: 24,
      fontFamily: 'Arial, sans-serif',
      color: '#172b4d',
      maxWidth: 700,
    }}>
      <h2 style={{ marginBottom: 4 }}>DecisionLock</h2>
      <p style={{ color: '#626f86', marginTop: 0 }}>
        Jira decision and change-control analysis
      </p>

            {loading && !data && (
        <p style={{ color: '#626f86' }}>Analyzing Jira issue...</p>
      )}

      {error && (
        <div style={{ marginTop: 16 }}>
          <h3>Issue analysis unavailable</h3>
          <p>{error}</p>
          <button onClick={analyzeIssue} disabled={loading}>
            Retry issue analysis
          </button>
        </div>
      )}

      {data && (
        <>
<div style={{
        background: '#f4f5f7',
        borderRadius: 8,
        padding: 16,
        marginTop: 20,
      }}>
        <strong>{data.issueKey}</strong>
        <h3>{data.summary}</h3>
        <p>
          {data.issueType} · {data.status}
        </p>
      </div>

      <div style={{
        border: '1px solid #dfe1e6',
        borderRadius: 8,
        padding: 20,
        marginTop: 20,
      }}>
        <p style={{ marginTop: 0 }}>Decision risk score</p>

        <div style={{
          fontSize: 42,
          fontWeight: 'bold',
          color: colors[risk.level],
        }}>
          {risk.score}/100
        </div>

        <strong style={{ color: colors[risk.level] }}>
          {risk.level}
        </strong>

        <p>
          Recommended action: {risk.action.replace(/_/g, ' ')}
        </p>
      </div>

      <h3>Risk factors</h3>

      {risk.factors.length === 0 ? (
        <p>No risk factors detected by the current checks.</p>
      ) : (
        risk.factors.map((factor, index) => (
          <div key={index} style={{
            padding: 12,
            marginBottom: 8,
            background: '#fff7e6',
            borderRadius: 6,
          }}>
            <strong>{factor.name}</strong>
            <span style={{ float: 'right' }}>
              +{factor.points}
            </span>
          </div>
        ))
      )}

      <h3>Evidence checks</h3>

      <p>
        Acceptance criteria:
        {' '}
        {data.evidence.acceptanceCriteriaFound ? 'Found' : 'Not detected'}
      </p>

      <p>
        Description completeness:
        {' '}
        {data.evidence.supportingDescriptionFound ? 'Found' : 'Insufficient'}
      </p>

      <h3>Approved Decision Analysis</h3>

      {data.decisionAnalysis ? (
        <div style={{
          border: '1px solid #dfe1e6',
          borderRadius: 8,
          padding: 16,
          marginBottom: 20,
        }}>
          <p>
            Approved decisions checked:
            {' '}
            <strong>{data.decisionAnalysis.checkedDecisionCount}</strong>
          </p>

          <div style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 16,
            marginBottom: 16,
          }}>
            <span>
              <strong style={{ color: '#16803c' }}>
                {data.decisionAnalysis.satisfiedCount}
              </strong>
              {' '}Satisfied
            </span>

            <span>
              <strong style={{ color: '#c53030' }}>
                {data.decisionAnalysis.conflictCount}
              </strong>
              {' '}Conflicts
            </span>

            <span>
              <strong style={{ color: '#b7791f' }}>
                {data.decisionAnalysis.unverifiedCount}
              </strong>
              {' '}Unverified
            </span>
          </div>

          {data.decisionAnalysis.results.length === 0 ? (
            <p>No requirements found in approved decisions.</p>
          ) : (
            data.decisionAnalysis.results.map((result, index) => {
              const statusColors = {
                SATISFIED: '#16803c',
                CONFLICT: '#c53030',
                UNVERIFIED: '#b7791f',
              };

              return (
                <div key={`${result.decisionId}-${index}`} style={{
                  borderTop: '1px solid #dfe1e6',
                  padding: '12px 0',
                }}>
                  <strong>{result.decisionTitle}</strong>

                  <p style={{ margin: '6px 0' }}>
                    {result.requirement}
                  </p>

                  <strong style={{
                    color: statusColors[result.status] || '#626f86',
                  }}>
                    {result.status}
                  </strong>

                  <p style={{
                    marginBottom: 0,
                    color: '#626f86',
                    fontSize: 13,
                  }}>
                    {result.explanation}
                  </p>

                  {result.evidenceText && (
                    <div style={{
                      marginTop: 10,
                      padding: 10,
                      background: '#f4f5f7',
                      borderLeft: `3px solid ${
                        result.status === 'CONFLICT'
                          ? '#c53030'
                          : '#16803c'
                      }`,
                      borderRadius: 4,
                    }}>
                      <strong style={{ fontSize: 12 }}>
                        {result.status === 'CONFLICT'
                          ? 'Conflict evidence'
                          : 'Supporting evidence'}
                      </strong>
                      <p style={{
                        margin: '6px 0 0',
                        fontSize: 13,
                        whiteSpace: 'pre-wrap',
                      }}>
                        {result.evidenceText}
                      </p>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      ) : (
        <p>Decision analysis data is not available. Refresh the analysis.</p>
      )}



      <h3>Issue labels</h3>
      <p>{data.labels.length ? data.labels.join(', ') : 'No labels'}</p>

      <button onClick={analyzeIssue} disabled={loading}>
        {loading ? 'Analyzing...' : 'Refresh analysis'}
      </button>
        </>
      )}

      <DecisionRegistry />
      <ProjectAnalysis />



    </div>
  );
}

export default App;
