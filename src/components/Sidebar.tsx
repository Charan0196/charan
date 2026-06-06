'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

const navItems = [
  { href: '/', label: 'Dashboard', icon: '⬡' },
  { href: '/upload', label: 'Upload', icon: '↑' },
  { href: '/records', label: 'Records', icon: '≡' },
];

export default function Sidebar() {
  const pathname = usePathname();
  const [hasApiKey, setHasApiKey] = useState<boolean | null>(null);

  useEffect(() => {
    fetch('/api/status').then(r => r.json()).then(d => setHasApiKey(d.hasApiKey)).catch(() => setHasApiKey(false));
  }, []);

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <div className="sidebar-logo-icon">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </div>
        <h1>WorkflowAI</h1>
        <p>BiztelAI Technologies</p>
      </div>

      <nav className="sidebar-nav">
        <div className="nav-section-label">Navigation</div>
        {navItems.map(item => (
          <Link
            key={item.href}
            href={item.href}
            className={`nav-item ${pathname === item.href ? 'active' : ''}`}
          >
            <span className="nav-icon" style={{ fontSize: '16px' }}>{item.icon}</span>
            {item.label}
          </Link>
        ))}

        <div className="nav-section-label" style={{ marginTop: '12px' }}>Quick Actions</div>
        <Link href="/upload" className="nav-item">
          <span className="nav-icon">📄</span>
          New Document
        </Link>
      </nav>

      <div className="sidebar-footer">
        <div className="api-status">
          <span className={`api-status-dot ${hasApiKey ? 'connected' : 'disconnected'}`} />
          <span style={{ fontSize: '11.5px', lineHeight: 1.3 }}>
            {hasApiKey === null ? 'Checking API...' : hasApiKey ? 'Gemini AI Connected' : 'Demo Mode (No API Key)'}
          </span>
        </div>
      </div>
    </aside>
  );
}
