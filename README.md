# Backend-Driven OAuth Demo

백엔드 주도 OAuth 인증 흐름을 테스트하기 위한 애플리케이션입니다.

## 기술 스택

- **언어**: TypeScript
- **클라이언트**: React + Vite
- **서버**: Express
- **데이터베이스**: LokiJS
- **린터/포맷터**: ESLint + Prettier

## 인증 흐름

1. 사용자가 'Google로 로그인' 버튼 클릭
2. 서버에서 state, code_verifier 생성 및 세션에 저장
3. Google 인증 URL로 redirect (state, code_challenge 포함)
4. 사용자가 Google에서 로그인 진행
5. authorization_code, state와 함께 서버 측 API로 redirect
6. 서버에서 state 검증 (CSRF 방지)
7. 서버에서 provider API 호출하여 code → token 교환 (code_verifier 포함)
8. 서버에서 provider token으로 사용자 정보 조회
9. 자체 DB에서 사용자 조회/생성
10. 서버에서 자체 JWT 생성
11. Set-Cookie 헤더로 JWT 설정 + 프론트엔드로 redirect
12. 로그인 및 세션 생성 완료

## 설정

### 1. Google OAuth 설정

1. [Google Cloud Console](https://console.cloud.google.com/apis/credentials)에서 프로젝트 생성
2. OAuth 2.0 클라이언트 ID 생성 (웹 애플리케이션)
3. 승인된 리디렉션 URI에 `http://localhost:4000/api/auth/google/callback` 추가

### 2. 환경 변수 설정

```bash
cd server
cp .env.example .env
```

`.env` 파일을 열어 Google OAuth 자격 증명 입력:

```env
GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your-client-secret
```

### 3. 의존성 설치

```bash
npm install
```

### 4. 개발 서버 실행

```bash
npm run dev
```

- 클라이언트: http://localhost:3000
- 서버: http://localhost:4000

## 프로젝트 구조

```
oauth-strategy/
├── client/                 # React 클라이언트
│   └── src/
│       ├── App.tsx        # 메인 컴포넌트 (인증 UI)
│       ├── api.ts         # API 호출 함수
│       └── styles.css     # 스타일
├── server/                 # Express 서버
│   └── src/
│       ├── index.ts       # 서버 엔트리포인트
│       ├── config.ts      # 설정
│       ├── db.ts          # LokiJS 데이터베이스
│       ├── oauth.ts       # OAuth/PKCE 유틸리티
│       ├── jwt.ts         # JWT 유틸리티
│       └── routes/
│           ├── auth.ts    # 인증 라우트
└──         └── user.ts    # 사용자 라우트

```

## API 엔드포인트

| 메서드 | 경로 | 설명 |
|--------|------|------|
| GET | `/api/auth/google` | Google OAuth 시작 |
| GET | `/api/auth/google/callback` | OAuth 콜백 |
| GET | `/api/auth/debug` | 디버그 정보 |
| POST | `/api/auth/logout` | 로그아웃 |
| GET | `/api/user/me` | 현재 사용자 정보 |

## 라이선스

MIT
