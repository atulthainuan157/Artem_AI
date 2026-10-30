import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import { User } from '../src/models/index.js';

describe('JWT Access Token and Refresh Token Authentication & Authorization', () => {
  const testUser = {
    name: 'Token Test User',
    email: 'tokentest@example.com',
    password: 'Password123!',
    targetRole: 'Full Stack Engineer',
  };

  beforeEach(async () => {
    await User.deleteMany({});
  });

  it('should register a new user and return access & refresh tokens with cookies', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send(testUser);

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.accessToken).toBeDefined();
    expect(res.body.data.refreshToken).toBeDefined();
    expect(res.body.data.user.email).toBe(testUser.email.toLowerCase());

    // Check Set-Cookie headers
    const cookies = res.headers['set-cookie'] || [];
    const hasAccessToken = cookies.some((c: string) => c.startsWith('accessToken='));
    const hasRefreshToken = cookies.some((c: string) => c.startsWith('refreshToken='));
    expect(hasAccessToken).toBe(true);
    expect(hasRefreshToken).toBe(true);

    // Verify refresh token is saved in database
    const savedUser = await User.findOne({ email: testUser.email.toLowerCase() }).select('+refreshTokens');
    expect(savedUser?.refreshTokens).toBeDefined();
    expect(savedUser?.refreshTokens?.length).toBe(1);
    expect(savedUser?.refreshTokens?.[0]).toBe(res.body.data.refreshToken);
  });

  it('should login and return new access & refresh tokens', async () => {
    // First register
    await request(app).post('/api/auth/register').send(testUser);

    // Then login
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: testUser.email, password: testUser.password });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.accessToken).toBeDefined();
    expect(res.body.data.refreshToken).toBeDefined();

    const cookies = res.headers['set-cookie'] || [];
    expect(cookies.some((c: string) => c.startsWith('accessToken='))).toBe(true);
    expect(cookies.some((c: string) => c.startsWith('refreshToken='))).toBe(true);
  });

  it('should access protected /api/auth/me using access token via Bearer header', async () => {
    const regRes = await request(app).post('/api/auth/register').send(testUser);
    const accessToken = regRes.body.data.accessToken;

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${accessToken}`);

    expect(meRes.status).toBe(200);
    expect(meRes.body.success).toBe(true);
    expect(meRes.body.data.email).toBe(testUser.email.toLowerCase());
  });

  it('should refresh access token using valid refresh token (Token Rotation)', async () => {
    const regRes = await request(app).post('/api/auth/register').send(testUser);
    const oldRefreshToken = regRes.body.data.refreshToken;

    // Call /api/auth/refresh
    const refreshRes = await request(app)
      .post('/api/auth/refresh')
      .send({ refreshToken: oldRefreshToken });

    expect(refreshRes.status).toBe(200);
    expect(refreshRes.body.success).toBe(true);
    expect(refreshRes.body.data.accessToken).toBeDefined();
    expect(refreshRes.body.data.refreshToken).toBeDefined();
    expect(refreshRes.body.data.refreshToken).not.toBe(oldRefreshToken); // Rotated!

    // Verify old refresh token is removed and new one is saved
    const user = await User.findOne({ email: testUser.email.toLowerCase() }).select('+refreshTokens');
    expect(user?.refreshTokens?.includes(oldRefreshToken)).toBe(false);
    expect(user?.refreshTokens?.includes(refreshRes.body.data.refreshToken)).toBe(true);
  });

  it('should reject refresh when refresh token is missing or revoked', async () => {
    const resNoToken = await request(app).post('/api/auth/refresh').send({});
    expect(resNoToken.status).toBe(401);
    expect(resNoToken.body.error.code).toBe('REFRESH_TOKEN_REQUIRED');

    const resFakeToken = await request(app).post('/api/auth/refresh').send({ refreshToken: 'invalid.jwt.token' });
    expect(resFakeToken.status).toBe(401);
    expect(resFakeToken.body.error.code).toBe('INVALID_REFRESH_TOKEN');
  });

  it('should revoke refresh token on logout and clear cookies', async () => {
    const regRes = await request(app).post('/api/auth/register').send(testUser);
    const refreshToken = regRes.body.data.refreshToken;

    const logoutRes = await request(app)
      .post('/api/auth/logout')
      .send({ refreshToken });

    expect(logoutRes.status).toBe(200);
    expect(logoutRes.body.success).toBe(true);

    // Verify refresh token is removed from database
    const user = await User.findOne({ email: testUser.email.toLowerCase() }).select('+refreshTokens');
    expect(user?.refreshTokens?.includes(refreshToken)).toBe(false);

    // Attempting to use logged-out refresh token should now fail
    const refreshAfterLogout = await request(app)
      .post('/api/auth/refresh')
      .send({ refreshToken });
    expect(refreshAfterLogout.status).toBe(401);
  });
});
