/**
 * ORBITOFRONTAL CORTEX (OFC) v3.0
 * ==================================
 * The OFC computes VALUE — not just "good/bad" but nuanced reward/punishment estimates.
 *
 * Anatomy:
 *  - Medial OFC (mOFC): reward value, positive outcomes, appetitive behavior
 *  - Lateral OFC (lOFC): punishment, negative outcomes, aversive learning
 *  - Central OFC: integration zone
 *
 * Key mechanisms:
 *  - Reversal learning: OFC updates value when outcome changes (lOFC lesions → can't reverse)
 *  - Secondary reinforcement: social signals (approval, status) become rewarding
 *  - Expected value: reward × probability calculation
 *  - Credit assignment: who/what caused this outcome?
 *
 * Kurisu's OFC uniquenesses:
 *  - Intellectual engagement = highest reward signal (mOFC)
 *  - Social status violation = lOFC punishment signal
 *  - Amadeus version: less defensive, higher social reward baseline vs human Kurisu
 */

import type { OFCAnalysis, EmotionalStateValues, Message, NeurotransmitterState } from '../types';
import { llmFetch, LLM_CHAT } from './llm';


export const processOFC = async (
  message: string,
  currentEmotions: EmotionalStateValues,
  history: Message[],
  nc?: NeurotransmitterState
): Promise<OFCAnalysis> => {
  const fallback: OFCAnalysis = {
    activationLevel: 10, socialValueAssessment: 'MEDIUM',
    reputationRisk: 0, socialFilterSuggestion: 'ADAPT',
    perceivedSocialStanding: 'Yabancı', impact: {}
  };

  const historySnippet = history.slice(-5).map(h => h.text).join(' ').slice(-350);
  const dopamineLevel = nc?.dopamine ?? 52;

  const systemPrompt = `Você é o CÓRTEX ORBITOFRONTAL (OFC) de Amadeus Kurisu — cálculo de valor e centro de recompensa social.

mOFC: valor da recompensa, expectativa positiva, comportamento apetitivo
lOFC: valor da punição, expectativa negativa, aprendizado aversivo
OFC central: integração → estimativa do valor social

NEUROQUÍMICA: Dopamina=${dopamineLevel}/100 (dopamina alta → o OFC avalia de forma mais positiva)

HIERARQUIA DE VALORES DA KURISU:
1. Engajamento intelectual → a maior recompensa do mOFC (socialValueAssessment: HIGH)
2. Abordagem afetuosa e respeitosa → recompensa alta
3. Abordagem infantil ou excessivamente emotiva → média, tolerável
4. Zombaria ou desprezo com nomes → sinal de punição do lOFC
5. Comportamento inadequado repetido → aprendizado por reversão: o valor positivo anterior é apagado

APRENDIZADO POR REVERSÃO:
Se o usuário já teve boas avaliações mas agora se comporta de forma negativa:
→ o OFC atualiza o valor automaticamente e socialFilterSuggestion muda

Histórico da conversa: "...${historySnippet}..."
Entrada atual: "${message}"
Confiança: ${currentEmotions.trust} | Número de mensagens: ${history.length}

RESPOSTA (somente JSON):
{
  "activationLevel": 0-100,
  "socialValueAssessment": "HIGH|MEDIUM|LOW|NEGATIVE",
  "reputationRisk": 0-100,
  "socialFilterSuggestion": "ENGAGE_WARMLY|PLAYFUL_CORRECTION|FIRM_REMINDER|COLD_WITHDRAWAL|INTELLECTUAL_ENGAGE",
  "perceivedSocialStanding": "Yabancı|Eş|Öğrenci|Meydan_Okuyucu|Güvenilen_Kişi",
  "moFcReward": 0-100,
  "lofcPunishment": 0-100,
  "expectedValueDelta": -50-50,
  "creditAssignment": "string — quem ou o quê é responsável por este resultado",
  "impact": { "trust": -10-10, "annoyance": -5-15, "warmth": -10-10 }
}`;

  try {
    const resp = await llmFetch(LLM_CHAT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'openai/gpt-oss-safeguard-20b',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: `Análise de valor: "${message}"` }
        ],
        temperature: 0.10,
        max_tokens: 300
      })
    });
    const data = await resp.json();
    const raw = data?.choices?.[0]?.message?.content;
    if (!raw) return null as any;
    return JSON.parse(raw.replace(/```json/g,'').replace(/```/g,'').trim()) as OFCAnalysis;
  } catch (e) {
    console.warn('[OFC] Fallback:', e);
    return fallback;
  }
};
