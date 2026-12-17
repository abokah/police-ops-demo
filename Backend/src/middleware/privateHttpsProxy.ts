// PRIVATE_HTTPS_BACKEND_MVP_V1. No credentials, database or TLS private keys.
import type { Application, Request, Response, NextFunction } from 'express';
import { deploymentMode } from '../services/deploymentScope';

export function isPrivateLoopback(ip: unknown): boolean {
  return ip === '127.0.0.1' || ip === '::1' || ip === '::ffff:127.0.0.1';
}
export function trustPrivateHttpsHop(ip: string, hop: number): boolean {
  return hop === 0 && isPrivateLoopback(ip);
}
export function guardPrivateHttpsIngress(req: Request, res: Response, next: NextFunction): void {
  if (!isPrivateLoopback(req.socket.remoteAddress)) {
    res.setHeader('Cache-Control', 'no-store');
    res.status(403).json({ message: 'Use the configured private HTTPS entry point.' });
    return;
  }
  const scheme: unknown = req.headers['x-forwarded-proto'];
  if (scheme !== undefined && scheme !== 'https' && scheme !== 'http') {
    res.setHeader('Cache-Control', 'no-store');
    res.status(400).json({ message: 'Invalid private proxy scheme.' });
    return;
  }
  // REVIEWED_BETA_PROXY_V1: no widened trust, forced req.secure or client identity.
  try {
    const mode=deploymentMode();
    if(mode!=='LOCAL_TEST'&&mode!=='PRIVATE_SYNTHETIC_BETA')throw new Error('TRANSPORT_PROFILE_REFUSED');
    if(mode==='PRIVATE_SYNTHETIC_BETA') {
      // Do not let client-supplied forwarded host control Express hostname.
      // This does not authenticate the ordinary Host header; do not use it as identity.
      delete req.headers['x-forwarded-host'];
      if(scheme!=='https') {
        res.setHeader('Cache-Control','no-store');
        res.status(403).json({message:'Use the configured HTTPS entry point.'});
        return;
      }
    }
  } catch {
    res.setHeader('Cache-Control','no-store');
    res.status(503).json({message:'Transport configuration unavailable.'});
    return;
  }
  next();
}
export function configurePrivateHttpsProxy(app: Application): void {
  app.set('trust proxy', trustPrivateHttpsHop);
  app.use(guardPrivateHttpsIngress);
  // Diagnostic only. It does not authenticate anyone or authorize password writes.
  // 'https' means Express recognized the scheme from the trusted loopback hop;
  // it is meaningful only with the reviewed private Serve configuration intact.
  app.get('/transport-health', (req, res) => {
    const raw = req.headers['x-forwarded-proto'];
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.json({
      ok: true,
      service: 'police-private-https-check',
      upstreamLoopback: isPrivateLoopback(req.socket.remoteAddress),
      https: req.secure === true,
      forwardedProto: raw === 'https' ? 'https' : raw === 'http' ? 'http' : 'absent'
    });
  });
}
