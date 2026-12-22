import { describe, expect, it } from 'vitest';
import { createBucketItemSchema } from '@life-edit/shared';
import { generateBucketSuggestions } from '../services/aiService.js';

describe('Bucket List module', () => {
  it('validates bucket-list items with optional budget, date, notes, photos, and reflection', () => {
    const parsed = createBucketItemSchema.safeParse({
      title: 'Sunrise at Nandi Hills',
      category: 'adventure',
      status: 'dreaming',
      estimatedBudget: 1200,
      location: 'Bengaluru',
    });
    expect(parsed.success).toBe(true);
    expect(createBucketItemSchema.safeParse({ title: '' }).success).toBe(false);
  });

  it('returns curated experience suggestions even when live LLM is unavailable in tests', async () => {
    const res = await generateBucketSuggestions({
      category: 'creativity',
      availableTime: 'weekend',
      budgetInr: 1000,
    });
    expect(res.suggestions.length).toBeGreaterThan(0);
    expect(res.suggestions[0].category).toBe('creativity');
  });
});
