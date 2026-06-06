'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';

interface Analytics {
  totalUploads: number;
  pending: number;
  inReview: number;
  approved: number;
  rejected: number;
  validationFailures: number;
  totalQuantityProduced: number;
  avgConfidence: number;
  shiftSummary: Array<{ shift: string; count: number; totalQty: number }>;
  machineSummary: Array<{ machine: string; count: number; totalQty: number }>;
  dateTrend: Array<{ date: string; qty: number }>;
  confidenceDistribution: { high: number; medium: number; low: number };
}

function DonutChart({ data, colors, labels }: { data: number[]; colors: string[]; labels: string[] }) {
  const total = data.reduce((a, b) => a + b, 0);
  if (total === 0) return <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '40px', fontSize: '13px' }}>No data yet</div>;

  let cumulative = 0;
  const radius = 70;
  const cx = 90, cy = 90;
  const segments = data.map((val, i) => {
    const pct = val / total;
    const startAngle = cumulative * 360 - 90;
    const endAngle = startAngle + pct * 360;
    cumulative += pct;
    const toRad = (deg: number) => (deg * Math.PI) / 180;
    const x1 = cx + radius * Math.cos(toRad(startAngle));
    const y1 = cy + radius * Math.sin(toRad(startAngle));
    const x2 = cx + radius * Math.cos(toRad(endAngle));
    const y2 = cy + radius * Math.sin(toRad(endAngle));
    const large = pct > 0.5 ? 1 : 0;
    return { path: `M ${cx} ${cy} L ${x1} ${y1} A ${radius} ${radius} 0 ${large} 1 ${x2} ${y2} Z`, color: colors[i], val, label: labels[i], pct };
  });

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
      <svg width="180" height="180" viewBox="0 0 180 180">
        <circle cx={cx} cy={cy} r={radius} fill="var(--bg-input)" />
        {segments.map((seg, i) => (
          <path key={i} d={seg.path} fill={seg.color} opacity={0.85}>
            <title>{seg.label}: {seg.val}</title>
          </path>
        ))}
        <circle cx={cx} cy={cy} r={50} fill="var(--bg-card)" />
        <text x={cx} y={cy - 6} textAnchor="middle" fill="var(--text-primary)" fontSize="20" fontWeight="800">{total}</text>
        <text x={cx} y={cy + 12} textAnchor="middle" fill="var(--text-muted)" fontSize="10">total</text>
      </svg>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {segments.map((seg, i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12.5px' }}>
            <span style={{ width: '10px', height: '10px', borderRadius: '2px', background: seg.color, flexShrink: 0 }} />
            <span style={{ color: 'var(--text-secondary)' }}>{seg.label}</span>
            <span style={{ color: 'var(--text-primary)', fontWeight: 600, marginLeft: 'auto' }}>{seg.val}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function BarChart({ data, labelKey, valueKey, color = '#5b6ef5' }: { data: Record<string, unknown>[]; labelKey: string; valueKey: string; color?: string }) {
  if (!data.length) return <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '40px', fontSize: '13px' }}>No data yet</div>;
  const max = Math.max(...data.map(d => Number(d[valueKey])), 1);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
      {data.map((d, i) => (
        <div key={i} style={{ display: 'grid', gridTemplateColumns: '90px 1fr 60px', gap: '10px', alignItems: 'center' }}>
          <span style={{ fontSize: '12px', color: 'var(--text-secondary)', fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{String(d[labelKey])}</span>
          <div className="progress-bar">
            <div className="progress-fill" style={{ width: `${(Number(d[valueKey]) / max) * 100}%`, background: `linear-gradient(90deg, ${color}, ${color}aa)`, transition: 'width 0.8s ease' }} />
          </div>
          <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-primary)', textAlign: 'right', fontFamily: 'JetBrains Mono, monospace' }}>{Number(d[valueKey]).toLocaleString()}</span>
        </div>
      ))}
    </div>
  );
}

function LineChart({ data }: { data: Array<{ date: string; qty: number }> }) {
  if (!data.length) return <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '40px', fontSize: '13px' }}>No production data yet</div>;
  const max = Math.max(...data.map(d => d.qty), 1);
  const w = 560, h = 180, padL = 40, padR = 20, padT = 20, padB = 40;
  const iw = w - padL - padR;
  const ih = h - padT - padB;
  const pts = data.map((d, i) => ({ x: padL + (i / Math.max(data.length - 1, 1)) * iw, y: padT + (1 - d.qty / max) * ih, d }));
  const path = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  const area = `${path} L ${pts[pts.length - 1]?.x} ${padT + ih} L ${pts[0]?.x} ${padT + ih} Z`;
  return (
    <div style={{ overflowX: 'auto' }}>
      <svg width="100%" viewBox={`0 0 ${w} ${h}`} style={{ display: 'block' }}>
        <defs>
          <linearGradient id="lineGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#5b6ef5" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#5b6ef5" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0, 0.25, 0.5, 0.75, 1].map(pct => (
          <line key={pct} x1={padL} y1={padT + pct * ih} x2={padL + iw} y2={padT + pct * ih}
            stroke="rgba(255,255,255,0.05)" strokeWidth="1" />
        ))}
        <path d={area} fill="url(#lineGrad)" />
        <path d={path} fill="none" stroke="#5b6ef5" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        {pts.map((p, i) => (
          <g key={i}>
            <circle cx={p.x} cy={p.y} r="4" fill="#5b6ef5" stroke="var(--bg-card)" strokeWidth="2" />
            {i % Math.max(1, Math.floor(pts.length / 6)) === 0 && (
              <text x={p.x} y={padT + ih + 18} textAnchor="middle" fill="var(--text-muted)" fontSize="10">
                {p.d.date.slice(5)}
              </text>
            )}
          </g>
        ))}
        {[0, 0.5, 1].map(pct => (
          <text key={pct} x={padL - 6} y={padT + pct * ih + 4} textAnchor="end" fill="var(--text-muted)" fontSize="10">
            {Math.round((1 - pct) * max).toLocaleString()}
          </text>
        ))}
      </svg>
    </div>
  );
}

