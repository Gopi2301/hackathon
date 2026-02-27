import { useState, useRef, useCallback, useEffect } from 'react';
import { supabase } from '../supabase';
import { Camera, Image, Zap } from 'lucide-react';

type Phase = 'idle' | 'preview' | 'analyzing' | 'result';

interface Particle {
    id: number;
    x: number;
    color: string;
    delay: number;
    duration: number;
    size: number;
}

const COLORS = ['#2ECC71', '#F4C430', '#FF8C42', '#4DA6FF', '#ff6b9d', '#badc58'];

function generateParticles(count: number): Particle[] {
    return Array.from({ length: count }, (_, i) => ({
        id: i,
        x: Math.random() * 100,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        delay: Math.random() * 0.8,
        duration: 1.2 + Math.random() * 0.8,
        size: 6 + Math.random() * 8,
    }));
}

// ─── Torch / Flash ────────────────────────────────────────────────────────────
// Kept at module scope so we share one stream across renders.
let _torchStream: MediaStream | null = null;

async function enableTorch(): Promise<boolean> {
    try {
        if (!navigator.mediaDevices?.getUserMedia) return false;

        // Reuse existing stream if alive
        if (!_torchStream || _torchStream.getTracks().every(t => t.readyState === 'ended')) {
            _torchStream = await navigator.mediaDevices.getUserMedia({
                video: { facingMode: 'environment' },
            });
        }

        const track = _torchStream.getVideoTracks()[0];
        if (!track) return false;

        // @ts-expect-error – torch not in TS defs yet
        const caps: { torch?: boolean } = track.getCapabilities?.() ?? {};
        if (!caps.torch) return false;

        // @ts-expect-error – torch constraint
        await track.applyConstraints({ advanced: [{ torch: true }] });
        return true;
    } catch {
        return false;
    }
}

async function disableTorch(): Promise<void> {
    if (!_torchStream) return;
    try {
        const track = _torchStream.getVideoTracks()[0];
        if (track) {
            // @ts-expect-error – torch constraint
            await track.applyConstraints({ advanced: [{ torch: false }] });
        }
    } catch { /* silent */ }
    _torchStream.getTracks().forEach(t => t.stop());
    _torchStream = null;
}
// ─────────────────────────────────────────────────────────────────────────────

/** Derive a safe file extension from a File, defaulting to jpg */
function safeExt(file: File): string {
    const mime = file.type; // e.g. "image/jpeg"
    const fromMime: Record<string, string> = {
        'image/jpeg': 'jpg',
        'image/jpg': 'jpg',
        'image/png': 'png',
        'image/webp': 'webp',
        'image/heic': 'heic',
        'image/heif': 'heif',
    };
    if (fromMime[mime]) return fromMime[mime];
    const nameParts = file.name.split('.');
    return nameParts.length > 1 ? nameParts.pop()! : 'jpg';
}

