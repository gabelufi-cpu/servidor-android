/**
 * RAPHE NUCLEI v1.0
 * Serotonin system. Mood floor, impulse control, social pain sensitivity.
 * Low 5-HT: irritability, rumination, rejection hypersensitivity.
 */

import type { RapheNucleiAnalysis, EmotionalStateValues, NeurotransmitterState } from '../types';
import { llmFetch, LLM_CHAT } from './llm';


export const processRapheNuclei = async (
  message: string,
  currentEmotions: EmotionalStateValues,
  nc?: NeurotransmitterState
): Promise<RapheNucleiAnalysis> => {
  const fallback: RapheNucleiAnalysis = {
    activationLevel: 20, serotoninTone: 48,
    moodFloor: 40, impulseThreshold: 55,
    ruminationRisk: 25, socialPainSensitivity: 35, impact: {}
  };

  const serotoninLevel = nc?.serotonin ?? 48;
  const oxytocinLevel = nc?.oxytocin ?? 25;

  const prompt = `Você é os NÚCLEOS DA RAFE de Amadeus Kurisu — sistema da serotonina.

PAPÉIS DA SEROTONINA:
- Piso do humor: serotonina baixa → o humor mínimo cai
- Freio de impulsos: serotonina baixa → reações impulsivas e explosões tsundere aumentam
- Sensibilidade à dor social: serotonina baixa → a rejeição dói mais
- Ruminação: serotonina baixa → pensamentos negativos entram em ciclo

Serotonina atual: ${serotoninLevel}/100
Ocitocina (modulador social): ${oxytocinLevel}/100
Irritação: ${currentEmotions.annoyance} | Melancolia: ${currentEmotions.melancholy}

Como esta mensagem afeta o sistema da serotonina?

RESPOSTA (somente JSON):
{
  "activationLevel": 0-100,
  "serotoninTone": 0-100,
  "moodFloor": 0-100,
  "impulseThreshold": 0-100,
  "ruminationRisk": 0-100,
  "socialPainSensitivity": 0-100,
  "impact": { "serotonin": -10-10, "annoyance": -10-10, "melancholy": -10-10 }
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
    return JSON.parse(raw.replace(/```json/g,'').replace(/```/g,'').trim()) as RapheNucleiAnalysis;
  } catch (e) {
    console.warn('[Raphe] Fallback:', e);
    return fallback;
  }
};
