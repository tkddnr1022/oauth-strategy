import { useState, useEffect, useCallback } from 'react';
import { User, DebugInfo, getCurrentUser, getDebugInfo, logout, getGoogleLoginUrl } from './api';

interface LogEntry {
  time: string;
  type: 'info' | 'success' | 'error' | 'warning';
  message: string;
}

const AUTH_FLOW_STEPS = [
  { title: "사용자가 'Google로 로그인' 버튼 클릭", desc: '클라이언트에서 서버의 /api/auth/google로 이동' },
  { title: 'state, code_verifier 생성', desc: '서버에서 CSRF 방지용 state와 PKCE용 code_verifier를 생성하여 세션에 저장' },
  { title: 'Google 인증 URL로 redirect', desc: 'state와 code_challenge(SHA256 해시)를 포함하여 Google로 리다이렉트' },
  { title: 'Google 로그인', desc: '사용자가 Google 계정으로 인증 진행' },
  { title: '서버로 callback', desc: 'authorization_code와 state를 포함하여 서버의 콜백 URL로 리다이렉트' },
  { title: 'state 검증', desc: '서버에서 세션에 저장된 state와 받은 state 비교 (CSRF 방지)' },
  { title: 'code → token 교환', desc: '서버에서 code_verifier를 포함하여 Google API로 토큰 교환 요청' },
  { title: '사용자 정보 조회', desc: '받은 access_token으로 Google에서 사용자 정보 조회' },
  { title: 'DB에 사용자 저장/조회', desc: '자체 데이터베이스에서 사용자 조회 또는 생성' },
  { title: 'JWT 생성', desc: '서버에서 자체 JWT 토큰 생성' },
  { title: 'Cookie 설정 + redirect', desc: 'Set-Cookie 헤더로 JWT 설정 후 프론트엔드로 리다이렉트' },
  { title: '로그인 완료', desc: '세션 생성 완료, 인증된 상태로 서비스 이용 가능' },
];

