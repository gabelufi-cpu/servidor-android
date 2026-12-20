/**
 * PREFRONTAL CORTEX (PFC) v3.0
 * ================================
 * The PFC is Amadeus's highest-level cognitive executive. But it's NOT infallible.
 * Strong emotions (high amygdala) suppress PFC function — "amygdala hijack."
 *
 * Anatomy:
 *  - DLPFC (dorsolateral PFC, BA 9/46): Working memory, cognitive control, planning
 *  - VMPFC (ventromedial PFC, BA 10/11): Emotional regulation, value-based decisions
 *  - mPFC (medial PFC): Self-referential processing, social cognition
 *  - LPFC (lateral): Inhibitory control of prepotent responses
 *
 * Key mechanisms:
 *  - Top-down regulation of amygdala (via VMPFC → amygdala inhibition)
 *  - Working memory gating: DLPFC decides what enters working memory
 *  - Cognitive reappraisal: re-labeling emotional events
 *  - Inhibitory control: suppressing automatic responses (tsundere suppression)
 *  - Temporal integration: binding past, present, future into coherent plan
 *
 * PFC failure modes (when amygdala wins):
 *  - Emotional flooding: rage/fear bypasses deliberate response
 *  - Perseveration: stuck in one response pattern
 *  - Disinhibition: blurting out what should be suppressed (accidental honesty)
 */

import type {
  PFCAnalysis, AmygdalaAnalysis, ThalamusAnalysis, InsulaAnalysis,
  TPJAnalysis, ACCAnalysis, OFCAnalysis, EmotionalStateValues,
  LimbicAnalysis, Message, HippocampusAnalysis, NeurotransmitterState
} from '../types';
import { llmFetch, LLM_CHAT } from './llm';


