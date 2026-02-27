import { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { type User, type Session, type AuthChangeEvent } from '@supabase/supabase-js';
import { supabase } from './supabase';
import Login from './components/Login';
import Upload from './components/Upload';
import PWABadge from './components/PWABadge';
import Leaderboard from './components/Leaderboard';

import Layout from './components/Layout';

function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }: { data: { session: Session | null } }) => {
      setUser(session?.user ?? null);
      setLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event: AuthChangeEvent, session: Session | null) => {
      setUser(session?.user ?? null);
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  if (loading) {
    return (
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        height: '100vh',
        background: 'linear-gradient(180deg, #b8f0a0 0%, #d4f5b0 100%)',
        fontSize: '1.5rem'
      }}>
        🌿 Loading...
      </div>
    );
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={!user ? <Login /> : <Navigate to="/" />} />

        <Route path="/" element={user ? <Layout /> : <Navigate to="/login" />}>
          <Route index element={<Upload />} />
          <Route path="leaderboard" element={<Leaderboard />} />
          <Route path="initiatives" element={<div style={{ padding: '2rem', textAlign: 'center' }}>Initiatives Coming Soon 🌳</div>} />
          <Route path="rewards" element={<div style={{ padding: '2rem', textAlign: 'center' }}>Rewards Coming Soon 🎁</div>} />
          <Route path="profile" element={<div style={{ padding: '2rem', textAlign: 'center' }}>Profile Coming Soon 👤</div>} />
        </Route>
      </Routes>
      <PWABadge />
    </BrowserRouter>
  );
}

export default App;
