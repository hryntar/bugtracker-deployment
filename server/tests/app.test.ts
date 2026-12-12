import request from 'supertest';
import { describe, expect, it } from 'vitest';
import app from '../src/app';

// These tests exercise the HTTP layer only; none of them reaches the database.
describe('HTTP API', () => {
   it('GET /health reports ok', async () => {
      const res = await request(app).get('/health');
      expect(res.status).toBe(200);
      expect(res.body.status).toBe('ok');
   });

   it('protected routes require a token', async () => {
      const res = await request(app).get('/api/issues');
      expect(res.status).toBe(401);
   });

   it('GET /metrics exposes Prometheus metrics with request durations', async () => {
      await request(app).get('/health');
      const res = await request(app).get('/metrics');
      expect(res.status).toBe(200);
      expect(res.text).toContain('http_request_duration_seconds_bucket');
      expect(res.text).toContain('route="/health"');
   });

   it('unknown routes return 404', async () => {
      const res = await request(app).get('/api/does-not-exist');
      expect(res.status).toBe(404);
   });
});
