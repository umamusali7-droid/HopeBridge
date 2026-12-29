import { GoogleGenAI } from '@google/genai';
import type { StoredOrganization, StoredShelter, StoredShelterAvailability } from './store.ts';

export interface MatchCriteria {
  city: string;
  state: string;
  assistanceCategory: string;
  ageGroup: string;
  situationSummary: string;
}

export interface RankedFoundationMatch {
  organizationId: string;
  organizationName: string;
  city: string;
  state: string;
  score: number;
  reason: string;
  availableBeds: number;
  isSample: boolean;
}

export function isGeminiConfigured(): boolean {
  const key = process.env.GEMINI_API_KEY?.trim();
  return Boolean(key && key !== 'MY_GEMINI_API_KEY');
}

function getClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY is not configured in the server environment.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

export async function matchFoundationsWithGemini(
  criteria: MatchCriteria,
  orgs: StoredOrganization[],
  shelters: StoredShelter[],
  availability: StoredShelterAvailability[]
): Promise<RankedFoundationMatch[]> {
  const ai = getClient();

  const orgSummaries = orgs.map((org) => {
    const orgShelters = shelters.filter((s) => s.organizationId === org.id);
    const totalBeds = orgShelters.reduce((sum, sh) => {
      const av = availability.find((a) => a.shelterId === sh.id);
      return sum + (av?.availableBeds ?? 0);
    }, 0);
    return {
      organizationId: org.id,
      name: org.name,
      city: org.city,
      state: org.state,
      services: org.services,
      availableBeds: totalBeds,
      notes: org.description,
    };
  });

  const prompt = [
    'You are matching a non-identifying homelessness support referral to verified organizations on HopeBridge.',
    'Never invent organization IDs. Rank up to 3 most suitable organizations from the provided list.',
    'Do not claim guaranteed admission; explain why each organization may be worth contacting.',
    '',
    `Referral context (no personal identifiers):`,
    `- City: ${criteria.city}`,
    `- State: ${criteria.state}`,
    `- Assistance needed: ${criteria.assistanceCategory}`,
    `- Age group: ${criteria.ageGroup}`,
    `- Situation note: ${criteria.situationSummary}`,
    '',
    `Verified organizations JSON:`,
    JSON.stringify(orgSummaries),
  ].join('\n');

  const interaction = await ai.interactions.create({
    model: 'gemini-helium',
    input: prompt,
    system_instruction:
      'Return respectful, practical JSON recommendations referencing only organizationId values from the provided list.',
    store: false,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            organizationId: { type: 'string' },
            score: { type: 'integer' },
            reason: { type: 'string' },
          },
          required: ['organizationId', 'score', 'reason'],
        },
      },
    },
  });

  const rawText = interaction.output_text?.trim() || '[]';
  const parsed = JSON.parse(rawText) as { organizationId: string; score: number; reason: string }[];

  const validMap = new Map(orgs.map((o) => [o.id, o]));
  const matches: RankedFoundationMatch[] = [];

  for (const item of parsed) {
    const org = validMap.get(item.organizationId);
    if (!org) continue;
    const orgShelters = shelters.filter((s) => s.organizationId === org.id);
    const totalBeds = orgShelters.reduce((sum, sh) => {
      const av = availability.find((a) => a.shelterId === sh.id);
      return sum + (av?.availableBeds ?? 0);
    }, 0);
    matches.push({
      organizationId: org.id,
      organizationName: org.name,
      city: org.city,
      state: org.state,
      score: Math.max(0, Math.min(100, Number(item.score) || 70)),
      reason: String(item.reason || '').slice(0, 280),
      availableBeds: totalBeds,
      isSample: org.isSample,
    });
  }

  return matches.slice(0, 3);
}
