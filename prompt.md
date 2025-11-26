# 백엔드 주도 OAuth 인증 로직 구현 작업

## 작업 개요

백엔드 주도 OAuth 테스트 애플리케이션을 제작한다.

## 기술 스택

- 언어: TypeScript
- 린터: ESLint
- 코드 포맷팅: Prettier
- 클라이언트: React
- 서버: Express
- 데이터베이스: npm 패키지로 임베드 할 수 있는 인메모리 NoSQL DB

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

## 작업 규칙

- 이 프로젝트는 정보공유성 오픈소스로 배포 가능해야 한다.
- OAuth Provider 설정 이외에는 프로젝트 외부 의존성이 없어야 한다.
- 클라이언트는 `/client` 폴더에, 서버는 `/server` 폴더에 작성한다.
- 서버는 테스트 애플리케이션임을 고려하여 최대한 간단하게 작성한다.
- 클라이언트는 인증 과정을 디버깅할 수 있도록 적절한 UI로 구성한다.
- 제시된 인증 흐름을 준수하되, 개선 가능성이 보인다면 개선안을 적용할 수 있다.
