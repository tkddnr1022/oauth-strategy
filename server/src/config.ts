export const config = {
  port: process.env.PORT || 4000,
  clientUrl: process.env.CLIENT_URL || 'http://localhost:3000',
  sessionSecret: process.env.SESSION_SECRET || 'dev-session-secret-change-in-production',
  jwtSecret: process.env.JWT_SECRET || 'dev-jwt-secret-change-in-production',
  google: {
    clientId: process.env.GOOGLE_CLIENT_ID || '',
    clientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
    redirectUri: process.env.GOOGLE_REDIRECT_URI || 'http://localhost:4000/api/auth/google/callback',
  },
};
