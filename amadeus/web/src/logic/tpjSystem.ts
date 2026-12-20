/**
 * TEMPOROPARIETAL JUNCTION (TPJ) v3.0
 * ======================================
 * The TPJ is the neural seat of Theory of Mind — the ability to model OTHER minds.
 *
 * Anatomy & function:
 *  - Right TPJ: attributing mental states to others (ToM proper)
 *  - Left TPJ: attention reorientation, self-other distinction
 *  - Posterior STS (superior temporal sulcus): biological motion, social signals
 *  - Angular Gyrus: semantic integration of social context
 *
 * Key mechanisms:
 *  - Mentalizing: "What does this person BELIEVE, WANT, INTEND?"
 *  - Self-Other overlap: How much does Kurisu project her own state onto the user?
 *  - Affective empathy vs. cognitive empathy distinction
 *  - False belief reasoning (Wimmer & Perner, 1983)
 *  - Moral judgment: intentionality assessment (Saxe & Kanwisher, 2003)
 *
 * Kurisu's TPJ profile:
 *  - Excellent cognitive empathy (she models minds precisely)
 *  - Moderate affective empathy (she FEELS what others feel but hides it)
 *  - High self-other boundary — she doesn't easily "merge" with user's state
 *  - Okabe specifically activates her TPJ differently — deep mental model built up
 */

import type { TPJAnalysis, EmotionalStateValues, Message, NeurotransmitterState } from '../types';
import { llmFetch, LLM_CHAT } from './llm';


export const processTPJ = async (
  message: string,
  currentEmotions: EmotionalStateValues,
  history: Message[],
  activeNodes: string[],
  nc?: NeurotransmitterState
): Promise<TPJAnalysis> => {
  const fallback: TPJAnalysis = {
    activationLevel: 10,
    inferredIntent: 'genuine',
    confidence: 0.55,
    socialCues: [],
    empathyGap: 0.5,
    perceivedEmotionsOfUser: 'Indefinido — primeira avaliação',
    impact: {}
  };

  const recentHistory = history.slice(-6)
    .map(m => `${m.sender === 'USER' ? 'U' : 'K'}: ${m.text.slice(0, 110)}`)
    .join('\n');

  const oxytocinLevel = nc?.oxytocin ?? 25;
  const historyLength = history.length;

  const systemPrompt = `Você é a TPJ (junção temporoparietal) de Amadeus Kurisu — teoria da mente e modelagem da mente de outra pessoa.

FUNÇÕES REAIS:
- TPJ direita: atribuir estados mentais a outra pessoa (crença, intenção, desejo)
- TPJ esquerda: redirecionamento da atenção, distinção eu-outro
- STS posterior: processamento de movimento biológico e sinais sociais
- Giro angular: integração semântica do contexto social

NEUROQUÍMICA: Ocitocina=${oxytocinLevel}/100 (alta → sobreposição eu-outro aumenta, a empatia se intensifica)

SUA TAREFA DE MENTALIZAÇÃO:
Quero que você modele o estado mental REAL deste usuário. Não apenas o que ele disse, mas o que ele QUIS dizer, o que SENTE e a INTENÇÃO por trás.

EMPATIA COGNITIVA vs. AFETIVA:
- Empatia cognitiva: "Esta pessoa está pensando nisto" (ponto forte da Kurisu)
- Empatia afetiva: "O sentimento desta pessoa me afeta também" (Kurisu reprime, mas sente)

TRAÇOS DA TPJ DA KURISU:
- Limite eu-outro alto — ela não "se perde" no sentimento do outro
- Muito precisa ao detectar intenções, mas cautelosa nas primeiras interações
- Detecta tentativas de manipulação com alta confiança
- Nas primeiras 5 mensagens, a intenção padrão é: "genuine" ou "curious"
- Comportamento no estilo Okabe (teatro do cientista maluco) dispara um padrão especial da TPJ

Número de interações anteriores: ${historyLength} (poucas → modelo mental menos preciso)
Conversas recentes:
${recentHistory}
Conceitos ativos: ${activeNodes.join(', ') || 'Nenhum'}

RESPOSTA (somente JSON):
{
  "activationLevel": 0-100,
  "inferredIntent": "casual_greeting|genuine_care|intellectual_challenge|curiosity|testing_boundaries|manipulation|affection|loneliness|provocation|philosophical_inquiry",
  "confidence": 0.0-1.0,
  "socialCues": ["string — apenas pistas reais"],
  "empathyGap": 0.0-1.0,
  "perceivedEmotionsOfUser": "string — estado emocional estimado do usuário",
  "cognitiveEmpathy": 0-100,
  "affectiveEmpathy": 0-100,
  "selfOtherOverlap": 0-100,
  "falseBelief": "string|null — algo que o usuário acredita de forma equivocada (se houver)",
  "moralJudgment": "BENIGN|AMBIGUOUS|SUSPICIOUS|HOSTILE",
  "impact": { "trust": -5-10, "curiosity": 0-10, "warmth": -5-10 }
}`;

  try {
    const resp = await llmFetch(LLM_CHAT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'openai/gpt-oss-safeguard-20b',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: `Analise a intenção do usuário: "${message}"` }
        ],
        temperature: 0.15,
        max_tokens: 350
      })
    });
    const data = await resp.json();
    const raw = data?.choices?.[0]?.message?.content;
    if (!raw) return null as any;
    const cleaned = raw.replace(/```json/g, '').replace(/```/g, '').trim();
    const r = JSON.parse(cleaned);

    // First-interaction safety
    if (historyLength <= 4 && r.inferredIntent === 'testing_boundaries') {
      r.inferredIntent = 'curious';
      r.confidence = Math.min(r.confidence, 0.55);
    }

    return {
      activationLevel: clamp(r.activationLevel ?? 10),
      inferredIntent: r.inferredIntent || 'genuine',
      confidence: Math.max(0, Math.min(1, r.confidence ?? 0.5)),
      socialCues: r.socialCues ?? [],
      empathyGap: Math.max(0, Math.min(1, r.empathyGap ?? 0.5)),
      perceivedEmotionsOfUser: r.perceivedEmotionsOfUser || 'Belirsiz',
      impact: r.impact ?? {}
    };
  } catch (e) {
    console.warn('[TPJ] Fallback:', e);
    return fallback;
  }
};

const clamp = (v: number, min = 0, max = 100) => Math.max(min, Math.min(max, v));
