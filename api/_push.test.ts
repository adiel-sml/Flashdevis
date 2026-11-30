import { describe, expect, it, vi } from 'vitest';

vi.mock('web-push', () => ({ default: { setVapidDetails: vi.fn(), sendNotification: vi.fn((s: { endpoint: string }) => s.endpoint === 'expire' ? Promise.reject({ statusCode: 410 }) : Promise.resolve()) } }));
import { pousser } from './_push';

describe('notifications push', () => {
  it('compte les téléphones atteints et efface les abonnements expirés', async () => {
    process.env.VAPID_PUBLIC_KEY = 'pub'; process.env.VAPID_PRIVATE_KEY = 'priv';
    const supprimes: string[] = [];
    const db = { from: () => ({
      select: () => ({ eq: async () => ({ data: [{ endpoint: 'ok', p256dh: 'a', auth: 'b' }, { endpoint: 'expire', p256dh: 'a', auth: 'b' }], error: null }) }),
      delete: () => ({ eq: async (_c: string, v: string) => { supprimes.push(v); return {}; } }),
    }) };
    expect(await pousser(db as never, 'u1', { title: 't', body: 'b', url: '/' })).toBe(1);
    expect(supprimes).toEqual(['expire']);
  });
  it('n’envoie rien sans clés VAPID', async () => {
    delete process.env.VAPID_PUBLIC_KEY;
    expect(await pousser({} as never, 'u1', { title: 't', body: 'b', url: '/' })).toBe(0);
  });
});
