import { useState } from 'react';
import { Leaf } from 'lucide-react';
import { supabase } from '../supabase';

export default function Login() {
  const [name, setName] = useState('');
  const [studentClass, setStudentClass] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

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
    <div className="auth-container">
      <div className="card">
        <div className="hero-header">
          <div className="hero-icon">
            <Leaf size={32} />
          </div>
          <h1 className="hero-title">Green Hero</h1>
          <p className="hero-subtitle">Join the Clean & Green Challenge</p>
        </div>

        {error && <div style={{ color: 'var(--error)', marginBottom: '16px', fontSize: '0.875rem', textAlign: 'center' }}>{error}</div>}

        <form onSubmit={handleLogin}>
          <div className="input-group">
            <label htmlFor="name" className="input-label">Student Name</label>
            <input
              id="name"
              type="text"
              className="form-input"
              placeholder="Enter your full name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={loading}
              required
            />
          </div>

          <div className="input-group">
            <label htmlFor="class" className="input-label">Class</label>
            <select
              id="class"
              className="form-input"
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
            className="btn-primary"
            disabled={loading}
          >
            {loading ? 'Joining...' : 'Start Challenge'}
          </button>
        </form>
      </div>
    </div>
  );
}