function App() {
  const [user, setUser] = useState<User | null>(null);
  const [debugInfo, setDebugInfo] = useState<DebugInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [currentStep, setCurrentStep] = useState(-1);

  const addLog = useCallback((type: LogEntry['type'], message: string) => {
    const time = new Date().toLocaleTimeString();
    setLogs((prev) => [...prev, { time, type, message }]);
  }, []);

  const fetchData = useCallback(async () => {
    try {
      addLog('info', '서버에서 데이터 조회 중...');
      const [userData, debug] = await Promise.all([getCurrentUser(), getDebugInfo()]);
      setUser(userData);
      setDebugInfo(debug);

      if (userData) {
        addLog('success', `인증됨: ${userData.email}`);
        setCurrentStep(11);
      } else {
        addLog('info', '인증되지 않은 상태');
        setCurrentStep(-1);
      }
    } catch (err) {
      addLog('error', `데이터 조회 실패: ${err}`);
    } finally {
      setLoading(false);
    }
  }, [addLog]);

  useEffect(() => {
    // Check URL params for auth result
    const params = new URLSearchParams(window.location.search);
    const authResult = params.get('auth');
    const error = params.get('error');

    if (authResult === 'success') {
      addLog('success', 'OAuth 인증 성공!');
      window.history.replaceState({}, '', '/');
    } else if (error) {
      addLog('error', `OAuth 에러: ${error}`);
      window.history.replaceState({}, '', '/');
    }

    fetchData();
  }, [fetchData, addLog]);

  const handleLogin = () => {
    addLog('info', 'Google 로그인 시작...');
    setCurrentStep(0);
    window.location.href = getGoogleLoginUrl();
  };

  const handleLogout = async () => {
    try {
      addLog('info', '로그아웃 중...');
      await logout();
      setUser(null);
      setCurrentStep(-1);
      addLog('success', '로그아웃 완료');
      fetchData();
    } catch (err) {
      addLog('error', `로그아웃 실패: ${err}`);
    }
  };

  const clearLogs = () => setLogs([]);

  if (loading) {
    return (
      <div className="app">
        <p className="loading">Loading...</p>
      </div>
    );
  }

  return (
    <div className="app">
      <h1>Backend-Driven OAuth Demo</h1>
      <p className="subtitle">백엔드 주도 OAuth 인증 흐름 테스트 애플리케이션</p>

      {/* User Status */}
      <div className="card">
        <h2>인증 상태</h2>
        {user ? (
          <div className="user-profile">
            {user.picture && <img src={user.picture} alt="" className="user-avatar" />}
            <div className="user-info">
              <h3>{user.name}</h3>
              <p>{user.email}</p>
              <p>Provider: {user.provider}</p>
            </div>
          </div>
        ) : (
          <p>로그인되지 않음</p>
        )}
        <div className="actions" style={{ marginTop: '1rem' }}>
          {user ? (
            <button className="btn btn-logout" onClick={handleLogout}>
              로그아웃
            </button>
          ) : (
            <button className="btn btn-google" onClick={handleLogin}>
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                <path
                  d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.717v2.258h2.908c1.702-1.567 2.684-3.874 2.684-6.615z"
                  fill="#4285F4"
                />
                <path
                  d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 009 18z"
                  fill="#34A853"
                />
                <path
                  d="M3.964 10.71A5.41 5.41 0 013.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.996 8.996 0 000 9c0 1.452.348 2.827.957 4.042l3.007-2.332z"
                  fill="#FBBC05"
                />
                <path
                  d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 00.957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58z"
                  fill="#EA4335"
                />
              </svg>
              Google로 로그인
            </button>
          )}
        </div>
      </div>

      {/* Auth Flow Steps */}
      <div className="card">
        <h2>인증 흐름 (12단계)</h2>
        <ul className="flow-steps">
          {AUTH_FLOW_STEPS.map((step, index) => (
            <li key={index} className="flow-step">
              <span
                className={`step-number ${
                  index === currentStep ? 'active' : index < currentStep ? 'completed' : ''
                }`}
              >
                {index < currentStep ? '✓' : index + 1}
              </span>
              <div className="step-content">
                <div className="step-title">{step.title}</div>
                <div className="step-desc">{step.desc}</div>
              </div>
            </li>
          ))}
        </ul>
      </div>

      {/* Debug Info */}
      <div className="card">
        <h2>디버그 정보</h2>
        <div className="actions" style={{ marginBottom: '1rem' }}>
          <button className="btn btn-secondary" onClick={fetchData}>
            새로고침
          </button>
        </div>
        {debugInfo && (
          <>
            <div style={{ marginBottom: '1rem' }}>
              <strong>설정 상태:</strong>
              <div style={{ marginTop: '0.5rem' }}>
                <span className={`status ${debugInfo.config.hasGoogleClientId ? 'status-success' : 'status-error'}`}>
                  Google Client ID: {debugInfo.config.hasGoogleClientId ? '설정됨' : '미설정'}
                </span>
              </div>
              <div style={{ marginTop: '0.5rem', fontSize: '0.85rem', color: '#666' }}>
                Redirect URI: {debugInfo.config.redirectUri}
              </div>
            </div>
            <div style={{ marginBottom: '1rem' }}>
              <strong>세션 상태:</strong>
              <div style={{ marginTop: '0.5rem' }}>
                <span className={`status ${debugInfo.session.hasOAuthState ? 'status-info' : 'status-warning'}`}>
                  OAuth State: {debugInfo.session.hasOAuthState ? '있음' : '없음'}
                </span>{' '}
                <span className={`status ${debugInfo.session.hasCodeVerifier ? 'status-info' : 'status-warning'}`}>
                  Code Verifier: {debugInfo.session.hasCodeVerifier ? '있음' : '없음'}
                </span>
              </div>
            </div>
            <div>
              <strong>인증 상태:</strong>
              <div style={{ marginTop: '0.5rem' }}>
                <span className={`status ${debugInfo.auth.hasToken ? 'status-success' : 'status-warning'}`}>
                  JWT Token: {debugInfo.auth.hasToken ? '있음' : '없음'}
                </span>
              </div>
              {debugInfo.auth.decoded && (
                <div className="debug-panel" style={{ marginTop: '0.5rem' }}>
                  <pre>{JSON.stringify(debugInfo.auth.decoded, null, 2)}</pre>
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {/* Activity Log */}
      <div className="card">
        <h2>활동 로그</h2>
        <div className="actions" style={{ marginBottom: '1rem' }}>
          <button className="btn btn-secondary" onClick={clearLogs}>
            로그 지우기
          </button>
        </div>
        <div className="debug-panel">
          <div className="log-entries">
            {logs.length === 0 ? (
              <div className="log-entry">로그가 없습니다</div>
            ) : (
              logs.map((log, i) => (
                <div key={i} className="log-entry">
                  <span className="log-time">{log.time}</span>
                  <span className={`log-type ${log.type}`}>[{log.type.toUpperCase()}]</span>
                  <span>{log.message}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