export default function Upload() {
    const [phase, setPhase] = useState<Phase>('idle');
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const [storedFile, setStoredFile] = useState<File | null>(null);
    const [points, setPoints] = useState(0);
    const [unlockedBadge, setUnlockedBadge] = useState<string | null>(null);
    const [schoolMilestone, setSchoolMilestone] = useState<string | null>(null);
    const [particles, setParticles] = useState<Particle[]>([]);
    const [flashOn, setFlashOn] = useState(false);           // true = torch / screen ON
    const [torchAvail, setTorchAvail] = useState<boolean | null>(null); // null = not yet tried
    const [screenFlash, setScreenFlash] = useState(false);   // CSS screen-flash pulse
    const [uploadError, setUploadError] = useState('');

    const fileInputRef = useRef<HTMLInputElement>(null);
    const cameraInputRef = useRef<HTMLInputElement>(null);
    // Use a ref so the cleanup always sees the latest flashOn value (fix stale closure)
    const flashOnRef = useRef(false);
    flashOnRef.current = flashOn;

    // ── Cleanup torch on unmount ────────────────────────────────────────────────
    useEffect(() => {
        return () => {
            if (flashOnRef.current) disableTorch();
        };
    }, []); // safe: reads ref, not stale state

    // ── Image selection ─────────────────────────────────────────────────────────
    const handleImageSelect = useCallback((file: File) => {
        // Revoke previous blob URL to avoid memory leak
        setPreviewUrl(prev => { if (prev?.startsWith('blob:')) URL.revokeObjectURL(prev); return null; });
        const url = URL.createObjectURL(file);
        setPreviewUrl(url);
        setStoredFile(file);
        setPhase('preview');
        setUploadError('');
    }, []);

    const handleGalleryClick = () => fileInputRef.current?.click();
    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) handleImageSelect(file);
        // Reset so same file can be re-selected
        e.target.value = '';
    };

    const handleCapture = async () => {
        // IMPORTANT: release any active torch stream first.
        // Two concurrent camera sessions (torch stream + camera capture input)
        // cause the camera UI to stay open after a photo is taken.
        if (flashOnRef.current) {
            await disableTorch();
            setFlashOn(false);
            // Give the OS a moment to fully release the camera hardware
            await new Promise(res => setTimeout(res, 80));
        }
        cameraInputRef.current?.click();
    };

    const handleCameraFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) handleImageSelect(file);
        e.target.value = '';
    };

    // ── Flash / Torch ────────────────────────────────────────────────────────────
    const handleFlashClick = async () => {
        const next = !flashOn;

        if (torchAvail === true) {
            // Hardware torch supported — actually control it
            if (next) {
                await enableTorch();
            } else {
                await disableTorch();
            }
            setFlashOn(next);
            return;
        }

        if (torchAvail === false) {
            // No hardware torch — toggle the highlighted state,
            // fire a screen-blink only when turning ON
            if (next) {
                setScreenFlash(true);
                setTimeout(() => setScreenFlash(false), 120);
            }
            setFlashOn(next);
            return;
        }

        // First attempt — probe for hardware torch
        const ok = await enableTorch();
        if (ok) {
            setTorchAvail(true);
            setFlashOn(true);
        } else {
            setTorchAvail(false);
            // Turn ON the highlighted state + blink feedback
            setScreenFlash(true);
            setTimeout(() => setScreenFlash(false), 120);
            setFlashOn(true);
        }
    };


    // ── Analyze: upload → AI (simulated) → save record ─────────────────────────
    const handleAnalyze = async () => {
        if (phase !== 'preview' || !storedFile) return;
        setPhase('analyzing');
        setUploadError('');

        try {
            const { data: { session } } = await supabase.auth.getSession();
            const userId = session?.user?.id;

            // 1️⃣  Upload to Supabase Storage
            let publicUrl = previewUrl!; // local blob fallback
            if (userId) {
                const ext = safeExt(storedFile);
                const path = `${userId}/${Date.now()}.${ext}`;

                const { error: storageErr } = await supabase.storage
                    .from('waste-uploads')
                    .upload(path, storedFile, {
                        cacheControl: '3600',
                        upsert: false,
                        contentType: storedFile.type || `image/${ext}`,
                    });

                if (storageErr) throw storageErr;

                const { data: urlData } = supabase.storage
                    .from('waste-uploads')
                    .getPublicUrl(path);
                publicUrl = urlData.publicUrl;
            }

            // 2️⃣  Simulated AI delay — replace with Gemini call later
            await new Promise(res => setTimeout(res, 2200));

            // 3️⃣  Random points (AI will override this)
            const earned = Math.floor(Math.random() * 10) + 1;

            // 4️⃣  Persist upload record + process reward
            let unlockedBadgeVal = null;
            let schoolMilestoneVal = null;

            if (userId) {
                await supabase.from('uploads').insert({
                    user_id: userId,
                    storage_path: publicUrl,
                    public_url: publicUrl,
                    points_earned: earned,
                    ai_label: null, // filled by Gemini later
                });

                const { data, error } = await supabase.rpc('process_upload_reward', {
                    uid: userId,
                    earned: earned
                });

                if (!error && data) {
                    unlockedBadgeVal = data.badgeUnlocked;
                    schoolMilestoneVal = data.schoolMilestone;
                }
            }

            setPoints(earned);
            setUnlockedBadge(unlockedBadgeVal);
            setSchoolMilestone(schoolMilestoneVal);
            setParticles(generateParticles(30));
            setPhase('result');
        } catch (err) {
            console.error('[Upload] failed:', err);
            setUploadError('Oops! Could not save your upload. Please try again.');
            setPhase('preview');
        }
    };

    // Auto-trigger analysis as soon as the user picks or captures an image
    useEffect(() => {
        if (storedFile) handleAnalyze();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [storedFile]);

    // ── Reset ────────────────────────────────────────────────────────────────────
    const handleRetry = () => {
        // Revoke blob URL
        if (previewUrl?.startsWith('blob:')) URL.revokeObjectURL(previewUrl);
        setPhase('idle');
        setPreviewUrl(null);
        setStoredFile(null);
        setPoints(0);
        setUnlockedBadge(null);
        setSchoolMilestone(null);
        setParticles([]);
        setUploadError('');
    };

    // ── Render ───────────────────────────────────────────────────────────────────
    return (
        <div className="upload-page">

            {/* Screen-flash overlay — fires on non-torch devices */}
            {screenFlash && <div className="screen-flash-overlay" aria-hidden="true" />}

            {/* Decorative banner flags */}
            <div className="upload-banner-flags" aria-hidden="true">
                {['🏳️', '🎌', '🏳️', '🎌', '🏳️'].map((f, i) => (
                    <span key={i} className="flag-item" style={{ animationDelay: `${i * 0.15}s` }}>{f}</span>
                ))}
            </div>

            {/* Palm tree decorations */}
            <div className="palm-left" aria-hidden="true">🌴</div>
            <div className="palm-right" aria-hidden="true">🌴</div>

            {/* Header */}
            <div className="upload-header">
                <h1 className="upload-title">Capture Your Green Magic</h1>
            </div>

            {/* Camera / Preview / Analyzing / Result card */}
            <div className="camera-card">

                {phase === 'idle' && (
                    <div className="camera-idle" onClick={handleCapture}>
                        <Camera size={56} color="rgba(255,255,255,0.6)" />
                        <p className="camera-hint">Tap to capture your clean-up 📸</p>
                    </div>
                )}

                {phase === 'preview' && previewUrl && (
                    <div className="camera-preview-wrap">
                        <img src={previewUrl} alt="Captured waste" className="camera-preview-img" />
                        <div className="preview-overlay">
                            <span className="preview-ai-label">Ready to analyze ✨</span>
                        </div>
                    </div>
                )}

                {phase === 'analyzing' && (
                    <div className="camera-analyzing">
                        {previewUrl && (
                            <img src={previewUrl} alt="Analyzing" className="camera-preview-img analyzing-blur" />
                        )}
                        <div className="analyzing-overlay">
                            <div className="ai-spinner" />
                            <span className="analyzing-text">AI is checking your clean-up magic… ✨</span>
                        </div>
                    </div>
                )}

                {phase === 'result' && (
                    <div className="camera-result-wrap">
                        {previewUrl && (
                            <img src={previewUrl} alt="Result" className="camera-preview-img" />
                        )}
                        {particles.map(p => (
                            <div
                                key={p.id}
                                className="confetti-particle"
                                style={{
                                    left: `${p.x}%`,
                                    background: p.color,
                                    width: p.size,
                                    height: p.size,
                                    animationDelay: `${p.delay}s`,
                                    animationDuration: `${p.duration}s`,
                                }}
                            />
                        ))}
                        <div className="points-badge-wrap">
                            <div className="points-number">+{points} ⭐</div>
                            <div className="points-label">Green Points</div>
                        </div>
                    </div>
                )}
            </div>

            {/* Error banner */}
            {uploadError && <div className="upload-error">{uploadError}</div>}

            {/* Action row — Gallery | Capture | Flash */}
            <div className="action-row">

                {/* Gallery */}
                <button className="action-side-btn" onClick={handleGalleryClick} aria-label="Open Gallery">
                    <div className="action-side-icon">
                        <Image size={28} color="#2c3e50" />
                    </div>
                    <span className="action-side-label">Gallery 🌈</span>
                </button>

                {/* Central capture / analyze button */}
                <button
                    className={`capture-btn ${phase === 'preview' ? 'capture-btn--ready' : ''}`}
                    onClick={phase === 'preview' ? handleAnalyze : handleCapture}
                    disabled={phase === 'analyzing'}
                    aria-label={phase === 'preview' ? 'Analyze image' : 'Open camera'}
                >
                    <Camera size={36} color="white" />
                </button>

                {/* Flash — real torch on mobile w/ screen-flash fallback */}
                <button
                    className="action-side-btn"
                    onClick={handleFlashClick}
                    aria-label={flashOn ? 'Turn flash off' : 'Turn flash on'}
                >
                    <div className={`action-side-icon ${flashOn || screenFlash ? 'flash-active' : ''}`}>
                        <Zap size={28} color={flashOn || screenFlash ? '#F4C430' : '#2c3e50'} />
                    </div>
                    <span className="action-side-label">Flash ⚡</span>
                </button>
            </div>


            {/* Result state */}
            {phase === 'result' && (
                <div className="result-actions">
                    <div className="result-msg">Super Work! 🌟 You earned <strong>{points} Green Points!</strong></div>
                    {unlockedBadge && (
                        <div className="badge-unlock-msg" style={{ background: '#f9ca24', color: '#2d3436', padding: '6px 14px', borderRadius: '20px', fontSize: '0.85rem', fontWeight: 700, marginTop: '4px', animation: 'pointsPop 0.5s ease' }}>
                            New Badge Unlocked: {unlockedBadge} 🎉
                        </div>
                    )}
                    {schoolMilestone && (
                        <div className="school-milestone-msg" style={{ background: '#4DA6FF', color: 'white', padding: '6px 14px', borderRadius: '20px', fontSize: '0.85rem', fontWeight: 700, marginTop: '4px', animation: 'pointsPop 0.6s ease' }}>
                            School Milestone: {schoolMilestone} 🏫
                        </div>
                    )}
                    <button className="analyze-cta-btn retry-btn" style={{ marginTop: '8px' }} onClick={handleRetry}>
                        📸 Upload Another
                    </button>
                </div>
            )}

            {/* Hidden file inputs */}
            <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                style={{ display: 'none' }}
                onChange={handleFileChange}
            />
            <input
                ref={cameraInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                style={{ display: 'none' }}
                onChange={handleCameraFileChange}
            />

        </div>
    );
}
