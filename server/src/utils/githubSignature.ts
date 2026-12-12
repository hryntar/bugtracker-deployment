import crypto from 'crypto';

/**
 * Verify GitHub webhook signature
 */
export function verifyGithubSignature(
   payload: string,
   signature: string,
   secret: string
): boolean {
   if (!signature || !signature.startsWith('sha256=')) {
      return false;
   }

   const hmac = crypto.createHmac('sha256', secret);
   hmac.update(payload);
   const computed = 'sha256=' + hmac.digest('hex');

   const received = Buffer.from(signature);
   const expected = Buffer.from(computed);

   // timingSafeEqual throws on length mismatch, so reject such signatures explicitly
   if (received.length !== expected.length) {
      return false;
   }

   return crypto.timingSafeEqual(received, expected);
}
