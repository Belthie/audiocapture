'use client';

import { useState } from 'react';

export default function Home() {
  const [url, setUrl] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState('');
  const [fileUrl, setFileUrl] = useState('');

  const handleStartRetrieval = async () => {
    if (!url) return;
    setStatus('loading');
    setMessage('');
    setFileUrl('');

    try {
      const response = await fetch('/api/capture', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url })
      });

      const data = await response.json();

      if (response.ok) {
        setStatus('success');
        setMessage(data.message);
        if (data.fileUrl) {
          setFileUrl(data.fileUrl);
        }
      } else {
        setStatus('error');
        setMessage(data.error || 'Failed to start retrieval.');
      }
    } catch {
      setStatus('error');
      setMessage('Network error. Please try again.');
    }
  };

  return (
    <main className="container">
      <div className="card">
        <div className="logo-container">
          <div className="wave"></div>
          <div className="wave delay-1"></div>
          <div className="wave delay-2"></div>
          <h1 className="title">Audio<span className="highlight">Capture</span></h1>
        </div>

        <p className="subtitle">Extract and record audio from any web source effortlessly.</p>

        <div className="input-group">
          <input
            type="url"
            placeholder="https://example.com/audio-page"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            className="url-input"
            required
          />
          <button
            className={`btn-primary ${status === 'loading' ? 'loading' : ''}`}
            onClick={handleStartRetrieval}
            disabled={status === 'loading' || !url}
          >
            {status === 'loading' ? 'Processing...' : 'Start Retrieval'}
          </button>
        </div>

        {status === 'success' && (
          <div className="result-container">
            <div className="status-message success">
              ✓ {message}
            </div>
            {fileUrl && (
              <div className="download-section">
                <audio controls src={fileUrl} className="audio-player">
                  Your browser does not support the audio element.
                </audio>
                <a href={fileUrl} download className="btn-secondary">
                  Download Audio MP3 ⬇
                </a>
              </div>
            )}
          </div>
        )}
        {status === 'error' && (
          <div className="status-message error">
            ⚠ {message}
          </div>
        )}
      </div>
    </main>
  );
}
