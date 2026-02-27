import { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { type User, type Session, type AuthChangeEvent } from '@supabase/supabase-js';
import { supabase } from './supabase';
import Login from './components/Login';
import PWABadge from './components/PWABadge';

// Placeholder standard app layout
function Dashboard() {
  return (
    <div style={{ padding: '20px', textAlign: 'center' }}>
      <h1>Welcome Green Hero!</h1>
      <p>Dashboard coming soon...</p>
      <button onClick={() => supabase.auth.signOut()} className="btn-primary" style={{ marginTop: '20px' }}>Sign Out</button>
    </div>
  );
}

function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }: { data: { session: Session | null } }) => {
      setUser(session?.user ?? null);
      setLoading(false);
    });

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event: AuthChangeEvent, session: Session | null) => {
      setUser(session?.user ?? null);
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  if (loading) {
    return <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>Loading...</div>;
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={!user ? <Login /> : <Navigate to="/" />} />
        <Route path="/" element={user ? <Dashboard /> : <Navigate to="/login" />} />
      </Routes>
      <PWABadge />
    </BrowserRouter>
  );
}

export default App;
