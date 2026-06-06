'use client';
import { useState, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

interface UploadHistoryItem {
  id: string;
  fileName: string;
  filePath: string;
  fileType: 'image' | 'pdf';
  uploadedAt: string;
  status: string;
}

export default function UploadPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState('');
  const [recentUploads, setRecentUploads] = useState<UploadHistoryItem[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(true);

  // Load recent uploads
  useState(() => {
    fetch('/api/records?limit=10')
      .then(r => r.json())
      .then(d => { setRecentUploads(d.records || []); setLoadingHistory(false); })
      .catch(() => setLoadingHistory(false));
  });

  const handleUpload = useCallback(async (file: File) => {
    setError('');
    setUploading(true);
    setUploadProgress(10);

    try {
      const formData = new FormData();
      formData.append('file', file);
      setUploadProgress(30);

      const uploadRes = await fetch('/api/upload', { method: 'POST', body: formData });
      if (!uploadRes.ok) {
        const err = await uploadRes.json();
        throw new Error(err.error || 'Upload failed');
      }
      const { id } = await uploadRes.json();
      setUploadProgress(60);

      // Trigger extraction
      const extractRes = await fetch(`/api/extract/${id}`, { method: 'POST' });
      setUploadProgress(90);

      if (!extractRes.ok) {
        // Still navigate to review — let user fill manually
        console.warn('Extraction failed, navigating to manual review');
      }

      setUploadProgress(100);
      setTimeout(() => router.push(`/review/${id}`), 400);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
      setUploading(false);
      setUploadProgress(0);
    }
  }, [router]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleUpload(file);
  }, [handleUpload]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleUpload(file);
  };

  const formatDate = (iso: string) => {
    try {
      return new Date(iso).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
    } catch { return iso; }
  };

  return (
    <div className="page-container animate-fade-in">
      <div className="page-header">
        <h1>Upload Document</h1>
        <p>Upload handwritten or printed manufacturing documents for AI extraction</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 380px', gap: '20px', alignItems: 'start' }}>
        {/* Upload Zone */}
        <div>
          <div
            className={`upload-zone ${dragOver ? 'drag-over' : ''}`}
            onDragOver={e => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
            onClick={() => !uploading && fileInputRef.current?.click()}
            style={{ cursor: uploading ? 'not-allowed' : 'pointer' }}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/tiff,application/pdf"
              style={{ display: 'none' }}
              onChange={handleFileChange}
              disabled={uploading}
            />

            {uploading ? (
              <div>
                <div className="spinner spinner-lg" style={{ margin: '0 auto 20px' }} />
                <div className="upload-title">
                  {uploadProgress < 60 ? 'Uploading...' : uploadProgress < 90 ? 'Extracting with AI...' : 'Almost done...'}
                </div>
                <p className="upload-subtitle" style={{ marginTop: '12px' }}>
                  {uploadProgress < 60 ? 'Sending file to server' : 'Gemini AI is reading your document'}
                </p>
                <div className="progress-bar" style={{ marginTop: '24px', maxWidth: '300px', margin: '24px auto 0' }}>
                  <div className="progress-fill" style={{ width: `${uploadProgress}%` }} />
                </div>
                <p style={{ color: 'var(--text-muted)', fontSize: '12px', marginTop: '8px' }}>{uploadProgress}%</p>
              </div>
            ) : (
              <div>
                <div className="upload-icon">📄</div>
                <div className="upload-title">Drop your document here</div>
                <p className="upload-subtitle">or click to browse files</p>
                <p className="upload-hint">Supports: JPG, PNG, WEBP, TIFF, PDF · Max 20MB</p>
              </div>
            )}
          </div>

          {error && (
            <div className="toast error" style={{ marginTop: '12px', width: '100%', maxWidth: '100%' }}>
              <span>✕</span> {error}
            </div>
          )}

          {/* What happens next */}
          <div className="card" style={{ marginTop: '16px' }}>
            <div className="card-header">
              <span className="card-title">What happens after upload?</span>
            </div>
            <div className="card-body">
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {[
                  { step: '1', icon: '↑', title: 'File Upload', desc: 'Document is saved securely to the server' },
                  { step: '2', icon: '◎', title: 'AI Extraction', desc: 'Gemini Vision reads text and extracts structured fields with confidence scores' },
                  { step: '3', icon: '✎', title: 'Review & Edit', desc: 'You review, correct, and validate the extracted data' },
                  { step: '4', icon: '✓', title: 'Approve & Save', desc: 'Record is saved to history and included in analytics' },
                ].map(s => (
                  <div key={s.step} style={{ display: 'flex', gap: '14px', alignItems: 'flex-start' }}>
                    <div style={{
                      width: '32px', height: '32px', borderRadius: '50%',
                      background: 'linear-gradient(135deg, rgba(91,110,245,0.3), rgba(139,92,246,0.2))',
                      border: '1px solid rgba(91,110,245,0.3)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: '16px', flexShrink: 0
                    }}>{s.icon}</div>
                    <div>
                      <div style={{ fontSize: '13.5px', fontWeight: 600, color: 'var(--text-primary)' }}>{s.title}</div>
                      <div style={{ fontSize: '12.5px', color: 'var(--text-muted)', marginTop: '2px' }}>{s.desc}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Recent Uploads Sidebar */}
        <div className="card">
          <div className="card-header">
            <span className="card-title">Recent Uploads</span>
            <Link href="/records" style={{ fontSize: '12px', color: 'var(--text-accent)', textDecoration: 'none' }}>View all →</Link>
          </div>

          {loadingHistory ? (
            <div style={{ padding: '40px', textAlign: 'center' }}>
              <div className="spinner" style={{ margin: '0 auto' }} />
            </div>
          ) : recentUploads.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">📋</div>
              <h3>No uploads yet</h3>
              <p>Your upload history will appear here</p>
            </div>
          ) : (
            <div>
              {recentUploads.map(item => (
                <Link key={item.id} href={`/review/${item.id}`} className="upload-item">
                  <div className="upload-item-thumb">
                    {item.fileType === 'image' ? (
                      <img src={item.filePath} alt={item.fileName} />
                    ) : '📄'}
                  </div>
                  <div className="upload-item-info">
                    <div className="upload-item-name">{item.fileName}</div>
                    <div className="upload-item-meta">{formatDate(item.uploadedAt)}</div>
                  </div>
                  <span className={`status-badge ${item.status}`}>
                    <span className="status-dot" />
                    {item.status}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
