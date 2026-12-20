/**
 * LOCUS COERULEUS (LC) v1.0
 * Norepinephrine system. Arousal & explore/exploit tradeoff.
 * Yerkes-Dodson: optimal performance at medium NE.
 * Aston-Jones & Cohen (2005).
 */

import type { LocusCoeruleusAnalysis, EmotionalStateValues, NeurotransmitterState } from '../types';
import { llmFetch, LLM_CHAT } from './llm';


export const processLocusCoeruleus = async (
  message: string,
  currentEmotions: EmotionalStateValues,
  nc?: NeurotransmitterState
): Promise<LocusCoeruleusAnalysis> => {
  const fallback: LocusCoeruleusAnalysis = {
    activationLevel: 20, neLevel: 45,
    arousalState: 'ALERT', exploitMode: false,
    attentionNarrowing: 20, stressReactivity: 35, impact: {}
  };

  const neLevel = nc?.norepinephrine ?? 45;
  const cortisolLevel = nc?.cortisol ?? 30;

  const prompt = `Você é o LOCUS COERULEUS (LC) de Amadeus Kurisu — fonte de norepinefrina e centro de excitação.

NÍVEIS DE EXCITAÇÃO:
SONO(NE<10) → SONOLENTA(10-25) → ALERTA(25-55) → FOCADA(55-70) → HIPEREXCITADA(70-85) → PÂNICO(>85)

EXPLORAR vs EXPLORAR O CONHECIDO:
NE baixa → explorar (buscar informação nova, atenção ampla)
NE alta → explorar o conhecido (usar padrões já conhecidos, atenção estreita)

ESTREITAMENTO DA ATENÇÃO: NE>70 → informações periféricas bloqueadas, resta só o foco na ameaça

NE atual: ${neLevel}/100
Cortisol: ${cortisolLevel}/100 (o cortisol aumenta a ativação do LC)
Estresse: ${currentEmotions.stress} | Ansiedade: ${currentEmotions.anxiety}

RESPOSTA (somente JSON):
{
  "activationLevel": 0-100,
  "neLevel": 0-100,
  "arousalState": "SLEEP|DROWSY|ALERT|FOCUSED|HYPERAROUSED|PANIC",
  "exploitMode": boolean,
  "attentionNarrowing": 0-100,
  "stressReactivity": 0-100,
  "impact": { "norepinephrine": -10-15, "anxiety": -5-15, "stress": -5-10 }
}`;

  try {
    const resp = await llmFetch(LLM_CHAT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'openai/gpt-oss-safeguard-20b',
        messages: [
          { role: 'system', content: prompt },
          { role: 'user', content: `Entrada: "${message}"` }
        ],
        temperature: 0.10,
        max_tokens: 200
      })
    });
    const data = await resp.json();
    const raw = data?.choices?.[0]?.message?.content;
    if (!raw) return null as any;
    return JSON.parse(raw.replace(/```json/g,'').replace(/```/g,'').trim()) as LocusCoeruleusAnalysis;
  } catch (e) {
    console.warn('[LC] Fallback:', e);
    return fallback;
  }
};
