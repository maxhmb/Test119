import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

// The live broadcast bridge. One record per permanent broadcast key, holding the whole
// scoreboard snapshot: the scorekeeper's phone writes it, the broadcast overlay reads it.
// The key is the capability - it is the streamer's own permanent URL - so this endpoint is
// deliberately open to anyone holding it, which is what lets a second phone score without
// an account.
const text = (value, max) => String(value === undefined || value === null ? '' : value).trim().slice(0, max);

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const body = await req.json().catch(() => ({}));

    const action = text(body?.action, 20);
    const key = text(body?.key, 120);
    if (!key) return Response.json({ error: 'key is required' }, { status: 400 });

    const { items } = await base44.asServiceRole.entities.LiveSession.filter({ key }, { limit: 1 });
    const existing = (items && items[0]) || null;

    if (action === 'load') {
      return Response.json({
        state: existing ? existing.state || null : null,
        updated_date: existing ? existing.updated_date || null : null
      });
    }

    if (action !== 'save') return Response.json({ error: 'unknown action' }, { status: 400 });

    const state = body?.state;
    if (!state || typeof state !== 'object' || Array.isArray(state)) {
      return Response.json({ error: 'state is required' }, { status: 400 });
    }

    // Merged into what is already there, never replacing it: the streamer sends the whole board,
    // while the scorekeeper phone sends only the balls it just entered - so a score arriving from
    // the second phone can never put an older setup back on the broadcast
    const patch = {
      state: { ...((existing && existing.state) || {}), ...state },
      updatedBy: text(body?.by, 60)
    };
    const saved = existing
      ? await base44.asServiceRole.entities.LiveSession.update(existing.id, patch)
      : await base44.asServiceRole.entities.LiveSession.create({ key, ...patch });

    return Response.json({ saved: true, updated_date: (saved && saved.updated_date) || null });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
