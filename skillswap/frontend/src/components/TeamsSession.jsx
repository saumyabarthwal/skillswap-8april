import React, { useState, useEffect } from 'react';

const TeamsSession = () => {
  const [joinLink, setJoinLink] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // On mount, check if we were redirected back with a joinUrl in query params
  useEffect(function() {
    var params = new URLSearchParams(window.location.search);
    var url = params.get('joinUrl');
    if (url) {
      setJoinLink(url);
      // Clean up query string without reloading
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, []);

  const startMeeting = () => {
    setLoading(true);
    setError('');
    // Pass current path so backend can redirect back here after meeting is created
    var returnTo = window.location.pathname;
    window.location.href = 'http://localhost:5000/auth/microsoft?returnTo=' + encodeURIComponent(returnTo);
  };

  return (
    <div style={{ marginTop: '20px', padding: '16px', border: '1px solid #ddd', borderRadius: '8px', maxWidth: '500px' }}>
      <button
        onClick={startMeeting}
        disabled={loading}
        style={{ padding: '8px 16px', fontSize: '14px', cursor: 'pointer', backgroundColor: '#5558AF', color: 'white', border: 'none', borderRadius: '6px' }}
      >
        {loading ? 'Redirecting to Microsoft...' : '🎥 Start / Join Teams Session'}
      </button>

      {error && (
        <p style={{ color: 'red', marginTop: '10px', fontSize: '13px' }}>{error}</p>
      )}

      {joinLink && (
        <div style={{ marginTop: '12px', wordBreak: 'break-word' }}>
          <p style={{ fontSize: '14px', marginBottom: '6px' }}>✅ Meeting ready! Click the link below to join:</p>
          <a href={joinLink} target="_blank" rel="noopener noreferrer" style={{ color: '#5558AF', fontSize: '13px' }}>
            {joinLink}
          </a>
        </div>
      )}
    </div>
  );
};

export default TeamsSession;
