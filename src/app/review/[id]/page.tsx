'use client';
import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';

interface FieldData {
  value: string | number;
  confidence: number;
  manuallyEdited?: boolean;
}

interface ValidationError {
  field: string;
  message: string;
  severity: 'error' | 'warning';
}

interface ExtractionRecord {
  id: string;
  fileName: string;
  fileType: 'image' | 'pdf';
  filePath: string;
  uploadedAt: string;
  status: string;
  fields: Record<string, FieldData>;
  validationErrors: ValidationError[];
  rawText: string;
  overallConfidence: number;
}

const FIELD_DEFINITIONS = [
  { key: 'date', label: 'Date', type: 'date', required: true },
  { key: 'shift', label: 'Shift', type: 'select', required: true, options: ['A', 'B', 'C', 'Night', 'Morning', 'Evening', 'Day'] },
  { key: 'employeeNumber', label: 'Employee Number', type: 'text', required: true },
  { key: 'operationCode', label: 'Operation Code', type: 'text', required: false },
  { key: 'machineNumber', label: 'Machine Number', type: 'text', required: false },
  { key: 'workOrderNumber', label: 'Work Order Number', type: 'text', required: true },
  { key: 'quantityProduced', label: 'Quantity Produced', type: 'number', required: true },
  { key: 'timeTaken', label: 'Time Taken', type: 'text', required: false, placeholder: 'e.g. 08:30 or 8.5' },
  { key: 'supervisorName', label: 'Supervisor Name', type: 'text', required: false },
  { key: 'remarks', label: 'Remarks', type: 'textarea', required: false },
];

function ConfidenceBadge({ confidence, manual }: { confidence: number; manual?: boolean }) {
  if (manual) return <span className="confidence-badge manual">✎ Manual</span>;
  const pct = Math.round(confidence * 100);
  const level = pct >= 85 ? 'high' : pct >= 60 ? 'medium' : 'low';
  const icon = pct >= 85 ? '●' : pct >= 60 ? '◐' : '○';
  return <span className={`confidence-badge ${level}`}>{icon} {pct}%</span>;
}

