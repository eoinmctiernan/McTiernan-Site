// A list of every picture on the public pages, so the Keep can offer a show/hide switch for each.
import type { APIRoute } from 'astro';
import { allMedia } from '../lib/media';

export const GET: APIRoute = async () => {
  const items = (await allMedia()).map(({ id, set, title, thumb }) => ({ id, set, title, thumb }));
  return new Response(JSON.stringify(items), { headers: { 'Content-Type': 'application/json' } });
};