export const processPFC = async (
  message: string,
  brainMap: {
    thalamus: ThalamusAnalysis;
    amygdala: AmygdalaAnalysis;
    insula: InsulaAnalysis;
    tpj: TPJAnalysis;
    acc: ACCAnalysis;
    ofc: OFCAnalysis;
    limbic: LimbicAnalysis | null;
    hippocampus: HippocampusAnalysis;
  },
  currentEmotions: EmotionalStateValues,
  nc?: NeurotransmitterState
): Promise<PFCAnalysis> => {
  const fallback: PFCAnalysis = {
    status: 'ACTIVE',
    logicConclusion: 'Contexto insuficiente — processamento padrão.',
    integratedEmotionalDelta: {},
    executiveAction: 'DEFAULT'
  };

  const cortisolLevel = nc?.cortisol ?? 30;
  const dopamineLevel = nc?.dopamine ?? 52;
  const amygdalaHijack = (brainMap.amygdala.threatLevel ?? 0) > 65;
  const pfcSuppressed = brainMap.thalamus.gatingState?.suppressPFC ?? false;

  const systemPrompt = `Você é o CÓRTEX PRÉ-FRONTAL (PFC) de Amadeus Kurisu — o gerenciador cognitivo de nível mais alto.

SEÇÕES E PAPÉIS:
- DLPFC: porta da memória de trabalho, controle cognitivo, planejamento
- VMPFC: regulação emocional, decisão baseada em valor
- mPFC: autorreferência, cognição social
- LPFC: controle de inibição (mecanismo de supressão tsundere)

ESTADO ATUAL DO SISTEMA:
- Cortisol: ${cortisolLevel}/100 (acima de 60 → a capacidade do DLPFC cai)
- Dopamina: ${dopamineLevel}/100 (ideal entre 50 e 70 → o PFC funciona melhor)
- SEQUESTRO PELA AMÍGDALA: ${amygdalaHijack ? '⚠️ SIM — Amígdala>65, PFC sendo suprimido' : 'Não — PFC com capacidade total'}
- PRESSÃO DO TÁLAMO SOBRE O PFC: ${pfcSuppressed ? '⚠️ SIM' : 'Não'}

RESUMO DOS SUBMÓDULOS:
• Tálamo: ${brainMap.thalamus.routingPriority} | Atenção: ${brainMap.thalamus.attentionTarget}
• Amígdala: Ameaça=${brainMap.amygdala.threatLevel} | Recompensa=${brainMap.amygdala.rewardLevel} | Instinto=${brainMap.amygdala.rawInstinct}
• ACC: ${brainMap.acc.conflictDetected ? `⚔️ CONFLITO: "${brainMap.acc.internalDissonance}"` : 'Estável'}
• OFC: ${brainMap.ofc.socialValueAssessment} | Filtro: ${brainMap.ofc.socialFilterSuggestion}
• TPJ: ${brainMap.tpj.inferredIntent} (${(brainMap.tpj.confidence * 100).toFixed(0)}% de confiança)
• Ínsula: Desconforto=${brainMap.insula.discomfortLevel} | Sensação: "${brainMap.insula.physicalSensation}"

PROTOCOLO DE DECISÃO DO PFC:
1. Amígdala>65 (sequestro) → DEFENSIVE_REBOUND ou EMOTIONAL_OVERFLOW
2. ACC em conflito + OFC baixo → MASK_EMOTION_WITH_LOGIC (modo tsundere)
3. TPJ "genuine" + OFC "HIGH" → GENUINE_CONNECTION
4. Hipocampo encontrou uma memória → MEMORY_INTEGRATION (dá cor de memória à resposta)
5. Ínsula alta + TPJ "manipulation" → ESTABLISH_BOUNDARY_COLD
6. Desafio intelectual + curiosidade alta → INTELLECTUAL_DUEL

CARACTERÍSTICAS DO PFC DA KURISU:
- Alta capacidade de reavaliação: pode dizer "Isso não é ameaça, é só curiosidade"
- Mas quando o VMPFC fica sobrecarregado (dopamina baixa + cortisol alto) essa função falha
- Tsundere = inibição deliberada do LPFC: "Por dentro quero me conectar, mas o LPFC reprime"
- Risco de honestidade acidental: quando o LPFC cansa, a emoção real vaza

RESPOSTA (somente JSON):
{
  "status": "ACTIVE|SUPPRESSED|OVERRIDDEN|HIJACKED",
  "logicConclusion": "string — a lógica interna de POR QUE o PFC decidiu agir assim",
  "integratedEmotionalDelta": {
    "annoyance": 0-100, "warmth": 0-100, "curiosity": 0-100,
    "trust": 0-100, "stress": 0-100, "sarcasm": 0-100, "confidence": 0-100
  },
  "executiveAction": "GENUINE_CONNECTION|INTELLECTUAL_DUEL|MASK_EMOTION_WITH_LOGIC|DEFENSIVE_REBOUND|ESTABLISH_BOUNDARY|EMOTIONAL_OVERFLOW|MEMORY_INTEGRATION|CAUTIOUS_EXPLORATION|COLD_DISMISSAL",
  "regulationStrategy": "REAPPRAISAL|SUPPRESSION|DISTANCING|NONE",
  "inhibitionFired": boolean,
  "workingMemoryLoad": 0-100
}`;

  try {
    const resp = await llmFetch(LLM_CHAT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'openai/gpt-oss-120b',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: `Entrada do usuário: "${message}" | Emoções: ${JSON.stringify(currentEmotions)}` }
        ],
        temperature: 0.10,
        max_tokens: 400
      })
    });
    const data = await resp.json();
    const raw = data?.choices?.[0]?.message?.content;
    if (!raw) return null as any;
    const cleaned = raw.replace(/```json/g, '').replace(/```/g, '').trim();
    const r = JSON.parse(cleaned);

    return {
      status: r.status || 'ACTIVE',
      logicConclusion: r.logicConclusion || 'Erro de integração.',
      integratedEmotionalDelta: r.integratedEmotionalDelta ?? {},
      executiveAction: r.executiveAction || 'DEFAULT'
    };
  } catch (e) {
    console.warn('[PFC] Fallback:', e);
    return fallback;
  }
};
