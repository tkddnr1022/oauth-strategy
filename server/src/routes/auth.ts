import { Router, Request, Response } from 'express';
import { config } from '../config.js';
import {
  generateState,
  generateCodeVerifier,
  generateCodeChallenge,
  getGoogleAuthUrl,
  exchangeGoogleCode,
  getGoogleUserInfo,
} from '../oauth.js';
import { findOrCreateUser } from '../db.js';
import { generateToken, verifyToken } from '../jwt.js';

const router = Router();

// Debug info endpoint - shows current OAuth state
router.get('/debug', (req: Request, res: Response) => {
  const token = req.cookies?.token;
  const decoded = token ? verifyToken(token) : null;

  res.json({
    session: {
      hasOAuthState: !!req.session.oauthState,
      hasCodeVerifier: !!req.session.codeVerifier,
    },
    auth: {
      hasToken: !!token,
      decoded,
    },
    config: {
      hasGoogleClientId: !!config.google.clientId,
      redirectUri: config.google.redirectUri,
    },
  });
});

// Step 1: Initiate Google OAuth
router.get('/google', (req: Request, res: Response) => {
  const state = generateState();
  const codeVerifier = generateCodeVerifier();
  const codeChallenge = generateCodeChallenge(codeVerifier);

  // Store in session for later verification
  req.session.oauthState = state;
  req.session.codeVerifier = codeVerifier;

  const authUrl = getGoogleAuthUrl(state, codeChallenge);

  // Log for debugging
  console.log('[OAuth] Initiating Google OAuth');
  console.log('[OAuth] State:', state);
  console.log('[OAuth] Code Verifier:', codeVerifier);
  console.log('[OAuth] Code Challenge:', codeChallenge);

  res.redirect(authUrl);
});

// Step 2: Handle Google OAuth callback
router.get('/google/callback', async (req: Request, res: Response) => {

  // 딜레이를 넣어
  // await new Promise((res) => setTimeout(res, 5000));

  const { code, state, error } = req.query;

  // Handle OAuth errors
  if (error) {
    console.error('[OAuth] Error from Google:', error);
    return res.redirect(`${config.clientUrl}?error=${encodeURIComponent(String(error))}`);
  }

  // Verify state (CSRF protection)
  if (!state || state !== req.session.oauthState) {
    console.error('[OAuth] State mismatch');
    console.error('[OAuth] Expected:', req.session.oauthState);
    console.error('[OAuth] Received:', state);
    return res.redirect(`${config.clientUrl}?error=invalid_state`);
  }

  const codeVerifier = req.session.codeVerifier;
  if (!codeVerifier) {
    console.error('[OAuth] Missing code verifier');
    return res.redirect(`${config.clientUrl}?error=missing_code_verifier`);
  }

  try {
    // Exchange code for tokens
    console.log('[OAuth] Exchanging code for tokens');
    const tokens = await exchangeGoogleCode(String(code), codeVerifier);
    console.log('[OAuth] Token exchange successful');

    // Get user info
    console.log('[OAuth] Fetching user info');
    const googleUser = await getGoogleUserInfo(tokens.access_token);
    console.log('[OAuth] User info:', googleUser);

    // Find or create user in our DB
    const user = findOrCreateUser({
      email: googleUser.email,
      name: googleUser.name,
      picture: googleUser.picture,
      provider: 'google',
      providerId: googleUser.sub,
    });
    console.log('[OAuth] User in DB:', user.id);

    // Generate our own JWT
    const token = generateToken(user);

    // Clear OAuth session data
    delete req.session.oauthState;
    delete req.session.codeVerifier;

    // Set JWT as httpOnly cookie and redirect to client
    res.cookie('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });

    console.log('[OAuth] Authentication complete, redirecting to client');
    res.redirect(`${config.clientUrl}?auth=success`);
  } catch (err) {
    console.error('[OAuth] Error during token exchange:', err);
    res.redirect(
      `${config.clientUrl}?error=${encodeURIComponent(err instanceof Error ? err.message : 'unknown_error')}`
    );
  }
});

// Logout
router.post('/logout', (_req: Request, res: Response) => {
  res.clearCookie('token');
  res.json({ success: true });
});

export default router;
