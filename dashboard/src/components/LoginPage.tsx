import React from 'react';

interface LoginPageProps {
  onLogin: (username: string, password: string) => { success: boolean; error?: string };
}

const LoginPage: React.FC<LoginPageProps> = ({ onLogin }) => {
  const [username, setUsername] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [isLoading, setIsLoading] = React.useState(false);
  const [error, setError] = React.useState('');
  const [showPassword, setShowPassword] = React.useState(false);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    if (!username || !password) {
      setError('Please enter both username and password');
      return;
    }
    
    setIsLoading(true);
    
    setTimeout(() => {
      const result = onLogin(username, password);
      setIsLoading(false);
      
      if (!result.success) {
        setError(result.error || 'Login failed');
      }
    }, 800);
  };

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'linear-gradient(135deg, #0a1628 0%, #1a2a3a 50%, #0d1f3c 100%)',
      fontFamily: 'Inter, system-ui, sans-serif',
    }}>
      <div style={{
        background: '#0f1726',
        borderRadius: '16px',
        boxShadow: '0 20px 60px rgba(0,0,0,0.5)',
        padding: '40px',
        width: '90%',
        maxWidth: '420px',
        border: '1px solid #1e293b',
      }}>
        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: '32px' }}>
          <div style={{
            width: '72px',
            height: '72px',
            margin: '0 auto 16px',
            background: 'linear-gradient(135deg, #00CCFF, #1e88e5)',
            borderRadius: '16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '36px',
            boxShadow: '0 0 30px rgba(0, 204, 255, 0.3)',
          }}>
            🛟
          </div>
          <h1 style={{ fontSize: '22px', fontWeight: 800, margin: 0, color: '#ffffff' }}>
            UAV-ASV Flood Response
          </h1>
          <p style={{ fontSize: '13px', color: '#94a3b8', margin: '8px 0 0' }}>
            Ground Station Command Center
          </p>
        </div>

        {/* Login Form */}
        <form onSubmit={handleLogin}>
          <div style={{ marginBottom: '20px' }}>
            <label style={{ fontSize: '11px', fontWeight: 600, color: '#94a3b8', display: 'block', marginBottom: '6px', letterSpacing: '1px' }}>
              USERNAME
            </label>
            <input
              type="text"
              value={username}
              onChange={e => setUsername(e.target.value)}
              placeholder="Enter username"
              style={{
                width: '100%',
                padding: '12px 16px',
                border: '2px solid #1e293b',
                borderRadius: '8px',
                fontSize: '14px',
                outline: 'none',
                background: '#0a0f1a',
                color: '#ffffff',
                transition: 'border-color 0.2s',
              }}
              onFocus={(e) => (e.target as HTMLInputElement).style.borderColor = '#00CCFF'}
              onBlur={(e) => (e.target as HTMLInputElement).style.borderColor = '#1e293b'}
            />
          </div>

          <div style={{ marginBottom: '24px' }}>
            <label style={{ fontSize: '11px', fontWeight: 600, color: '#94a3b8', display: 'block', marginBottom: '6px', letterSpacing: '1px' }}>
              PASSWORD
            </label>
            <div style={{ position: 'relative' }}>
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="Enter password"
                style={{
                  width: '100%',
                  padding: '12px 40px 12px 16px',
                  border: '2px solid #1e293b',
                  borderRadius: '8px',
                  fontSize: '14px',
                  outline: 'none',
                  background: '#0a0f1a',
                  color: '#ffffff',
                  transition: 'border-color 0.2s',
                }}
                onFocus={(e) => (e.target as HTMLInputElement).style.borderColor = '#00CCFF'}
                onBlur={(e) => (e.target as HTMLInputElement).style.borderColor = '#1e293b'}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                style={{
                  position: 'absolute',
                  right: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  fontSize: '18px',
                  color: '#94a3b8',
                }}
              >
                {showPassword ? '🙈' : '👁️'}
              </button>
            </div>
          </div>

          {error && (
            <div style={{
              padding: '10px',
              background: 'rgba(239, 68, 68, 0.1)',
              border: '1px solid rgba(239, 68, 68, 0.3)',
              borderRadius: '6px',
              color: '#F87171',
              fontSize: '13px',
              marginBottom: '16px',
            }}>
              ⚠️ {error}
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading}
            style={{
              width: '100%',
              padding: '14px',
              background: 'linear-gradient(135deg, #00CCFF, #1e88e5)',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              fontSize: '15px',
              fontWeight: 700,
              cursor: isLoading ? 'not-allowed' : 'pointer',
              transition: 'opacity 0.2s',
              opacity: isLoading ? 0.7 : 1,
              letterSpacing: '0.5px',
            }}
          >
            {isLoading ? '⏳ AUTHENTICATING...' : '🔐 SIGN IN'}
          </button>
        </form>

        {/* Demo credentials hint */}
        <div style={{
          marginTop: '20px',
          padding: '12px',
          background: 'rgba(0, 204, 255, 0.05)',
          borderRadius: '6px',
          border: '1px solid rgba(0, 204, 255, 0.15)',
        }}>
          <div style={{ fontSize: '10px', color: '#94a3b8', fontWeight: 600, letterSpacing: '1px', marginBottom: '6px' }}>
            AUTHORIZED OPERATORS
          </div>
          <div style={{ fontSize: '11px', color: '#64748b' }}>
            mahi • x • ResQ-Drishti-01
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;