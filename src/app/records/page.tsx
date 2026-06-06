'use client';
import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense } from 'react';

interface Record {
  id: string;
  fileName: string;
  fileType: string;
  filePath: string;
  uploadedAt: string;
  status: string;
  fields: {
    date?: { value: string };
    shift?: { value: string };
    workOrderNumber?: { value: string };
    machineNumber?: { value: string };
    quantityProduced?: { value: number };
    employeeNumber?: { value: string };
  };
  validationErrors: Array<{ severity: string }>;
  overallConfidence: number;
}

interface RecordsResponse {
  records: Record[];
  total: number;
  totalPages: number;
  page: number;
}

function RecordsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [data, setData] = useState<RecordsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [status, setStatus] = useState(searchParams.get('status') || '');
  const [shift, setShift] = useState(searchParams.get('shift') || '');
  const [page, setPage] = useState(1);
  const [deleting, setDeleting] = useState<string | null>(null);

  const fetchRecords = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), limit: '15' });
    if (search) params.set('search', search);
    if (status) params.set('status', status);
    if (shift) params.set('shift', shift);

    try {
      const res = await fetch(`/api/records?${params}`);
      const json = await res.json();
      setData(json);
    } catch {
      // handle error
    } finally {
      setLoading(false);
    }
  }, [page, search, status, shift]);

  useEffect(() => { fetchRecords(); }, [fetchRecords]);

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this record? This cannot be undone.')) return;
    setDeleting(id);
    try {
      await fetch(`/api/records/${id}`, { method: 'DELETE' });
      fetchRecords();
    } finally {
      setDeleting(null);
    }
  };

  const formatDate = (iso: string) => {
    if (!iso) return '—';
    try { return new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }); }
    catch { return iso; }
  };

  const confColor = (conf: number) => conf >= 0.85 ? 'var(--confidence-high)' : conf >= 0.6 ? 'var(--confidence-medium)' : 'var(--confidence-low)';

  return (
    <div className="page-container animate-fade-in">
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h1>Records & History</h1>
          <p>Search, filter, and manage all processed documents</p>
        </div>
        <Link href="/upload" className="btn btn-primary">↑ New Upload</Link>
      </div>

      {/* Filter Bar */}
      <div className="card" style={{ marginBottom: '16px', padding: '14px 20px' }}>
        <div className="filter-bar">
          <div style={{ position: 'relative', flex: 1, minWidth: '200px' }}>
            <span style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', fontSize: '14px', pointerEvents: 'none' }}>⌕</span>
            <input
              className="form-input"
              style={{ paddingLeft: '30px' }}
              placeholder="Search by filename, work order, employee..."
              value={search}
              onChange={e => { setSearch(e.target.value); setPage(1); }}
            />
          </div>
          <select className="form-select" style={{ width: 'auto' }} value={status} onChange={e => { setStatus(e.target.value); setPage(1); }}>
            <option value="">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="extracting">Extracting</option>
            <option value="review">In Review</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
          <select className="form-select" style={{ width: 'auto' }} value={shift} onChange={e => { setShift(e.target.value); setPage(1); }}>
            <option value="">All Shifts</option>
            {['A', 'B', 'C', 'Night', 'Morning', 'Evening', 'Day'].map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          {(search || status || shift) && (
            <button className="btn btn-ghost btn-sm" onClick={() => { setSearch(''); setStatus(''); setShift(''); setPage(1); }}>
              ✕ Clear
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="card">
        <div className="card-header">
          <span className="card-title">
            {loading ? 'Loading...' : `${data?.total || 0} Records`}
          </span>
        </div>

        {loading ? (
          <div style={{ padding: '60px', textAlign: 'center' }}>
            <div className="spinner spinner-lg" style={{ margin: '0 auto 16px' }} />
            <p style={{ color: 'var(--text-muted)' }}>Loading records...</p>
          </div>
        ) : !data?.records.length ? (
          <div className="empty-state">
            <div className="empty-state-icon">🔍</div>
            <h3>{search || status || shift ? 'No matching records' : 'No records yet'}</h3>
            <p>{search || status || shift ? 'Try adjusting your filters' : 'Upload a document to get started'}</p>
            {!search && !status && !shift && (
              <Link href="/upload" className="btn btn-primary" style={{ marginTop: '16px' }}>Upload Document</Link>
            )}
          </div>
        ) : (
          <>
            <div style={{ overflowX: 'auto' }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>File</th>
                    <th>Date</th>
                    <th>Shift</th>
                    <th>Work Order</th>
                    <th>Machine</th>
                    <th>Qty</th>
                    <th>AI Confidence</th>
                    <th>Validation</th>
                    <th>Status</th>
                    <th>Uploaded</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {data.records.map(rec => {
                    const errCount = rec.validationErrors.filter(e => e.severity === 'error').length;
                    const warnCount = rec.validationErrors.filter(e => e.severity === 'warning').length;
                    const confPct = Math.round(rec.overallConfidence * 100);
                    return (
                      <tr key={rec.id}>
                        <td className="primary-col">
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span>{rec.fileType === 'pdf' ? '📄' : '🖼️'}</span>
                            <span style={{ maxWidth: '140px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: '13px' }}>
                              {rec.fileName}
                            </span>
                          </div>
                        </td>
                        <td className="mono">{rec.fields.date?.value || '—'}</td>
                        <td>{rec.fields.shift?.value || '—'}</td>
                        <td className="mono">{rec.fields.workOrderNumber?.value || '—'}</td>
                        <td className="mono">{rec.fields.machineNumber?.value || '—'}</td>
                        <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                          {rec.fields.quantityProduced?.value !== undefined ? Number(rec.fields.quantityProduced.value).toLocaleString() : '—'}
                        </td>
                        <td>
                          <span style={{ fontSize: '12px', fontWeight: 700, color: confColor(rec.overallConfidence), fontFamily: 'JetBrains Mono, monospace' }}>
                            {confPct}%
                          </span>
                        </td>
                        <td>
                          {errCount > 0 && <span className="confidence-badge low" style={{ marginRight: '4px' }}>✕ {errCount}</span>}
                          {warnCount > 0 && <span className="confidence-badge medium">⚠ {warnCount}</span>}
                          {errCount === 0 && warnCount === 0 && rec.status !== 'pending' && <span className="confidence-badge high">✓</span>}
                          {rec.status === 'pending' && <span style={{ color: 'var(--text-muted)', fontSize: '12px' }}>—</span>}
                        </td>
                        <td>
                          <span className={`status-badge ${rec.status}`}>
                            <span className="status-dot" />{rec.status}
                          </span>
                        </td>
                        <td style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                          {formatDate(rec.uploadedAt)}
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: '4px' }}>
                            <Link href={`/review/${rec.id}`} className="btn btn-secondary btn-sm">
                              {rec.status === 'approved' ? 'View' : 'Review'}
                            </Link>
                            <button
                              className="btn btn-ghost btn-sm"
                              onClick={() => handleDelete(rec.id)}
                              disabled={deleting === rec.id}
                              style={{ color: 'var(--accent-danger)' }}
                            >
                              {deleting === rec.id ? <span className="spinner" /> : '✕'}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {data.totalPages > 1 && (
              <div style={{ display: 'flex', justifyContent: 'center', gap: '8px', padding: '16px', borderTop: '1px solid var(--border)' }}>
                <button className="btn btn-ghost btn-sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>← Prev</button>
                <span style={{ padding: '6px 12px', fontSize: '13px', color: 'var(--text-secondary)' }}>
                  Page {data.page} of {data.totalPages}
                </span>
                <button className="btn btn-ghost btn-sm" disabled={page === data.totalPages} onClick={() => setPage(p => p + 1)}>Next →</button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default function RecordsPage() {
  return (
    <Suspense fallback={<div className="page-container"><div className="spinner spinner-lg" style={{ margin: '80px auto' }} /></div>}>
      <RecordsContent />
    </Suspense>
  );
}
