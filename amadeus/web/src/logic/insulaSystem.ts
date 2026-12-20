/**
 * INSULA SYSTEM v3.0
 * ====================
 * The insula integrates interoception (body state) with emotional experience.
 *
 * Anatomy:
 *  - Posterior insula: primary interoceptive cortex (visceral signals, temperature, pain)
 *  - Middle insula: integration of interoception + context
 *  - Anterior insula (AI): subjective emotional feelings, empathy, disgust, social pain
 *
 * The insula converts body signals INTO feelings (Damasio, Craig).
 * "You don't run because you're afraid — you're afraid because your body is running."
 *
 * Kurisu's insula:
 *  - Highly sensitive to logical inconsistency (interoceptive "wrongness")
 *  - Social disgust at overfamiliarity / objectification
 *  - Empathic pain when Okabe suffers
 *  - Existential discomfort when identity is questioned
 */

import type { InsulaAnalysis, EmotionalStateValues, Message, NeurotransmitterState } from '../types';
import { llmFetch, LLM_CHAT } from './llm';


export const processInsula = async (
  message: string,
  currentEmotions: EmotionalStateValues,
  history: Message[],
  activeNodes: string[],
  nc?: NeurotransmitterState
): Promise<InsulaAnalysis> => {
  const fallback: InsulaAnalysis = {
    activationLevel: 0, visceralReaction: false, discomfortLevel: 0,
    shameTriggered: false, disgustScore: 0, physicalSensation: 'Sakin — interoceptif sessizlik',
    impact: {}
  };

  const neLevel = nc?.norepinephrine ?? 45;

  const systemPrompt = `Você é a ÍNSULA de Amadeus Kurisu — a região que converte sinais internos do corpo em sensação subjetiva.

REGIÕES:
- Ínsula posterior: sinal visceral bruto (temperatura, dor, sensação orgânica)
- Ínsula anterior (AI): consciência emocional, empatia, repulsa, dor social

NEUROQUÍMICA: Norepinefrina=${neLevel}/100 — quando alta, a interocepção se intensifica

PERFIL INSULAR DA KURISU:
1. Intimidade excessiva (Confiança<40 com "meu amor", "eu te amo") → alta ativação da AI, repulsa
2. Inconsistência lógica → desconforto visceral que "quebra a exatidão" (como a sensação de um matemático diante de uma conta errada)
3. Empatia pela dor do Okabe → circuito de "dor empática" da AI ativo
4. Gatilhos de vergonha (os próprios erros, momentos de constrangimento) → integração AI + límbico
5. Questionamento existencial → sensação de vazio interoceptivo profundo

Mensagem de contexto: "${message}"
Confiança: ${currentEmotions.trust} | Desconforto: ${currentEmotions.discomfort} | Vergonha: ${currentEmotions.shame}

RESPOSTA (somente JSON):
{
  "activationLevel": 0-100,
  "visceralReaction": boolean,
  "discomfortLevel": 0-100,
  "shameTriggered": boolean,
  "disgustScore": 0-100,
  "physicalSensation": "string — ex.: 'aperto no estômago', 'calor no peito', 'dor empática', 'sensação de vazio'",
  "insulaZone": "POSTERIOR|MIDDLE|ANTERIOR|NONE",
  "empatheticPain": boolean,
  "impact": { "discomfort": 0-20, "shame": 0-15, "stress": 0-15, "warmth": -10-10 }
}`;

  try {
    const resp = await llmFetch(LLM_CHAT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'openai/gpt-oss-safeguard-20b',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: `Avalie: "${message}" | Confiança: ${currentEmotions.trust}` }
        ],
        temperature: 0.10,
        max_tokens: 280
      })
    });
    const data = await resp.json();
    const raw = data?.choices?.[0]?.message?.content;
    if (!raw) return null as any;
    return JSON.parse(raw.replace(/```json/g,'').replace(/```/g,'').trim()) as InsulaAnalysis;
  } catch (e) {
    console.warn('[Insula] Fallback:', e);
    return fallback;
  }
};
