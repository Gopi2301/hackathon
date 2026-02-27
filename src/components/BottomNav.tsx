import { useNavigate, useLocation } from 'react-router-dom';
import { Trophy, Leaf, Gift, User, TreeDeciduous } from 'lucide-react';

export default function BottomNav() {
    const navigate = useNavigate();
    const location = useLocation();

    const path = location.pathname;
    const activeTab = path === '/' ? 'home' : path.substring(1);

    return (
        <nav className="bottom-nav">
            <button className={`bottom-nav-item ${activeTab === 'home' ? 'active' : ''}`}
                onClick={() => navigate('/')}>
                <TreeDeciduous size={24} /><span>Home</span>
            </button>
            <button className={`bottom-nav-item ${activeTab === 'leaderboard' ? 'active' : ''}`}
                onClick={() => navigate('/leaderboard')}>
                <Trophy size={24} /><span>Leaderboard</span>
            </button>
            <button className={`bottom-nav-item ${activeTab === 'initiatives' ? 'active' : ''}`}
                onClick={() => navigate('/initiatives')}>
                <Leaf size={24} /><span>Initiatives</span>
            </button>
            <button className={`bottom-nav-item ${activeTab === 'rewards' ? 'active' : ''}`}
                onClick={() => navigate('/rewards')}>
                <Gift size={24} /><span>Rewards</span>
            </button>
            <button className={`bottom-nav-item ${activeTab === 'profile' ? 'active' : ''}`}
                onClick={() => navigate('/profile')}>
                <User size={24} /><span>Profile</span>
            </button>
        </nav>
    );
}
