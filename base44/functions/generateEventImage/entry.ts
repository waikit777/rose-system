import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';
import { buildEventImagePrompt, eventImagePromptSummary } from '../../shared/eventImages.ts';

// AI Event Picture — generates a generic, community-service cover image from the
// event details the coordinator is editing.
//
// Only Coordinators and Admins may generate an image; the role comes from the
// authenticated Base44 session, never from the request body. The prompt is built
// server-side from a small, length-capped set of event fields, so the client
// cannot inject arbitrary instructions or ask for arbitrary imagery. The image
// model credential never leaves this function. Nothing is stored here: the
// returned URL is only previewed, and the event record is updated through the
// events API with the same reference.
const ALLOWED_ROLES = new Set(['coordinator', 'admin']);

const clip = (value, max) => (typeof value === 'string' ? value.trim().slice(0, max) : '');

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (!ALLOWED_ROLES.has(user.role)) {
      return Response.json({ error: 'Only coordinators and admins can generate event images' }, { status: 403 });
    }

    let body = {};
    try {
      body = (await req.json()) || {};
    } catch {
      body = {};
    }

    const context = {
      title: clip(body.title, 140),
      description: clip(body.description, 400),
      event_category: clip(body.event_category, 60),
      district: clip(body.district, 60),
      venue_type: clip(body.venue_type, 60),
      venue_name: clip(body.venue_name, 80),
    };

    const result = await base44.asServiceRole.integrations.Core.GenerateImage({
      prompt: buildEventImagePrompt(context),
    });

    const imageUrl = typeof result?.url === 'string' ? result.url.trim() : '';
    if (!/^https:\/\//i.test(imageUrl)) throw new Error('Image service returned no usable image');

    return Response.json({
      image_url: imageUrl,
      prompt_summary: eventImagePromptSummary(context),
      generated_at: new Date().toISOString(),
    });
  } catch (error) {
    console.error('generateEventImage failed:', error?.message || error);
    return Response.json(
      { error: 'Unable to generate image right now. Please try again or upload an image instead.' },
      { status: 502 },
    );
  }
}