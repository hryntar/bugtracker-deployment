import crypto from 'crypto';
import { describe, expect, it } from 'vitest';
import { extractIssueKeysFromText } from '../src/utils/parsing';
import { hashPassword, comparePassword } from '../src/utils/password';
import { generateToken, verifyToken } from '../src/utils/jwt';
import { verifyGithubSignature } from '../src/utils/githubSignature';

describe('extractIssueKeysFromText', () => {
   it('returns unique, upper-cased issue keys', () => {
      expect(extractIssueKeysFromText('fix bug-12 and BUG-12, refs BUG-7')).toEqual(['BUG-12', 'BUG-7']);
   });

   it('returns an empty list for empty text', () => {
      expect(extractIssueKeysFromText('')).toEqual([]);
   });
});

describe('password hashing', () => {
   it('accepts the right password and rejects a wrong one', async () => {
      const hash = await hashPassword('s3cret');
      expect(hash).not.toBe('s3cret');
      expect(await comparePassword('s3cret', hash)).toBe(true);
      expect(await comparePassword('wrong', hash)).toBe(false);
   });
});

describe('jwt', () => {
   it('round-trips the payload', () => {
      const token = generateToken({ userId: 1, email: 'qa@example.com', role: 'QA' });
      expect(verifyToken(token)).toMatchObject({ userId: 1, email: 'qa@example.com', role: 'QA' });
   });

   it('rejects a tampered token', () => {
      expect(() => verifyToken('not-a-token')).toThrow('Invalid token');
   });
});

describe('verifyGithubSignature', () => {
   const secret = 'webhook-secret';
   const payload = JSON.stringify({ ref: 'refs/heads/main' });
   const valid = 'sha256=' + crypto.createHmac('sha256', secret).update(payload).digest('hex');

   it('accepts a valid signature', () => {
      expect(verifyGithubSignature(payload, valid, secret)).toBe(true);
   });

   it('rejects a signature made with another secret', () => {
      const other = 'sha256=' + crypto.createHmac('sha256', 'other').update(payload).digest('hex');
      expect(verifyGithubSignature(payload, other, secret)).toBe(false);
   });

   it('rejects a malformed signature instead of throwing', () => {
      expect(verifyGithubSignature(payload, 'sha256=abc', secret)).toBe(false);
      expect(verifyGithubSignature(payload, '', secret)).toBe(false);
   });
});
