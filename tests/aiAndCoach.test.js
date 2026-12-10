import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { extractJsonFromAIResponse, generateAIText } from '../src/services/ai/aiService.js';
import { runCareerCoach } from '../src/modules/career-coach/careerCoach.js';
import { openDatabase } from '../src/database/connection.js';
import { saveUserProfile } from '../src/services/database/repository.js';

describe('AI Provider Integration & Career Coach', () => {
  it('calls Gemini primary provider and parses JSON safely (mocked HTTP)', async () => {
    const mockHttp = {
      async post(url) {
        assert.ok(url.includes('generativelanguage.googleapis.com'));
        return {
          data: {
            candidates: [
              {
                content: {
                  parts: [{ text: '```json\n{"advice":"Focus on testing"}\n```' }]
                }
              }
            ]
          }
        };
      }
    };

    const res = await generateAIText(
      { systemPrompt: 'sys', userPrompt: 'usr' },
      {
        httpClient: mockHttp,
        configOverride: {
          geminiKey: 'AIzaTestFakeKey12345678901234567890',
          geminiModel: 'gemini-2.5-flash',
          openaiKey: '',
          openaiModel: 'gpt-4o-mini',
          preferredProvider: 'gemini'
        }
      }
    );

    assert.equal(res.provider, 'gemini');
    const parsed = extractJsonFromAIResponse(res.text);
    assert.deepEqual(parsed, { advice: 'Focus on testing' });
  });

  it('falls back to OpenAI when Gemini fails and both keys are configured', async () => {
    const mockHttp = {
      async post(url) {
        if (url.includes('generativelanguage.googleapis.com')) {
          const err = new Error('Rate limit');
          err.response = { status: 429 };
          throw err;
        }
        assert.ok(url.includes('api.openai.com'));
        return {
          data: {
            choices: [{ message: { content: 'OpenAI career response' } }]
          }
        };
      }
    };

    const res = await generateAIText(
      { systemPrompt: 'sys', userPrompt: 'usr' },
      {
        httpClient: mockHttp,
        configOverride: {
          geminiKey: 'AIzaTestFakeKey12345678901234567890',
          geminiModel: 'gemini-2.5-flash',
          openaiKey: 'sk-test-fakekey1234567890123456',
          openaiModel: 'gpt-4o-mini',
          preferredProvider: 'gemini'
        }
      }
    );

    assert.equal(res.provider, 'openai');
    assert.equal(res.text, 'OpenAI career response');
  });

  it('provides useful offline rule-based Career Coach outputs without an API key', async () => {
    const db = await openDatabase(':memory:');
    try {
      await saveUserProfile(
        {
          name: 'Samira',
          education: 'B.Sc Computer Science',
          skillLevel: 'Intermediate',
          targetCareer: 'Full Stack Developer',
          preferredTechnologies: ['React', 'Node.js', 'SQL'],
          learningHoursPerDay: 2
        },
        db
      );

      const headline = await runCareerCoach({ topic: 'linkedin_headline', allowAI: false, db });
      assert.equal(headline.mode, 'rule-based');
      assert.ok(headline.content.includes('Full Stack Developer'));

      const about = await runCareerCoach({ topic: 'linkedin_about', allowAI: false, db });
      assert.ok(about.content.includes('React'));

      const summary = await runCareerCoach({ topic: 'professional_summary', allowAI: false, db });
      assert.ok(summary.content.includes('Intermediate'));
    } finally {
      db.close();
    }
  });
});
