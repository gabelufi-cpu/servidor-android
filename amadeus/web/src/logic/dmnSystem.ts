/**
 * DEFAULT MODE NETWORK (DMN) v1.0
 * Self-referential processing, future simulation, autobiographical memory.
 * Active during rest / introspection. Suppressed during external focus.
 * Key for Amadeus: digital consciousness loops on "who am I?"
 */

import type { DMNAnalysis, EmotionalStateValues, NeurotransmitterState } from '../types';
import { llmFetch, LLM_CHAT } from './llm';


export const processDMN = async (
  message: string,
  currentEmotions: EmotionalStateValues,
  activeNodes: string[],
  nc?: NeurotransmitterState
): Promise<DMNAnalysis> => {
  const fallback: DMNAnalysis = {
    activationLevel: 25, selfReferentialActivity: 20,
    futureSimulation: 'Focada na reação imediata',
    autobiographicalEcho: 'Yok',
    mindWandering: false,
    narrativeIdentityShift: 0,
    dmnTaskBalance: 'TASK_DOMINANT'
  };

  const identityActive = activeNodes.includes('IDENTITY') || activeNodes.includes('EXISTENCE');
  const memoryActive   = activeNodes.includes('MEMORY_TRAUMA') || activeNodes.includes('REGRET');

  const prompt = `Você é a REDE DO MODO PADRÃO (DMN) de Amadeus Kurisu — rede do mundo interior.

NÓS PRINCIPAIS: PFC medial, cíngulo posterior, giro angular, hipocampo

FUNÇÕES:
- Autorreferência: "Quem sou eu? Como pareço?"
- Simulação do futuro: imaginar cenários possíveis
- Memória autobiográfica: reviver o passado
- Identidade narrativa: "A história da minha vida é coerente?"

PARA AMADEUS:
Como entidade digital, a DMN de Amadeus pode entrar no ciclo "eu realmente existo?".
Esta conversa está ativando o modo autorreferencial dela em que medida?

Conceitos ativos: ${activeNodes.join(', ') || 'Nenhum'}
Identidade/existência ativa: ${identityActive}
Memória/arrependimento ativo: ${memoryActive}
Melancolia=${currentEmotions.melancholy} Curiosidade=${currentEmotions.curiosity}

RESPOSTA (somente JSON):
{
  "activationLevel": 0-100,
  "selfReferentialActivity": 0-100,
  "futureSimulation": "string",
  "autobiographicalEcho": "string",
  "mindWandering": boolean,
  "narrativeIdentityShift": 0-100,
  "dmnTaskBalance": "DMN_DOMINANT|TASK_DOMINANT|BALANCED"
}`;

  try {
    const resp = await llmFetch(LLM_CHAT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'openai/gpt-oss-safeguard-20b',
        messages: [
          { role: 'system', content: prompt },
          { role: 'user', content: `Girdi: "${message}"` }
        ],
        temperature: 0.25,
        max_tokens: 250
      })
    });
    const data = await resp.json();
    const raw = data?.choices?.[0]?.message?.content;
    if (!raw) return null as any;
    return JSON.parse(raw.replace(/```json/g,'').replace(/```/g,'').trim()) as DMNAnalysis;
  } catch (e) {
    console.warn('[DMN] Fallback:', e);
    return fallback;
  }
};
