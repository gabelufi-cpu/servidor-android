/**
 * BASAL GANGLIA SYSTEM v1.0
 * Direct (GO) vs Indirect (NO-GO) pathway.
 * Reward Prediction Error: δ = actual − predicted.
 */

import type { BasalGangliaAnalysis, EmotionalStateValues, NeurotransmitterState } from '../types';
import { llmFetch, LLM_CHAT } from './llm';


export const processBasalGanglia = async (
  message: string,
  currentEmotions: EmotionalStateValues,
  nc?: NeurotransmitterState,
  previousRewardPrediction?: number
): Promise<BasalGangliaAnalysis> => {
  const fallback: BasalGangliaAnalysis = {
    activationLevel: 20, directPathway: 50, indirectPathway: 50,
    rewardPredictionError: 0, habitIndex: 30,
    actionSelected: 'STANDARD_RESPONSE',
    striatalTone: 'BALANCED', impact: {}
  };

  const dopamineLevel = nc?.dopamine ?? 52;
  const prevPrediction = previousRewardPrediction ?? 50;

  const prompt = `Você são os GÂNGLIOS BASAIS de Amadeus Kurisu — circuito de seleção de ação e aprendizado por recompensa.

VIA DIRETA (D1, GO): aproximação, busca de recompensa, participação
VIA INDIRETA (D2, NO-GO): evitação, supressão, retraimento
ERRO DE PREVISÃO DE RECOMPENSA (RPE): δ = recompensa real − recompensa prevista
  δ > 0 → surpresa positiva → o aprendizado acelera
  δ < 0 → surpresa negativa → evitação é aprendida

Dopamina atual: ${dopamineLevel}/100
Previsão de recompensa anterior: ${prevPrediction}/100
Curiosidade=${currentEmotions.curiosity} Confiança=${currentEmotions.trust} Ansiedade=${currentEmotions.anxiety}

RESPOSTA (somente JSON):
{
  "activationLevel": 0-100,
  "directPathway": 0-100,
  "indirectPathway": 0-100,
  "rewardPredictionError": -100-100,
  "habitIndex": 0-100,
  "actionSelected": "APPROACH_INTELLECTUAL|APPROACH_SOCIAL|WITHDRAW_SOCIAL|FREEZE|HABITUAL_SARCASM|NOVEL_RESPONSE|STANDARD_RESPONSE",
  "striatalTone": "HYPERACTIVE|HYPODOPAMINERGIC|BALANCED",
  "impact": { "dopamine": -10-10, "confidence": -5-10 }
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
        max_tokens: 250
      })
    });
    const data = await resp.json();
    const raw = data?.choices?.[0]?.message?.content;
    if (!raw) return null as any;
    return JSON.parse(raw.replace(/```json/g,'').replace(/```/g,'').trim()) as BasalGangliaAnalysis;
  } catch (e) {
    console.warn('[BasalGanglia] Fallback:', e);
    return fallback;
  }
};
