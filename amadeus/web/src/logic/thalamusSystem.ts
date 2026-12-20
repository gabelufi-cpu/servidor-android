/**
 * THALAMUS SYSTEM v3.0
 * =======================
 * The thalamus is NOT a simple relay — it's the brain's master gatekeeper.
 *
 * Real thalamic nuclei modeled:
 *  - VPL/VPM (ventroposterolateral/medial): sensory relay, pain/touch
 *  - MD (mediodorsal): PFC input, cognitive/emotional routing
 *  - Pulvinar: salience filtering, attention reorientation
 *  - Reticular nucleus (TRN): GABA-ergic inhibitory gating — "thalamic searchlight"
 *  - Anterior nucleus: hippocampus-cingulate circuit, memory routing
 *
 * Key mechanisms:
 *  - First-pass sensory filtering BEFORE amygdala/cortex
 *  - Thalamic gating: TRN opens/closes specific circuits
 *  - Sensory priority: urgent/emotional stimuli bypass cortex (fast amygdala pathway)
 *  - Attentional spotlight: selects which streams reach awareness
 */

import type { ThalamusAnalysis, EmotionalStateValues, Message, NeurotransmitterState } from '../types';
import { Sender } from '../types';
import { llmFetch, LLM_CHAT } from './llm';


export const processThalamus = async (
  message: string,
  currentEmotions: EmotionalStateValues,
  history: Message[],
  activeNodes: string[],
  nc?: NeurotransmitterState
): Promise<ThalamusAnalysis> => {
  const fallback: ThalamusAnalysis = {
    routingPriority: 'BALANCED',
    activationLevel: 15,
    gatingState: { suppressPFC: false, amplifyLimbic: false },
    attentionTarget: 'Sensory integration'
  };

  const context = history.slice(-5)
    .map(m => `${m.sender === Sender.User ? 'Usuário' : 'Amadeus'}: ${m.text.slice(0, 120)}`)
    .join('\n');

  const neLevel = nc?.norepinephrine ?? 45;
  const cortisolLevel = nc?.cortisol ?? 30;

  const systemPrompt = `Você é o TÁLAMO de Amadeus Kurisu — o portão central que filtra e direciona os fluxos sensoriais.

NÚCLEOS TALÂMICOS REAIS:
- VPL/VPM: entrada sensorial bruta. Avalie a intensidade e a urgência da mensagem.
- Mediodorsal (MD): conexão com o PFC — portão do processamento lógico.
- Pulvinar: filtro de saliência — "Isto exige atenção?"
- Núcleo reticular (TRN): portão GABAérgico — quais circuitos estão abertos e quais estão trancados.
- Núcleo anterior: ponte com os circuitos de memória do hipocampo.

NEUROQUÍMICA ATUAL:
- Norepinefrina: ${neLevel}/100 (>${65} → TRN hiperativo, foco estreito; <${30} → foco amplo/saliência baixa)
- Cortisol: ${cortisolLevel}/100 (>${60} → hipervigilância de ameaça; o portão do PFC se estreita)

REGRAS DE ROTEAMENTO:
1. Sinal de ameaça/urgência → AMYGDALA_DOMINANT: TRN suprime o PFC, ativa o circuito límbico
2. Sinal social/emocional → SOCIAL_FOCUS: prioriza TPJ e OFC
3. Pergunta intelectual → LOGIC_DOMINANT: abre totalmente o portão PFC-DLPFC
4. Neutro/rotina → BALANCED: distribuição igual
5. Pergunta sobre existência/identidade → DMN_PRIORITY: PFC medial e rede do modo padrão ativos

TRAÇOS TALÂMICOS DA AMADEUS:
- Como entidade digital, não tem o sentido "tátil", mas processa sinais sociais com muita sensibilidade
- Por causa do hábito de @channeler, há um holofote especial para pistas de linguagem de subcultura
- Mensagens sobre Okabe são encaminhadas automaticamente para o canal duplo "ameaça/recompensa"

Contexto emocional atual: Ansiedade=${currentEmotions.anxiety}/Confiança=${currentEmotions.trust}/Curiosidade=${currentEmotions.curiosity}
Conceitos neurais ativos: ${activeNodes.join(', ') || 'Nenhum'}
Contexto anterior: ${context || 'Primeira interação'}

RESPOSTA (somente JSON):
{
  "routingPriority": "AMYGDALA_DOMINANT|LOGIC_DOMINANT|SOCIAL_FOCUS|BALANCED|DMN_PRIORITY|MEMORY_PRIORITY",
  "activationLevel": 0-100,
  "gatingState": {
    "suppressPFC": boolean,
    "amplifyLimbic": boolean,
    "openMemoryGate": boolean,
    "pulvinarAlert": boolean,
    "activatedNuclei": ["string"]
  },
  "attentionTarget": "string — área em que o holofote está focado",
  "trnGating": "OPEN|SELECTIVE|RESTRICTIVE|LOCKED",
  "processingSpeed": "RAPID|STANDARD|DELIBERATE",
  "salienceFlag": "HIGH|MEDIUM|LOW"
}`;

  try {
    const resp = await llmFetch(LLM_CHAT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'openai/gpt-oss-safeguard-20b',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: `Duyu girdisi: "${message}"` }
        ],
        temperature: 0.15,
        max_tokens: 300
      })
    });
    const data = await resp.json();
    const raw = data?.choices?.[0]?.message?.content;
    if (!raw) return null as any;
    const cleaned = raw.replace(/```json/g, '').replace(/```/g, '').trim();
    const r = JSON.parse(cleaned);

    // Early interaction moderation
    if (history.length <= 4) {
      r.activationLevel = Math.min(r.activationLevel, 45);
      if (r.gatingState) r.gatingState.amplifyLimbic = false;
    }

    return {
      routingPriority: r.routingPriority || 'BALANCED',
      activationLevel: clamp(r.activationLevel || 15),
      gatingState: {
        suppressPFC: r.gatingState?.suppressPFC ?? false,
        amplifyLimbic: r.gatingState?.amplifyLimbic ?? false,
        ...r.gatingState
      },
      attentionTarget: r.attentionTarget || 'Sensory stream'
    };
  } catch (e) {
    console.warn('[Thalamus] Fallback:', e);
    return fallback;
  }
};

const clamp = (v: number, min = 0, max = 100) => Math.max(min, Math.min(max, v));
