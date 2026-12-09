import { Type } from '@google/genai';
import { getGenAI } from './genaiClient';

export interface PersonaDraft {
  title: string;
  description: string;
  persona: string;
}

/** Turns a one-line idea into a scenario title, a short description and a coach persona. */
export const writePersona = async (idea: string): Promise<PersonaDraft> => {
  const ai = getGenAI();
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: `You help people set up a spoken role-play with an AI voice coach.
The user's idea: """${idea.slice(0, 300)}"""

Write:
- title: 2 to 4 words, sentence case, no quotes.
- description: one sentence under 90 characters, telling the user what they will practise.
- persona: 2 to 4 sentences, in the second person ("You are …"), describing who the coach plays, their manner, and the exact first line they say to open the conversation. Keep it realistic and kind enough to practise with.`,
    config: {
      responseMimeType: 'application/json',
      thinkingConfig: { thinkingBudget: 0 },
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          description: { type: Type.STRING },
          persona: { type: Type.STRING },
        },
        required: ['title', 'description', 'persona'],
      },
    },
  });
  const text = response.text;
  if (!text) throw new Error('Empty response');
  const draft = JSON.parse(text) as PersonaDraft;
  return {
    title: String(draft.title || '').trim().slice(0, 60),
    description: String(draft.description || '').trim().slice(0, 140),
    persona: String(draft.persona || '').trim(),
  };
};
