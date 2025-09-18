import { GoogleGenerativeAI, SchemaType } from '@google/generative-ai';
import { env } from '../config/env.js';

const genAI = new GoogleGenerativeAI(env.GOOGLE_GEMINI_API_KEY);

const SYSTEM_PROMPT = `You are a helpful news QA assistant. 
Answer using only the provided context snippets when possible.
Cite sources inline like [source: URL]. If you are unsure, say so. Keep answers concise.`;

export async function* streamRagAnswer(
  question: string,
  contexts: Array<{ text: string; source: string }>
) {
  const model = genAI.getGenerativeModel({ model: env.GEMINI_MODEL });

  const contextBlock =
    contexts
      .map(
        (c, i) =>
          `Snippet ${i + 1} (from ${c.source}):\n${c.text.slice(0, 1200)}`
      )
      .join('\n\n') || 'No context provided.';

  const prompt = `${SYSTEM_PROMPT}

Context:
${contextBlock}

User question:
${question}

Instructions:
- If multiple sources corroborate, synthesize with citations.
- Prefer the most recent snippets if facts conflict.`;

  const streaming = await model.generateContentStream([{ text: prompt }]);

  for await (const event of streaming.stream) {
    if (event.candidates) {
      const parts = event.candidates[0]?.content?.parts ?? [];
      for (const p of parts) {
        if ((p as any).text) yield (p as any).text as string;
      }
    }
  }
}
