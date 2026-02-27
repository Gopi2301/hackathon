import { useState } from 'react';
import { Leaf, GraduationCap, Rocket, Star, Download } from 'lucide-react';
import { supabase } from '../supabase';
import { usePWAInstall } from '../hooks/usePWAInstall';

export default function Login() {
  const [name, setName] = useState('');
  const [studentClass, setStudentClass] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { isInstallable, installPWA } = usePWAInstall();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !studentClass) {
      setError('Please provide both name and class.');
      return;
    }

    setError('');
    setLoading(true);

    try {
      const { data: authData, error: authError } = await supabase.auth.signInAnonymously();

      if (authError) throw authError;
      if (!authData.user) throw new Error('No user data returned');

      const user = authData.user;

      // Save user profile to Supabase 'users' table
      const { error: dbError } = await supabase
        .from('users')
        .upsert({
          id: user.id,
          name: name.trim(),
          class: studentClass,
          points: 0,
        });

      if (dbError) throw dbError;

      // Navigation is handled in App.tsx via onAuthStateChange
    } catch (err: unknown) {
      console.error(err);
      if (err instanceof Error) {
        setError(err.message || 'Failed to sign in. Please try again.');
      } else {
        setError('Failed to sign in. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-logo-container">
        <img src="/assets/logo.png" alt="Madurai Green Champs" className="auth-logo transparent-logo" />
      </div>

      <div className="auth-header">
        <h1 className="auth-title">Vanakkam Green Hero! 🌿</h1>
        <p className="auth-subtitle">
          Track your eco-actions, earn points, and win rewards for a greener Madurai!
        </p>
      </div>

      {error && (
        <div style={{
          color: 'var(--error)',
          marginBottom: '20px',
          fontSize: '0.9rem',
          textAlign: 'center',
          fontWeight: '600',
          background: 'rgba(235, 77, 75, 0.1)',
          padding: '10px',
          borderRadius: '12px',
          width: '100%',
          maxWidth: '340px'
        }}>
          {error}
        </div>
      )}

      <form onSubmit={handleLogin} className="login-form">
        <div className="input-pill-group">
          <Leaf className="input-icon" size={20} />
          <label className="input-pill-label">Your Name</label>
          <input
            id="name"
            type="text"
            className="input-pill"
            placeholder="Enter your name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            disabled={loading}
            required
          />
        </div>

        <div className="input-pill-group">
          <GraduationCap className="input-icon" size={20} />
          <label className="input-pill-label">Class</label>
          <select
            id="class"
            className="input-pill select-pill"
            value={studentClass}
            onChange={(e) => setStudentClass(e.target.value)}
            disabled={loading}
            required
          >
            <option value="" disabled>Select your class</option>
            {['6A', '6B', '7A', '7B', '8A', '8B', '9A', '9B', '10A', '10B'].map(c => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>

        <button
          type="submit"
          className="btn-mission"
          disabled={loading}
        >
          {loading ? 'Starting...' : (
            <>
              Start My Green Mission <Rocket size={20} />
            </>
          )}
        </button>

        {isInstallable && (
          <button
            type="button"
            className="btn-install"
            onClick={installPWA}
            style={{
              width: '100%',
              marginTop: '12px',
              background: 'white',
              color: 'var(--primary)',
              border: '2px solid var(--primary)',
              padding: '12px',
              borderRadius: 'var(--radius-full)',
              fontSize: '0.95rem',
              fontWeight: '600',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              boxShadow: 'var(--shadow-sm)'
            }}
          >
            Install Green Hero App <Download size={18} />
          </button>
        )}
      </form>

      <div className="auth-footer">
        <div className="footer-points">
          🌿 <Star size={16} fill="var(--accent)" color="var(--accent)" />
          Earn Green Points, Unlock Badges!
          <Star size={16} fill="var(--accent)" color="var(--accent)" /> 🌿
        </div>
        <a href="#" className="footer-help">Need help or forgotten details?</a>
      </div>
    </div>
  );
}
