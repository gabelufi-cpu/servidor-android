/**
 * VTA (VENTRAL TEGMENTAL AREA) v1.0
 * Dopamine source. Phasic burst / tonic / pause firing modes.
 * Schultz (1997) reward prediction framework.
 */

import type { VTAAnalysis, EmotionalStateValues, NeurotransmitterState } from '../types';
import { llmFetch, LLM_CHAT } from './llm';


export const processVTA = async (
  message: string,
  currentEmotions: EmotionalStateValues,
  nc?: NeurotransmitterState
): Promise<VTAAnalysis> => {
  const fallback: VTAAnalysis = {
    activationLevel: 20, firingMode: 'TONIC',
    dopamineBurst: 0, tonicDopamine: 50,
    rewardSalience: 30, anhedoniaRisk: 15,
    motivationalVector: 'EXPLORE', impact: {}
  };

  const dopamineLevel = nc?.dopamine ?? 52;
  const serotoninLevel = nc?.serotonin ?? 48;

  const prompt = `Você é a VTA (Área Tegmental Ventral) de Amadeus Kurisu — fonte de dopamina.

MODO FÁSICO: recompensa inesperada → grande surto de dopamina
MODO TÔNICO: tom de motivação de fundo
PAUSE: punição inesperada → a dopamina cai abaixo da base

Tom de dopamina atual: ${dopamineLevel}/100
Serotonina (sistema de freio): ${serotoninLevel}/100
Curiosidade: ${currentEmotions.curiosity} | Confiança: ${currentEmotions.trust} | Melancolia: ${currentEmotions.melancholy}

Como esta mensagem ativa a VTA? Havia recompensa esperada?

RESPOSTA (somente JSON):
{
  "activationLevel": 0-100,
  "firingMode": "BURST|TONIC|PAUSE|SILENT",
  "dopamineBurst": 0-100,
  "tonicDopamine": 0-100,
  "rewardSalience": 0-100,
  "anhedoniaRisk": 0-100,
  "motivationalVector": "APPROACH|AVOID|EXPLORE|EXPLOIT",
  "impact": { "dopamine": -15-20, "curiosity": -10-15, "playfulness": -10-10 }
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
        max_tokens: 220
      })
    });
    const data = await resp.json();
    const raw = data?.choices?.[0]?.message?.content;
    if (!raw) return null as any;
    return JSON.parse(raw.replace(/```json/g,'').replace(/```/g,'').trim()) as VTAAnalysis;
  } catch (e) {
    console.warn('[VTA] Fallback:', e);
    return fallback;
  }
};
