
import { Type, Modality } from "@google/genai";
import { getGenAI } from "./genaiClient";
import { Resource, UserStats, SessionHistoryItem } from "../types";
import { pcmToWav, decode } from "./audioUtils";

const ICONS = {
  video: 'video',
  article: 'file-text',
  podcast: 'mic'
};

/** A fill tone from the category, so colour carries meaning (see ui/tones.ts). */
const toneForCategory = (category: string): string => {
  const c = (category || '').toLowerCase();
  if (/(career|business|professional|interview|work)/.test(c)) return 'sky';
  if (/(language|vocab|grammar|pronunciation|accent)/.test(c)) return 'mint';
  if (/(social|small talk|relationship)/.test(c)) return 'pink';
  if (/(fluency|speech|speaking|delivery)/.test(c)) return 'sun';
  return 'grape';
};

export const fetchDailyRecommendations = async (
  stats: UserStats, 
  history: SessionHistoryItem[]
): Promise<Resource[]> => {
  const ai = getGenAI();
  const today = new Date().toDateString();

  // 1. Analyze Context from History
  const recentHistory = history.slice(0, 5); // Analyze last 5 sessions
  const lastSession = history.length > 0 ? history[0] : null;
  const lastTopic = lastSession ? lastSession.scenarioTitle : "General Communication";

  // Identify Weaknesses dynamically
  const improvementAreas = [];
  
  // Filler words check
  const avgFillers = recentHistory.length > 0 
      ? recentHistory.reduce((acc, h) => acc + h.report.fillerWordCount, 0) / recentHistory.length
      : 0;
  if (avgFillers > 6) improvementAreas.push("Reducing filler words (um, uh)");

  // Confidence check
  const nervousCount = recentHistory.filter(h => h.report.dominantEmotion === 'Nervous' || h.report.dominantEmotion === 'Hesitant').length;
  if (nervousCount > 0) improvementAreas.push("Boosting speaking confidence");

  // Vocabulary check (heuristic based on difficulty)
  const basicSessions = recentHistory.filter(h => h.settings.difficulty === 'beginner').length;
  if (basicSessions > 2) improvementAreas.push("Expanding vocabulary complexity");
  
  // Specific Scenario Focus
  const interviewFocus = recentHistory.some(h => h.scenarioId === 'interview');
  if (interviewFocus) improvementAreas.push("Professional interview responses");

  // Default if no specific data
  if (improvementAreas.length === 0) improvementAreas.push("Advanced conversational nuances");

  const prompt = `
    Today is ${today}.
    Generate 3 distinct, daily coaching resources for a user learning languages and communication skills.
    
    User Profile:
    - Current Level: ${stats.level} (XP: ${stats.xp})
    - Last Practice Session: "${lastTopic}"
    - Targeted Improvement Areas: ${improvementAreas.join(', ')}.
    
    Task:
    Return a JSON array of 3 resources. 
    Ensure the titles and descriptions are unique to *today* and tailored to the user's recent activity.
    Vary the topics: include one specific technique, one mindset/confidence tip, and one practice drill.
    
    Required Types:
    1. 'video' (A visual lesson or drill).
    2. 'podcast' (A conversation or interview).
    3. 'article' (A guide or tip sheet).
    
    Schema per item:
    - title (String): Engaging and specific.
    - description (String): 1-2 sentences summarizing the value.
    - type (String): 'video', 'podcast', or 'article'.
    - category (String): e.g., "Fluency", "Social Skills", "Business", "Vocab".
    - duration (String): e.g., "3 min", "6 min".
    - xp (Number): Reward amount (10-30).
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        thinkingConfig: { thinkingBudget: 0 }, // Speed optimization
        responseSchema: {
            type: Type.ARRAY,
            items: {
                type: Type.OBJECT,
                properties: {
                    title: { type: Type.STRING },
                    description: { type: Type.STRING },
                    type: { type: Type.STRING, enum: ['video', 'podcast', 'article'] },
                    category: { type: Type.STRING },
                    duration: { type: Type.STRING },
                    xp: { type: Type.NUMBER }
                }
            }
        }
      }
    });

    const data = JSON.parse(response.text || '[]');
    
    return data.map((item: any, index: number) => ({
      ...item,
      id: `daily_${Date.now()}_${index}`,
      icon: ICONS[item.type as keyof typeof ICONS] || 'sparkles',
      imageColor: toneForCategory(item.category),
      isGenerated: true
    }));

  } catch (e) {
    console.error("Failed to generate recommendations", e);
    return [];
  }
};

export const generateResourceContent = async (resource: Resource
): Promise<Resource['content']> => {
    const ai = getGenAI();
    const content: Resource['content'] = {};

    // Complexity modifier based on XP rewards (proxy for user level relevance)
    const complexityLevel = resource.xp >= 25 ? "Upper-intermediate" : "Beginner to intermediate";

    try {
        if (resource.type === 'article') {
            const prompt = `
            Write a high-quality, actionable short article titled "${resource.title}".
            Topic Category: ${resource.category}.
            Target Audience: ${complexityLevel} learner.
            
            Structure:
            1. **The Hook**: Why this matters right now.
            2. **Core Concept**: The main lesson.
            3. **3 Actionable Steps**: Practical things the user can do immediately.
            4. **Pro Tip**: A secret or advanced insight.
            
            Format: Markdown (use headers, bolding, lists).
            Tone: Encouraging, professional, expert coach.
            Length: ~400 words.
            `;

            const response = await ai.models.generateContent({
                model: 'gemini-3-flash-preview',
                contents: prompt,
                config: {
                    thinkingConfig: { thinkingBudget: 0 } // Speed optimization
                }
            });
            content.text = response.text || "Content generation failed.";
        } 
        else if (resource.type === 'podcast') {
            // 1. Write the dialogue. 2. Voice it with two speakers. The script doubles as the transcript.
            const script = await writeScript(`
            Write a lively podcast dialogue for two hosts, Alex and Sam, about "${resource.title}".
            Focus: ${resource.category}. Audience: ${complexityLevel} learner.
            Open with a quick energetic intro, Alex explains the problem, Sam gives a practical fix,
            they act out a 10-second example done wrong and then right, then a one-line summary and sign-off.
            About 220 words. Plain text only, one line per turn, each line starting with "Alex:" or "Sam:".
            No stage directions, no markdown.`);
            content.text = script;
            const audio = await speak(`TTS the following conversation between Alex and Sam:\n${script}`, {
                multiSpeakerVoiceConfig: {
                    speakerVoiceConfigs: [
                        { speaker: 'Alex', voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Fenrir' } } },
                        { speaker: 'Sam', voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Aoede' } } }
                    ]
                }
            });
            if (audio) content.audioUrl = audio;
        }
        else if (resource.type === 'video') {
            const script = await writeScript(`
            Write the narration for a one-minute video lesson called "${resource.title}" for a ${complexityLevel} learner.
            Start with "Hey, welcome back to WillFlow." Name the specific problem in ${resource.category},
            give one concrete exercise to fix it, and end with "Try it in your next session."
            About 140 words. Warm, clear and concise. Plain text only, no stage directions, no markdown.`);
            content.text = script;
            const [audio, image] = await Promise.all([
                speak(`Say warmly and clearly: ${script}`, { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } } }),
                drawThumbnail(resource).catch(() => undefined),
            ]);
            if (audio) content.audioUrl = audio;
            if (image) content.imageUrl = image;
        }
    } catch (e) {
        console.error("Content generation failed", e);
        throw e;
    }

    return content;
};

const writeScript = async (prompt: string): Promise<string> => {
    const response = await getGenAI().models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt,
        config: { thinkingConfig: { thinkingBudget: 0 } },
    });
    return (response.text || '').trim();
};

/** Turns text into speech with the TTS model and returns a playable object URL. */
const speak = async (text: string, speechConfig: Record<string, unknown>): Promise<string | undefined> => {
    const response = await getGenAI().models.generateContent({
        model: 'gemini-2.5-flash-preview-tts',
        contents: [{ parts: [{ text }] }],
        config: {
            responseModalities: [Modality.AUDIO],
            speechConfig: speechConfig as any,
        },
    });
    const audioData = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!audioData) return undefined;
    return URL.createObjectURL(pcmToWav(decode(audioData)));
};

const drawThumbnail = async (resource: Resource): Promise<string | undefined> => {
    const imageResponse = await getGenAI().models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: { parts: [{ text: `A flat, friendly illustration for a lesson about "${resource.title}" (${resource.category}).
        Bold black outlines, flat fills in sky blue, mint, pink, sunny yellow and coral, on a soft lavender background.
        Playful, minimal, no text.` }] },
    });
    for (const part of imageResponse.candidates?.[0]?.content?.parts || []) {
        if (part.inlineData?.data) return `data:${part.inlineData.mimeType || 'image/png'};base64,${part.inlineData.data}`;
    }
    return undefined;
};

/** Voices an existing script again, e.g. after a reload, when the old object URL is gone. */
export const regenerateResourceAudio = async (resource: Resource): Promise<string | undefined> => {
    const script = resource.content?.text;
    if (!script || resource.type === 'article') return undefined;
    if (resource.type === 'podcast') {
        return speak(`TTS the following conversation between Alex and Sam:\n${script}`, {
            multiSpeakerVoiceConfig: {
                speakerVoiceConfigs: [
                    { speaker: 'Alex', voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Fenrir' } } },
                    { speaker: 'Sam', voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Aoede' } } }
                ]
            }
        });
    }
    return speak(`Say warmly and clearly: ${script}`, { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } } });
};

const voicePreviews = new Map<string, Promise<string | undefined>>();

/** A short spoken sample of a coach voice, cached for the session. */
export const previewVoice = (voiceName: string): Promise<string | undefined> => {
    let pending = voicePreviews.get(voiceName);
    if (!pending) {
        pending = speak(`Say cheerfully: Hi, I'm ${voiceName}. Take your time, I'm listening.`, {
            voiceConfig: { prebuiltVoiceConfig: { voiceName } },
        }).catch((e) => {
            voicePreviews.delete(voiceName);
            throw e;
        });
        voicePreviews.set(voiceName, pending);
    }
    return pending;
};
