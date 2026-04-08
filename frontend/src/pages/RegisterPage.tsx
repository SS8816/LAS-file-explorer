import { useState, FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

const strataCSS = `
  @keyframes gradientShift {
    0%   { background-color: #1a1a2e; }
    33%  { background-color: #16213e; }
    66%  { background-color: #1f2d3d; }
    100% { background-color: #1a1f35; }
  }
  @keyframes strataFloat {
    0%   { transform: translateX(0) skewY(-0.3deg); }
    50%  { transform: translateX(1.5%) skewY(0.2deg); }
    100% { transform: translateX(-1%) skewY(-0.1deg); }
  }
  @keyframes scanDown {
    0%   { top: -2px; opacity: 0; }
    5%   { opacity: 1; }
    95%  { opacity: 0.6; }
    100% { top: 100%; opacity: 0; }
  }
  .auth-bg-anim { animation: gradientShift 10s ease infinite alternate; }
  .strata-1  { animation: strataFloat 28s linear infinite; }
  .strata-2  { animation: strataFloat 34s linear infinite; }
  .strata-3  { animation: strataFloat 22s linear infinite; }
  .strata-4  { animation: strataFloat 40s linear infinite; }
  .strata-5  { animation: strataFloat 18s linear infinite; }
  .strata-6  { animation: strataFloat 32s linear infinite; }
  .strata-7  { animation: strataFloat 25s linear infinite; }
  .strata-8  { animation: strataFloat 38s linear infinite; }
  .strata-9  { animation: strataFloat 20s linear infinite; }
  .strata-10 { animation: strataFloat 45s linear infinite; }
  .strata-11 { animation: strataFloat 16s linear infinite; }
  .scan-anim { animation: scanDown 12s ease-in-out infinite; }
  .auth-input-dark {
    width: 100%;
    box-sizing: border-box;
    background: rgba(255,255,255,0.07);
    border: 1px solid rgba(255,255,255,0.12);
    border-radius: 10px;
    padding: 11px 14px;
    color: rgba(255,255,255,0.85);
    font-size: 14px;
    outline: none;
    transition: border-color 0.2s;
  }
  .auth-input-dark::placeholder { color: rgba(255,255,255,0.28); }
  .auth-input-dark:focus { border-color: rgba(193,98,47,0.6); }
`;

const strataLayers = [
  { cls: 'strata-1',  height: 18, top: '6%',  bg: 'rgba(180,100,60,0.06)',  border: 'rgba(180,100,60,0.15)' },
  { cls: 'strata-2',  height: 10, top: '12%', bg: 'rgba(120,80,40,0.05)',   border: 'rgba(255,255,255,0.04)' },
  { cls: 'strata-3',  height: 22, top: '19%', bg: 'rgba(90,130,160,0.06)',  border: 'rgba(90,130,160,0.12)' },
  { cls: 'strata-4',  height: 8,  top: '26%', bg: 'rgba(200,160,80,0.05)',  border: 'rgba(200,160,80,0.1)' },
  { cls: 'strata-5',  height: 30, top: '33%', bg: 'rgba(60,90,120,0.07)',   border: 'rgba(60,90,120,0.14)' },
  { cls: 'strata-6',  height: 12, top: '43%', bg: 'rgba(160,90,50,0.06)',   border: 'rgba(160,90,50,0.12)' },
  { cls: 'strata-7',  height: 20, top: '52%', bg: 'rgba(80,110,140,0.05)',  border: 'rgba(255,255,255,0.03)' },
  { cls: 'strata-8',  height: 14, top: '61%', bg: 'rgba(190,130,70,0.07)',  border: 'rgba(190,130,70,0.13)' },
  { cls: 'strata-9',  height: 26, top: '70%', bg: 'rgba(50,80,110,0.06)',   border: 'rgba(50,80,110,0.12)' },
  { cls: 'strata-10', height: 9,  top: '80%', bg: 'rgba(210,150,80,0.05)',  border: 'rgba(210,150,80,0.1)' },
  { cls: 'strata-11', height: 24, top: '88%', bg: 'rgba(100,140,160,0.06)', border: 'rgba(100,140,160,0.12)' },
];

const depthTicks = ['1200', '1450', '1680', '1920', '2150', '2380', '2610'];

const RegisterPage = () => {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (password !== confirm) { setError('Passwords do not match.'); return; }
    if (password.length < 8) { setError('Password must be 8+ characters.'); return; }
    if (!agreed) { setError('Please accept the terms to continue.'); return; }
    setLoading(true);
    try {
      await register(email, password);
      navigate('/');
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <style>{strataCSS}</style>
      <div
        className="auth-bg-anim"
        style={{
          minHeight: '100vh',
          width: '100%',
          position: 'relative',
          overflow: 'hidden',
          backgroundColor: '#1a1a2e',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {/* Strata layers */}
        {strataLayers.map((layer) => (
          <div
            key={layer.cls}
            className={layer.cls}
            style={{
              position: 'absolute',
              left: '-5%',
              width: '110%',
              height: layer.height,
              top: layer.top,
              background: layer.bg,
              borderTop: `1px solid ${layer.border}`,
              borderRadius: '50% 50% 0 0 / 8px 8px 0 0',
            }}
          />
        ))}

        {/* Scan line */}
        <div
          className="scan-anim"
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            height: 2,
            background: 'linear-gradient(90deg, transparent, rgba(200,120,60,0.15), rgba(200,120,60,0.3), rgba(200,120,60,0.15), transparent)',
            pointerEvents: 'none',
          }}
        />

        {/* Depth ticks */}
        <div style={{
          position: 'absolute',
          left: 24,
          top: 0,
          bottom: 0,
          width: 60,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-around',
          padding: '20px 0',
        }}>
          {depthTicks.map((tick) => (
            <div key={tick} style={{ display: 'flex', alignItems: 'center', gap: 6, opacity: 0.35 }}>
              <span style={{ fontFamily: "'Courier New', monospace", fontSize: 9, color: 'rgba(180,200,220,0.8)', letterSpacing: '0.5px' }}>
                {tick}
              </span>
              <div style={{ height: 1, width: 10, background: 'rgba(180,200,220,0.5)' }} />
            </div>
          ))}
        </div>

        {/* Logo top-left */}
        <div style={{ position: 'absolute', top: 20, left: 20, display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{ width: 28, height: 28, background: '#C15F3C', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="16" height="16" viewBox="0 0 20 20" fill="none">
              <rect x="2" y="13" width="4" height="5" rx="0.5" fill="white" opacity="0.9" />
              <rect x="8" y="8" width="4" height="10" rx="0.5" fill="white" opacity="0.9" />
              <rect x="14" y="4" width="4" height="14" rx="0.5" fill="white" opacity="0.9" />
            </svg>
          </div>
          <span style={{ color: 'rgba(255,255,255,0.7)', fontSize: 13, fontWeight: 500, letterSpacing: '0.3px' }}>LogMind</span>
        </div>

        {/* Auth card */}
        <div style={{
          background: 'rgba(255,255,255,0.06)',
          border: '1px solid rgba(255,255,255,0.1)',
          borderRadius: 16,
          padding: '36px 40px',
          width: '100%',
          maxWidth: 400,
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
          position: 'relative',
          zIndex: 10,
          margin: '0 16px',
        }}>
          {/* Icon */}
          <div style={{ textAlign: 'center', marginBottom: 24 }}>
            <div style={{ width: 52, height: 52, background: '#C15F3C', borderRadius: 14, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: 14 }}>
              <svg width="26" height="26" viewBox="0 0 26 26" fill="none">
                <rect x="3" y="18" width="4" height="6" rx="0.5" fill="white" opacity="0.9" />
                <rect x="11" y="11" width="4" height="13" rx="0.5" fill="white" opacity="0.9" />
                <rect x="19" y="5" width="4" height="19" rx="0.5" fill="white" opacity="0.9" />
              </svg>
            </div>
            <h1 style={{ color: 'rgba(255,255,255,0.92)', fontSize: 20, fontWeight: 600, margin: '0 0 4px' }}>Create Account</h1>
            <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: 13, margin: 0 }}>Start analysing your well data</p>
          </div>

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div>
              <label style={{ display: 'block', fontSize: 12, color: 'rgba(255,255,255,0.5)', marginBottom: 6, fontWeight: 500 }}>Email</label>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com" required className="auth-input-dark" />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 12, color: 'rgba(255,255,255,0.5)', marginBottom: 6, fontWeight: 500 }}>Password</label>
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)}
                placeholder="Min. 8 characters" required className="auth-input-dark" />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 12, color: 'rgba(255,255,255,0.5)', marginBottom: 6, fontWeight: 500 }}>Confirm Password</label>
              <input type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)}
                placeholder="Repeat password" required className="auth-input-dark" />
            </div>

            {/* T&C checkbox */}
            <label style={{ display: 'flex', alignItems: 'flex-start', gap: 10, cursor: 'pointer', marginTop: 2 }}>
              <input
                type="checkbox"
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
                style={{ marginTop: 2, accentColor: '#C15F3C', width: 14, height: 14, flexShrink: 0 }}
              />
              <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.4)', lineHeight: 1.5 }}>
                I agree to the{' '}
                <Link to="/terms" target="_blank" rel="noopener noreferrer"
                  style={{ color: '#C15F3C', textDecoration: 'underline', fontWeight: 500 }}>
                  Terms & Conditions
                </Link>
                , including data processing and AI usage disclosure.
              </span>
            </label>

            {error && (
              <div style={{ background: 'rgba(220,38,38,0.15)', border: '1px solid rgba(220,38,38,0.3)', borderRadius: 8, padding: '10px 14px' }}>
                <p style={{ color: '#FCA5A5', fontSize: 13, margin: 0 }}>{error}</p>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              style={{
                width: '100%',
                background: loading ? 'rgba(193,98,47,0.5)' : '#C15F3C',
                border: 'none',
                borderRadius: 10,
                padding: '12px',
                color: '#fff',
                fontSize: 15,
                fontWeight: 500,
                cursor: loading ? 'not-allowed' : 'pointer',
                marginTop: 4,
                transition: 'background 0.2s',
              }}
              onMouseOver={(e) => { if (!loading) (e.currentTarget.style.background = '#A44F30'); }}
              onMouseOut={(e) => { if (!loading) (e.currentTarget.style.background = '#C15F3C'); }}
            >
              {loading ? 'Creating account…' : 'Create Account'}
            </button>
          </form>

          <p style={{ marginTop: 20, textAlign: 'center', fontSize: 13, color: 'rgba(255,255,255,0.35)' }}>
            Already have an account?{' '}
            <Link to="/login" style={{ color: '#C15F3C', fontWeight: 500, textDecoration: 'none' }}>
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </>
  );
};

export default RegisterPage;
