/**
 * PERSONA LAYER (Token Compression Gate) v1.0
 * =============================================
 * Groq llama-3.1-8b-instant kullanarak 13 beyin modülünün çıktısını
 * ~150 tokena sıkıştırır. Gemini bu özeti görür — 1000+ token ham rapor değil.
 *
 * Çalışma prensibi:
 *  1. Tüm sub-modül sonuçları ham olarak gelir
 *  2. llama-3.1-8b-instant hızlıca en önemli sinyalleri çıkarır
 *  3. Gemini sadece bu özeti + konuşma geçmişini alır
 *  4. Gemini input token tasarrufu: ~70-80%
 */

import type {
  EmotionalStateValues, AmygdalaAnalysis, ACCAnalysis, LimbicAnalysis,
  TPJAnalysis, NeurotransmitterState, DMNAnalysis, BasalGangliaAnalysis
} from '../types';
import { llmFetch, LLM_CHAT } from './llm';


export interface PersonaCompression {
  coreState: string;        // ~50 token: emotional + neurochemical core
  dominantDrive: string;    // ~30 token: what she most wants/fears right now
  responseInstinct: string; // ~30 token: how she's inclined to respond
  internalConflict: string; // ~20 token: ACC/tsundere tension
  bodySignal: string;       // ~20 token: insula somatic marker
}

export const compressViaPersonaLayer = async (
  emotions: EmotionalStateValues,
  nc: NeurotransmitterState,
  amygdala: AmygdalaAnalysis,
  acc: ACCAnalysis,
  limbic: LimbicAnalysis,
  tpj: TPJAnalysis,
  dmn: DMNAnalysis,
  basalGanglia: BasalGangliaAnalysis,
  metaCognitionNote: string,
  workingMemoryTop: string,
  personalityDrift: { guardedness: number; trustBuilt: number; vulnerabilityExposed: number; intellectualArousal: number }
): Promise<PersonaCompression> => {
  
  const fallback: PersonaCompression = {
    coreState: `Emoção: curiosidade=${emotions.curiosity} calor=${emotions.warmth} ansiedade=${emotions.anxiety} confiança=${emotions.trust}`,
    dominantDrive: basalGanglia.actionSelected,
    responseInstinct: limbic.reactionStyle ?? 'neutral',
    internalConflict: acc.internalDissonance,
    bodySignal: 'Neutro'
  };


  const rawData = [
    `DA:${nc.dopamine.toFixed(0)} 5HT:${nc.serotonin.toFixed(0)} NE:${nc.norepinephrine.toFixed(0)} Cort:${nc.cortisol.toFixed(0)}`,
    `Amy:T${amygdala.threatLevel}/R${amygdala.rewardLevel} ${amygdala.rawInstinct}${amygdala.inhibitsPFC?' hijack':''}`,
    `ACC:${acc.conflictDetected?`⚔️${acc.internalDissonance.slice(0,30)}`:'ok'} ts:${(acc as any).tsundereConflict??false}`,
    `Lim:${limbic.userTone} ${limbic.toneTrend??'stable'} "${limbic.kurisuInternalConflict.slice(0,30)}"`,
    `TPJ:${tpj.inferredIntent}(${(tpj.confidence*100).toFixed(0)}%) ${tpj.perceivedEmotionsOfUser?.slice(0,20)??''}`,
    `BG:GO${basalGanglia.directPathway}/NG${basalGanglia.indirectPathway} ${basalGanglia.actionSelected} RPE:${basalGanglia.rewardPredictionError}`,
    `DMN:${dmn.selfReferentialActivity}% "${dmn.futureSimulation?.slice(0,30)??''}"`,
    `Meta:"${metaCognitionNote.slice(0,50)}" WM:${workingMemoryTop}`,
    `PD:G${personalityDrift.guardedness.toFixed(0)}/T${personalityDrift.trustBuilt.toFixed(0)}/V${personalityDrift.vulnerabilityExposed.toFixed(0)}/I${personalityDrift.intellectualArousal.toFixed(0)}`
  ].join('\n');

  const systemPrompt = `Você é uma camada intermediária que resume o relatório cerebral de Amadeus Kurisu.
Tarefa: resuma os dados brutos do cérebro abaixo em 4 frases curtas (cerca de 150 palavras no total).
Retorne somente JSON, sem mais nada.

Formato:
{
  "coreState": "Resumo emocional e neuroquímico (1 frase)",
  "dominantDrive": "O que ela quer agora / por que evita algo (1 frase)",
  "responseInstinct": "Como tende a reagir (1 frase)",
  "internalConflict": "Se houver conflito interno, qual (1 frase curta; se não houver, 'Nenhum')",
  "bodySignal": "O que sente no corpo (1 expressão curta)"
}`;

  try {
    const resp = await llmFetch(LLM_CHAT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: rawData }
        ],
        temperature: 0.1,
        max_tokens: 300
      })
    });

    if (!resp.ok) { console.warn(`[Claude] ${resp.status} — personaLayer fallback`); return null as any; }
    const data = await resp.json();
    const raw = data?.choices?.[0]?.message?.content;
    if (!raw) return null as any;
    const cleaned = raw.replace(/```json/g,'').replace(/```/g,'').trim();
    const result = JSON.parse(cleaned);
    return {
      coreState:         result.coreState         || fallback.coreState,
      dominantDrive:     result.dominantDrive      || fallback.dominantDrive,
      responseInstinct:  result.responseInstinct   || fallback.responseInstinct,
      internalConflict:  result.internalConflict   || fallback.internalConflict,
      bodySignal:        result.bodySignal          || fallback.bodySignal,
    };
  } catch (e) {
    console.warn('[PersonaLayer] Fallback:', e);
    return fallback;
  }
};
