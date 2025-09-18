export type ChatMessage = { role: 'user' | 'assistant'; content: string };
export type ChatEvent =
  | { type: 'init'; sessionId: string }
  | { type: 'user_message'; content: string }
  | { type: 'assistant_chunk'; content: string }
  | { type: 'assistant_done' }
  | { type: 'error'; message: string };