export default function DashboardPage() {
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/analytics')
      .then(r => r.json())
      .then(data => { setAnalytics(data); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="page-container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
        <div style={{ textAlign: 'center' }}>
          <div className="spinner spinner-lg" style={{ margin: '0 auto 16px' }} />
          <p style={{ color: 'var(--text-muted)' }}>Loading analytics...</p>
        </div>
      </div>
    );
  }

  const a = analytics || {
    totalUploads: 0, pending: 0, inReview: 0, approved: 0, rejected: 0,
    validationFailures: 0, totalQuantityProduced: 0, avgConfidence: 0,
    shiftSummary: [], machineSummary: [], dateTrend: [], confidenceDistribution: { high: 0, medium: 0, low: 0 },
  };

  const avgConfPct = Math.round(a.avgConfidence * 100);
  const confLevel = avgConfPct >= 85 ? 'high' : avgConfPct >= 60 ? 'medium' : 'low';

  return (
    <div className="page-container animate-fade-in">
      <div className="page-header" style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <div>
          <h1>Operations Dashboard</h1>
          <p>Real-time insights from digitized manufacturing records</p>
        </div>
        <Link href="/upload" className="btn btn-primary">
          <span>↑</span> Upload Document
        </Link>
      </div>

      {/* Stat Cards */}
      <div className="stat-grid" style={{ marginBottom: '24px' }}>
        <div className="stat-card animate-scale-in">
          <div className="stat-icon blue">📁</div>
          <div className="stat-value">{a.totalUploads}</div>
          <div className="stat-label">Total Uploads</div>
        </div>
        <div className="stat-card animate-scale-in">
          <div className="stat-icon green">✓</div>
          <div className="stat-value">{a.approved}</div>
          <div className="stat-label">Approved Records</div>
        </div>
        <div className="stat-card animate-scale-in">
          <div className="stat-icon amber">⟳</div>
          <div className="stat-value">{a.inReview}</div>
          <div className="stat-label">Pending Review</div>
        </div>
        <div className="stat-card animate-scale-in">
          <div className="stat-icon red">⚠</div>
          <div className="stat-value">{a.validationFailures}</div>
          <div className="stat-label">Validation Issues</div>
        </div>
        <div className="stat-card animate-scale-in">
          <div className="stat-icon purple">⬢</div>
          <div className="stat-value">{a.totalQuantityProduced.toLocaleString()}</div>
          <div className="stat-label">Total Qty Produced</div>
        </div>
        <div className="stat-card animate-scale-in">
          <div className="stat-icon cyan">◎</div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px' }}>
            <div className="stat-value">{avgConfPct}%</div>
          </div>
          <div className="stat-label">Avg AI Confidence</div>
          <div style={{ marginTop: '10px' }}>
            <div className="confidence-bar-track">
              <div className={`confidence-bar-fill ${confLevel}`} style={{ width: `${avgConfPct}%` }} />
            </div>
          </div>
        </div>
      </div>

      {/* Charts Row 1 */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
        <div className="card animate-fade-in">
          <div className="card-header">
            <span className="card-title">📊 Document Status</span>
          </div>
          <div className="card-body">
            <DonutChart
              data={[a.approved, a.inReview, a.pending, a.rejected]}
              colors={['#22d3a5', '#f59e0b', '#64748b', '#f43f5e']}
              labels={['Approved', 'In Review', 'Pending', 'Rejected']}
            />
          </div>
        </div>

        <div className="card animate-fade-in">
          <div className="card-header">
            <span className="card-title">🎯 AI Confidence Distribution</span>
          </div>
          <div className="card-body">
            <DonutChart
              data={[a.confidenceDistribution.high, a.confidenceDistribution.medium, a.confidenceDistribution.low]}
              colors={['#22d3a5', '#f59e0b', '#f43f5e']}
              labels={['High (≥85%)', 'Medium (60–85%)', 'Low (<60%)']}
            />
          </div>
        </div>
      </div>

      {/* Quantity Trend */}
      <div className="card animate-fade-in" style={{ marginBottom: '16px' }}>
        <div className="card-header">
          <span className="card-title">📈 Daily Production Quantity Trend</span>
          <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Last 14 days (approved records)</span>
        </div>
        <div className="card-body">
          <LineChart data={a.dateTrend} />
        </div>
      </div>

      {/* Charts Row 2 */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
        <div className="card animate-fade-in">
          <div className="card-header">
            <span className="card-title">🏭 Shift-wise Production</span>
          </div>
          <div className="card-body">
            <BarChart
              data={a.shiftSummary as Record<string, unknown>[]}
              labelKey="shift"
              valueKey="totalQty"
              color="#5b6ef5"
            />
            {a.shiftSummary.length === 0 && (
              <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '30px', fontSize: '13px' }}>No approved records yet</div>
            )}
          </div>
        </div>

        <div className="card animate-fade-in">
          <div className="card-header">
            <span className="card-title">⚙️ Top Machines by Output</span>
          </div>
          <div className="card-body">
            <BarChart
              data={a.machineSummary as Record<string, unknown>[]}
              labelKey="machine"
              valueKey="totalQty"
              color="#22d3a5"
            />
            {a.machineSummary.length === 0 && (
              <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '30px', fontSize: '13px' }}>No approved records yet</div>
            )}
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      {a.totalUploads === 0 && (
        <div className="card animate-fade-in" style={{ marginTop: '16px', textAlign: 'center', padding: '48px' }}>
          <div style={{ fontSize: '52px', marginBottom: '16px' }}>🚀</div>
          <h2 style={{ fontSize: '20px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '8px' }}>
            Get started with WorkflowAI
          </h2>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '24px', maxWidth: '480px', margin: '0 auto 24px' }}>
            Upload your first manufacturing document to begin AI-powered extraction, review, and analytics.
          </p>
          <Link href="/upload" className="btn btn-primary btn-lg">
            <span>↑</span> Upload Your First Document
          </Link>
        </div>
      )}
    </div>
  );
}
