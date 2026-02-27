import { useState, useEffect } from 'react';
import { supabase } from '../supabase';

interface UserRank {
    id: string;
    name: string;
    roll_no: string;
    points: number;
    badges: string[];
}

export default function Leaderboard() {
    const [users, setUsers] = useState<UserRank[]>([]);
    const [loading, setLoading] = useState(true);
    const [currentUserRank, setCurrentUserRank] = useState<number | null>(null);
    const [currentUserPoints, setCurrentUserPoints] = useState<number | null>(null);

    useEffect(() => {
        const fetchLeaderboard = async () => {
            const { data: { session } } = await supabase.auth.getSession();

            const { data, error } = await supabase
                .from('users')
                .select('id, name, roll_no, points, badges')
                .order('points', { ascending: false });

            if (!error && data) {
                const typedData = data as UserRank[];

                // Find global rank
                if (session?.user?.id) {
                    const myIndex = typedData.findIndex(u => u.id === session.user.id);
                    if (myIndex !== -1) {
                        setCurrentUserRank(myIndex + 1);
                        setCurrentUserPoints(typedData[myIndex].points);
                    }
                }

                setUsers(typedData.slice(0, 10)); // Top 10 for display
            }
            setLoading(false);
        };

        fetchLeaderboard();
    }, []);

    // Extract exactly 3 for the podium 
    // Data is sorted logically [1st, 2nd, 3rd]...
    // We want visually [2nd, 1st, 3rd] for the podium flex layout
    const originalTop3 = users.slice(0, 3);
    const top3 = originalTop3.length === 3
        ? [originalTop3[1], originalTop3[0], originalTop3[2]] // silver, gold, bronze
        : originalTop3; // fallback if < 3 users

    const rest = users.slice(3, 10);

    const getRankStyle = (user: UserRank) => {
        const idx = originalTop3.indexOf(user);
        if (idx === 0) return 'gold-podium';
        if (idx === 1) return 'silver-podium';
        if (idx === 2) return 'bronze-podium';
        return '';
    };

    const isGold = (user: UserRank) => originalTop3.indexOf(user) === 0;

    const getNextThresholdMsg = (points: number | null) => {
        if (points === null) return null;
        if (points < 100) return `🌟 ${100 - points} points to Green Starter`;
        if (points < 300) return `🌟 ${300 - points} points to Eco Friend`;
        if (points < 700) return `🌟 ${700 - points} points to Temple Protector`;
        if (points < 1000) return `🌟 ${1000 - points} points to Green Champion`;
        return "🎉 You are a Top Champion!";
    };

    return (
        <div className="leaderboard-page">
            {/* Background design */}
            <div className="temple-watermark" aria-hidden="true">🛕</div>
            <div className="leaf-watermark leaf-1" aria-hidden="true">🌿</div>
            <div className="leaf-watermark leaf-2" aria-hidden="true">🌿</div>

            {/* Header */}
            <div className="leaderboard-header">
                <div>
                    <h1 className="leaderboard-title">Madurai Green Champs Ranking 🏆</h1>
                </div>
                <button className="header-rewards-btn">Rewards</button>
            </div>

            {loading ? (
                <div className="leaderboard-loading">Loading Rankings... 🌱</div>
            ) : (
                <div className="leaderboard-content animate-fade-in">

                    {/* Top 3 Podium Section */}
                    <div className="podium-section">
                        {top3.map((u) => (
                            <div key={u.id} className={`podium-column ${getRankStyle(u)}`}>
                                <div className="podium-avatar-wrapper">
                                    <div className="podium-avatar">
                                        {isGold(u) && <span className="podium-crown">👑</span>}
                                        <div className="avatar-placeholder">{u.name?.charAt(0) || 'U'}</div>
                                    </div>
                                </div>
                                <div className="podium-details">
                                    <div className="podium-name">{u.name}</div>
                                    <div className="podium-school">
                                        <span className="school-badge-icon">🎖️</span> Roll No {u.roll_no || '-'}, Madurai School
                                    </div>
                                </div>
                                <div className="podium-points-block">
                                    {u.points.toLocaleString()} Points
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Inline Tree & Current User Rank */}
                    <div className="tree-container">
                        <svg className="tree-svg" viewBox="0 0 400 300" preserveAspectRatio="xMidYMax meet" xmlns="http://www.w3.org/2000/svg">
                            {/* Simple stylized SVG tree matching design logic */}
                            <path d="M180,300 C180,250 160,200 130,160 C150,170 170,180 180,200 C185,150 200,80 200,80" stroke="#715C3E" strokeWidth="30" fill="none" strokeLinecap="round" />
                            <path d="M220,300 C220,250 240,200 270,160 C250,170 230,180 220,200 C215,150 200,80 200,80" stroke="#715C3E" strokeWidth="30" fill="none" strokeLinecap="round" />

                            {/* Winding path */}
                            <path d="M190,300 C190,260 220,240 210,180 C200,120 200,80 200,80" stroke="#A9D18E" strokeWidth="20" fill="none" />

                            {/* Leaves */}
                            <circle cx="200" cy="80" r="60" fill="#549E4A" opacity="0.9" />
                            <circle cx="140" cy="120" r="50" fill="#70B759" opacity="0.9" />
                            <circle cx="260" cy="120" r="50" fill="#60AA50" opacity="0.9" />
                            <circle cx="100" cy="180" r="40" fill="#70B759" opacity="0.9" />
                            <circle cx="300" cy="180" r="40" fill="#549E4A" opacity="0.9" />
                        </svg>

                        <div className="tree-slogan">Climb the tree to<br />reach the top!</div>

                        {currentUserRank && (
                            <div className="user-floating-rank" style={{ flexDirection: 'column', gap: '4px', padding: '8px 12px' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    <div className="user-floating-avatar">U</div>
                                    <span>You: Rank <strong style={{ color: '#2ECC71' }}>{currentUserRank}</strong></span>
                                </div>
                                <div style={{ fontSize: '0.75rem', color: '#6A8E23', fontWeight: 600, background: 'rgba(255,255,255,0.7)', padding: '2px 8px', borderRadius: '12px' }}>
                                    {getNextThresholdMsg(currentUserPoints)}
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Scrollable List for 4 - 10 */}
                    <div className="ranking-list">
                        {rest.map((u, i) => {
                            const rank = i + 4;
                            return (
                                <div key={u.id} className="list-rank-row">
                                    <div className="list-rank-number">{rank}.</div>
                                    <div className="list-rank-avatar">{u.name?.charAt(0) || 'U'}</div>
                                    <div className="list-rank-info">
                                        <span className="list-rank-name">{u.name}</span>
                                        <span className="list-separator">|</span>
                                        <span className="list-rank-class">Roll No {u.roll_no || '-'}, Madurai School</span>
                                    </div>
                                    <div className="list-rank-points">{u.points.toLocaleString()} Points</div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

        </div>
    );
}
