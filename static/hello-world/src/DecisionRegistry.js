import React, { useCallback, useEffect, useState } from 'react';
import { invoke } from '@forge/bridge';

function DecisionRegistry() {
  const [decisions, setDecisions] = useState([]);
  const [title, setTitle] = useState('');
  const [rationale, setRationale] = useState('');
  const [requirements, setRequirements] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadDecisions = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const result = await invoke('listDecisions');
      setDecisions(Array.isArray(result) ? result : []);
    } catch (err) {
      setError(err.message || 'Unable to load decisions.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDecisions();
  }, [loadDecisions]);

  const handleApprove = async (decisionId) => {
    setError('');
    setSuccess('');

    try {
      await invoke('approveDecision', { id: decisionId });
      setSuccess('Decision approved successfully.');
      await loadDecisions();
    } catch (err) {
      setError(err.message || 'Unable to approve decision.');
    }
  };

  const handleRetire = async (decisionId) => {
    setError('');
    setSuccess('');

    try {
      await invoke('retireDecision', { id: decisionId });
      setSuccess('Decision retired successfully.');
      await loadDecisions();
    } catch (err) {
      setError(err.message || 'Unable to retire decision.');
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');

    try {
      await invoke('createDecision', {
        title,
        rationale,
        requirements: requirements
          .split('\n')
          .map(item => item.trim())
          .filter(Boolean),
      });

      setTitle('');
      setRationale('');
      setRequirements('');
      setSuccess('Decision saved successfully as DRAFT.');
      await loadDecisions();
    } catch (err) {
      setError(err.message || 'Unable to save decision.');
    } finally {
      setSaving(false);
    }
  };

  const inputStyle = {
    width: '100%',
    boxSizing: 'border-box',
    padding: 10,
    border: '1px solid #dfe1e6',
    borderRadius: 5,
    marginTop: 6,
    marginBottom: 14,
    fontSize: 14,
  };

  return (
    <section style={{ marginTop: 28 }}>
      <h2>Approved Decision Registry</h2>

      <p style={{ color: '#626f86', fontSize: 13 }}>
        Record important project decisions and their requirements.
        New decisions are saved as drafts.
      </p>

      <form
        onSubmit={handleSubmit}
        style={{
          border: '1px solid #dfe1e6',
          borderRadius: 8,
          padding: 16,
          marginTop: 16,
        }}
      >
        <h3 style={{ marginTop: 0 }}>Create a decision</h3>

        <label>
          Decision title
          <input
            style={inputStyle}
            value={title}
            onChange={event => setTitle(event.target.value)}
            placeholder="e.g. Use PostgreSQL as the primary database"
            maxLength={200}
            required
          />
        </label>

        <label>
          Rationale
          <textarea
            style={{ ...inputStyle, minHeight: 90 }}
            value={rationale}
            onChange={event => setRationale(event.target.value)}
            placeholder="Explain why this decision was made..."
            maxLength={2000}
            required
          />
        </label>

        <label>
          Requirements (one per line)
          <textarea
            style={{ ...inputStyle, minHeight: 100 }}
            value={requirements}
            onChange={event => setRequirements(event.target.value)}
            placeholder={'Must support transactions\nMust provide database backups'}
          />
        </label>

        <button
          type="submit"
          disabled={saving}
          style={{
            padding: '10px 16px',
            background: '#0052cc',
            color: '#fff',
            border: 0,
            borderRadius: 5,
            cursor: saving ? 'wait' : 'pointer',
          }}
        >
          {saving ? 'Saving...' : 'Save decision'}
        </button>
      </form>

      {error && (
        <p style={{ color: '#c53030' }}>{error}</p>
      )}

      {success && (
        <p style={{ color: '#16803c' }}>{success}</p>
      )}

      <div style={{ marginTop: 24 }}>
        <h3>Saved decisions ({decisions.length})</h3>

        <button
          onClick={loadDecisions}
          disabled={loading}
          style={{ marginBottom: 12 }}
        >
          {loading ? 'Loading...' : 'Refresh decisions'}
        </button>

        {!loading && decisions.length === 0 && (
          <p style={{ color: '#626f86' }}>
            No decisions saved yet. Create your first decision above.
          </p>
        )}

        {decisions.map(decision => (
          <article
            key={decision.id}
            style={{
              border: '1px solid #dfe1e6',
              borderRadius: 8,
              padding: 14,
              marginBottom: 12,
            }}
          >
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              gap: 8,
              flexWrap: 'wrap',
            }}>
              <strong>{decision.title}</strong>
              <span style={{
                background: '#f4f5f7',
                padding: '3px 8px',
                borderRadius: 4,
                fontSize: 11,
                fontWeight: 'bold',
              }}>
                {decision.status}
              </span>
            </div>

            <p style={{ fontSize: 13 }}>
              {decision.rationale}
            </p>

            {decision.requirements?.length > 0 && (
              <>
                <strong style={{ fontSize: 13 }}>Requirements</strong>
                <ul style={{ fontSize: 13 }}>
                  {decision.requirements.map((item, index) => (
                    <li key={index}>{item}</li>
                  ))}
                </ul>
              </>
            )}

            <p style={{ fontSize: 11, color: '#626f86' }}>
              Created: {new Date(decision.createdAt).toLocaleString()}
            </p>

            {decision.status === 'DRAFT' && (
              <button
                type="button"
                onClick={() => handleApprove(decision.id)}
                style={{
                  padding: '8px 12px',
                  background: '#e3fcef',
                  color: '#006644',
                  border: '1px solid #abf5d1',
                  borderRadius: 5,
                  cursor: 'pointer',
                }}
              >
                Approve decision
              </button>
            )}

            {decision.status === 'APPROVED' && (
              <>
                <p style={{ color: '#16803c', fontSize: 12 }}>
                  Approved decision — authoritative project record.
                </p>
                <button
                  type="button"
                  onClick={() => handleRetire(decision.id)}
                  style={{
                    padding: '8px 12px',
                    background: '#ffebe6',
                    color: '#bf2600',
                    border: '1px solid #ffbdad',
                    borderRadius: 5,
                    cursor: 'pointer',
                  }}
                >
                  Retire decision
                </button>
              </>
            )}

            {decision.status === 'RETIRED' && (
              <p style={{ color: '#bf2600', fontSize: 12 }}>
                Retired decision — retained for historical reference.
              </p>
            )}

            {decision.history?.length > 0 && (
              <div style={{ marginTop: 14, borderTop: '1px solid #dfe1e6', paddingTop: 10 }}>
                <strong style={{ fontSize: 13 }}>Decision audit history</strong>
                <ul style={{ fontSize: 12, color: '#626f86' }}>
                  {decision.history.map((entry, index) => (
                    <li key={index}>
                      <strong>{entry.action}</strong>
                      {' — '}
                      {entry.actor}
                      {' — '}
                      {new Date(entry.timestamp).toLocaleString()}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}

export default DecisionRegistry;
