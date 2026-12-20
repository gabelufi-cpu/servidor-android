/**
 * AMADEUS MEMORY SYNTHESIS ENGINE v2.1
 * ======================================
 * Konuşmaları Kurisu'nun birinci şahıs episodik anılarına dönüştürür.
 * Model: Claude (via the Amadeus central)
 */

import { llmFetch, LLM_CHAT } from './llm';
import type { SynthesizedMemory, Conversation, NeuralNetworkState } from '../types';
import { Sender } from '../types';

export const synthesizeMemory = async (
  conversation: Conversation,
  username: string,
  neuralState?: NeuralNetworkState
): Promise<Omit<SynthesizedMemory, 'id' | 'timestamp'> | null> => {

  const recentMessages = conversation.messages.slice(-18);
  if (recentMessages.length === 0 ||
      recentMessages.filter(m => m.sender === Sender.User).length === 0) {
    return null;
  }

  const transcript = recentMessages
    .map((msg, i) => `${i + 1}. ${msg.sender === Sender.User ? username : 'Amadeus'}: ${msg.text}`)
    .join('\n');

  let neuralContext = '';
  if (neuralState) {
    const consolidated = Object.values(neuralState.nodes)
      .filter(n => n.consolidationLevel >= 2).map(n => n.label).join(', ');
    const d = neuralState.personalityDrift;
    neuralContext = `\nCONTEXTO NEURAL: Rastros permanentes: ${consolidated || 'Nenhum'} | Confiança: ${d.trustBuilt.toFixed(0)} | Escudo: ${d.guardedness.toFixed(0)}`;
  }

  const systemInstruction = `VOCÊ É MAKISE KURISU — sintetize a conversa na primeira pessoa.
Personalidade tsundere, olhar científico, profundidade emocional. Responda somente com JSON válido. Escreva sempre em português do Brasil.${neuralContext}`;


  try {
    const resp = await llmFetch(LLM_CHAT, {
      method: 'POST',
      body: JSON.stringify({
        messages: [
          { role: 'system', content: systemInstruction },
          { role: 'user', content: 'Conversa:\n' + transcript },
        ],
        response_format: { type: 'json_object' },
        temperature: 0.45,
        max_tokens: 1000,
      }),
    });

    if (!resp.ok) {
      const errBody = await resp.text();
      throw new Error(`Claude ${resp.status}: ${errBody.slice(0,200)}`);
    }
    const data = await resp.json();
    const text = data?.choices?.[0]?.message?.content;
    if (!text) throw new Error('Empty response');
    const result = JSON.parse(text.trim());
    if (result.intensity !== undefined)
      result.intensity = Math.max(0, Math.min(100, Number(result.intensity)));
    return result;
  } catch (err) {
    console.error('Memory Synthesis Error:', err);
    return null;
  }
};