export default function ReviewPage({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter();
  const [record, setRecord] = useState<ExtractionRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error' | 'info'; message: string } | null>(null);
  const [showRaw, setShowRaw] = useState(false);
  const [recordId, setRecordId] = useState<string>('');

  const showToast = useCallback((type: 'success' | 'error' | 'info', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4000);
  }, []);

  useEffect(() => {
    params.then(p => setRecordId(p.id));
  }, [params]);

  useEffect(() => {
    if (!recordId) return;
    fetch(`/api/records/${recordId}`)
      .then(r => r.json())
      .then(data => { setRecord(data); setLoading(false); })
      .catch(() => { setLoading(false); });
  }, [recordId]);

  const handleFieldChange = (key: string, value: string | number) => {
    if (!record) return;
    setRecord(prev => {
      if (!prev) return prev;
      return {
        ...prev,
        fields: {
          ...prev.fields,
          [key]: { ...prev.fields[key], value, manuallyEdited: true, confidence: 1.0 },
        },
      };
    });
  };

  const handleSave = async (approve = false) => {
    if (!record) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/records/${record.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fields: record.fields, status: approve ? 'approved' : 'review' }),
      });
      const updated = await res.json();
      setRecord(updated);
      showToast('success', approve ? 'Record approved and saved!' : 'Changes saved successfully');
      if (approve) setTimeout(() => router.push('/records'), 1200);
    } catch {
      showToast('error', 'Failed to save changes');
    } finally {
      setSaving(false);
    }
  };

  const handleReExtract = async () => {
    if (!record) return;
    setSaving(true);
    showToast('info', 'Re-extracting with AI...');
    try {
      await fetch(`/api/extract/${record.id}`, { method: 'POST' });
      const res = await fetch(`/api/records/${record.id}`);
      setRecord(await res.json());
      showToast('success', 'Re-extraction complete');
    } catch {
      showToast('error', 'Re-extraction failed');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="page-container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
        <div style={{ textAlign: 'center' }}>
          <div className="spinner spinner-lg" style={{ margin: '0 auto 16px' }} />
          <p style={{ color: 'var(--text-muted)' }}>Loading record...</p>
        </div>
      </div>
    );
  }

  if (!record) {
    return (
      <div className="page-container">
        <div className="empty-state">
          <div className="empty-state-icon">⚠</div>
          <h3>Record not found</h3>
          <p>This record may have been deleted.</p>
        </div>
      </div>
    );
  }

  const errors = record.validationErrors.filter(e => e.severity === 'error');
  const warnings = record.validationErrors.filter(e => e.severity === 'warning');
  const confPct = Math.round(record.overallConfidence * 100);
  const confLevel = confPct >= 85 ? 'high' : confPct >= 60 ? 'medium' : 'low';

  return (
    <div className="page-container animate-fade-in">
      {/* Toast */}
      {toast && (
        <div className="toast-container">
          <div className={`toast ${toast.type}`}>
            {toast.type === 'success' ? '✓' : toast.type === 'error' ? '✕' : 'ℹ'} {toast.message}
          </div>
        </div>
      )}

      {/* Header */}
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
            <button onClick={() => router.back()} className="btn btn-ghost btn-sm" style={{ padding: '4px 8px' }}>← Back</button>
            <span className={`status-badge ${record.status}`}>
              <span className="status-dot" />{record.status}
            </span>
          </div>
          <h1 style={{ fontSize: '20px' }}>{record.fileName}</h1>
          <p>Uploaded {new Date(record.uploadedAt).toLocaleString('en-IN')}</p>
        </div>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
          <button onClick={handleReExtract} disabled={saving} className="btn btn-secondary btn-sm">
            ⟳ Re-extract
          </button>
          <button onClick={() => handleSave(false)} disabled={saving} className="btn btn-secondary">
            {saving ? <><span className="spinner" /> Saving...</> : '💾 Save Draft'}
          </button>
          <button onClick={() => handleSave(true)} disabled={saving || errors.length > 0} className="btn btn-success">
            {saving ? <><span className="spinner" /> Saving...</> : '✓ Approve Record'}
          </button>
        </div>
      </div>

      {/* Overall Confidence */}
      <div className="card" style={{ marginBottom: '16px', padding: '16px 20px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
              <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-secondary)' }}>Overall AI Confidence</span>
              <span style={{ fontSize: '13px', fontWeight: 700, color: confLevel === 'high' ? 'var(--confidence-high)' : confLevel === 'medium' ? 'var(--confidence-medium)' : 'var(--confidence-low)' }}>
                {confPct}%
              </span>
            </div>
            <div className="confidence-bar-track">
              <div className={`confidence-bar-fill ${confLevel}`} style={{ width: `${confPct}%` }} />
            </div>
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            {errors.length > 0 && <span className="confidence-badge low">✕ {errors.length} error{errors.length !== 1 ? 's' : ''}</span>}
            {warnings.length > 0 && <span className="confidence-badge medium">⚠ {warnings.length} warning{warnings.length !== 1 ? 's' : ''}</span>}
            {errors.length === 0 && warnings.length === 0 && <span className="confidence-badge high">✓ Validation passed</span>}
          </div>
        </div>
      </div>

      {/* Split Layout */}
      <div className="review-split">
        {/* Left: Document Viewer */}
        <div className="doc-viewer">
          <div className="doc-viewer-header">
            <span>📄</span>
            <span>{record.fileName}</span>
            <span style={{ marginLeft: 'auto', cursor: 'pointer', color: 'var(--text-accent)', fontSize: '12px' }}
              onClick={() => setShowRaw(!showRaw)}>
              {showRaw ? 'Hide' : 'Show'} raw text
            </span>
          </div>
          <div className="doc-viewer-body">
            {record.fileType === 'image' ? (
              <img src={record.filePath} alt={record.fileName} style={{ maxWidth: '100%' }} />
            ) : (
              <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '60px' }}>
                <div style={{ fontSize: '64px', marginBottom: '16px' }}>📄</div>
                <p>PDF Document</p>
                <a href={record.filePath} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-sm" style={{ marginTop: '12px', display: 'inline-flex' }}>
                  Open PDF ↗
                </a>
              </div>
            )}
          </div>
          {showRaw && record.rawText && (
            <div style={{ padding: '12px', borderTop: '1px solid var(--border)' }}>
              <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '8px' }}>
                Raw Extracted Text
              </div>
              <div className="raw-text-panel">{record.rawText}</div>
            </div>
          )}
        </div>

        {/* Right: Extraction Form */}
        <div>
          {/* Validation Panel */}
          {record.validationErrors.length > 0 && (
            <div className="card" style={{ marginBottom: '16px' }}>
              <div className="card-header">
                <span className="card-title">
                  {errors.length > 0 ? '⚠ Validation Issues' : '💡 Warnings'}
                </span>
                <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                  {errors.length > 0 ? 'Fix errors before approving' : 'Review these warnings'}
                </span>
              </div>
              <div className="validation-panel">
                {record.validationErrors.map((err, i) => (
                  <div key={i} className={`validation-item ${err.severity}`}>
                    <span className="validation-item-icon">{err.severity === 'error' ? '✕' : '⚠'}</span>
                    <div>
                      <div className="validation-item-field">{err.field}</div>
                      <div className="validation-item-msg">{err.message}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Fields Form */}
          <div className="card">
            <div className="card-header">
              <span className="card-title">📋 Extracted Fields</span>
              <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Click any field to edit</span>
            </div>
            <div className="card-body">
              {FIELD_DEFINITIONS.map(fieldDef => {
                const fieldData = record.fields[fieldDef.key];
                const fieldErrors = record.validationErrors.filter(e => e.field === fieldDef.key);
                const hasError = fieldErrors.some(e => e.severity === 'error');
                const hasWarning = fieldErrors.some(e => e.severity === 'warning');

                return (
                  <div key={fieldDef.key} className="field-row">
                    <div className="field-input-wrapper">
                      <label className="form-label">
                        {fieldDef.label}
                        {fieldDef.required && <span style={{ color: 'var(--accent-danger)', marginLeft: '4px' }}>*</span>}
                      </label>
                      {fieldDef.type === 'select' ? (
                        <select
                          className={`form-select ${hasError ? 'has-error' : hasWarning ? 'has-warning' : ''} ${fieldData?.manuallyEdited ? 'manual-edited' : ''}`}
                          value={String(fieldData?.value || '')}
                          onChange={e => handleFieldChange(fieldDef.key, e.target.value)}
                        >
                          <option value="">— Select shift —</option>
                          {fieldDef.options?.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                        </select>
                      ) : fieldDef.type === 'textarea' ? (
                        <textarea
                          className={`form-textarea ${hasError ? 'has-error' : ''} ${fieldData?.manuallyEdited ? 'manual-edited' : ''}`}
                          value={String(fieldData?.value || '')}
                          onChange={e => handleFieldChange(fieldDef.key, e.target.value)}
                          placeholder={fieldDef.placeholder || ''}
                          rows={3}
                        />
                      ) : (
                        <input
                          type={fieldDef.type}
                          className={`form-input ${hasError ? 'has-error' : hasWarning ? 'has-warning' : ''} ${fieldData?.manuallyEdited ? 'manual-edited' : ''}`}
                          value={String(fieldData?.value || '')}
                          onChange={e => handleFieldChange(fieldDef.key, fieldDef.type === 'number' ? Number(e.target.value) : e.target.value)}
                          placeholder={fieldDef.placeholder || `Enter ${fieldDef.label.toLowerCase()}`}
                        />
                      )}
                      {fieldErrors.length > 0 && (
                        <div style={{ marginTop: '4px' }}>
                          {fieldErrors.map((err, i) => (
                            <p key={i} style={{ fontSize: '11.5px', color: err.severity === 'error' ? 'var(--accent-danger)' : 'var(--accent-warning)', marginTop: '2px' }}>
                              {err.severity === 'error' ? '✕' : '⚠'} {err.message}
                            </p>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="field-confidence-wrapper">
                      <ConfidenceBadge
                        confidence={fieldData?.confidence || 0}
                        manual={fieldData?.manuallyEdited}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Action Buttons (bottom) */}
          <div style={{ display: 'flex', gap: '8px', marginTop: '16px', justifyContent: 'flex-end' }}>
            <button
              onClick={() => handleSave(false)}
              disabled={saving}
              className="btn btn-secondary"
            >
              💾 Save Draft
            </button>
            <button
              onClick={() => handleSave(true)}
              disabled={saving || errors.length > 0}
              className="btn btn-success"
              title={errors.length > 0 ? 'Fix validation errors before approving' : ''}
            >
              ✓ Approve Record
            </button>
          </div>
          {errors.length > 0 && (
            <p style={{ fontSize: '12px', color: 'var(--accent-danger)', textAlign: 'right', marginTop: '8px' }}>
              Resolve {errors.length} error{errors.length !== 1 ? 's' : ''} to approve
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
