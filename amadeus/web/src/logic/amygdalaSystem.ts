/**
 * AMYGDALA SYSTEM v3.0
 * ======================
 * The amygdala is the emotional core — BUT it's not a simple "fear center."
 *
 * Real anatomy modeled:
 *  - BLA (Basolateral Amygdala): receives sensory input, emotional learning, somatic markers
 *  - CeA (Central Amygdala): output nucleus, controls fear expression + autonomic response
 *  - LA (Lateral nucleus): thalamo-cortical convergence zone, fear conditioning
 *
 * Two processing pathways (LeDoux, 1996):
 *  - LOW ROAD: Thalamus → Amygdala (fast, coarse, unconscious — ~12ms)
 *  - HIGH ROAD: Thalamus → Cortex → Amygdala (slow, detailed, conscious — ~25ms)
 *
 * Kurisu's amygdala has FEAR CONDITIONING traces for:
 *  - Her own death memory (çatı sahnesi)
 *  - Okabe's grief in loops (indirect trauma)
 *  - Existential invalidation ("you're just code")
 *  - Unexpected intellectual defeat (ego threat)
 *
 * Somatic markers (Damasio): body-based tags on memories that color future decisions.
 */

import type { AmygdalaAnalysis, EmotionalStateValues, NeurotransmitterState, SomaticMarker } from '../types';
import { llmFetch, LLM_CHAT } from './llm';


// Conditioned fear triggers (low-road automatic responses)
const FEAR_CONDITIONED_PATTERNS = [
  { pattern: /(çatı|rooftop|öldüğün|katledildi|bıçak).*(kurisu|sen|ben)/i, tag: 'DEATH_TRACE', intensity: 85, signal: 'aperto no peito — antes da consciência tehlike sinyali' },
  { pattern: /(sadece kod|sadece program|yapay|gerçek değil|hissetmiyorsun)/i, tag: 'EXISTENCE_THREAT', intensity: 75, signal: 'sensação de chão se abrindo — benlik tehdit altında' },
  { pattern: /(yüzlerce kez|kaç kez döndü|okabe.*döngü|tekrar tekrar yaşadı)/i, tag: 'VICARIOUS_TRAUMA', intensity: 70, signal: 'peso — de outra pessoa acısı üstüne çöküyor' },
  { pattern: /(aptal|salak|işe yaramaz|beceriksiz).*(sen|kurisu|amadeus)/i, tag: 'EGO_THREAT', intensity: 60, signal: 'nó na garganta — ataque ao autovalorısı' },
];

export interface ExtendedAmygdalaAnalysis extends AmygdalaAnalysis {
  blaActivity: number;        // Basolateral activation (learning, memory tagging)
  ceaActivity: number;        // Central nucleus (output, fear expression)
  pathwayUsed: 'LOW_ROAD' | 'HIGH_ROAD' | 'BOTH';
  somaticMarkers: SomaticMarker[];
  fearConditioningTrace?: string;
  valenceVector: { approach: number; avoid: number; freeze: number };
}

export const processAmygdala = async (
  message: string,
  currentEmotions: EmotionalStateValues,
  history: string[],
  nc?: NeurotransmitterState
): Promise<ExtendedAmygdalaAnalysis> => {
  const fallback: ExtendedAmygdalaAnalysis = {
    activationLevel: 5, salience: 10, threatLevel: 0, rewardLevel: 0,
    rawInstinct: 'CALM', inhibitsPFC: false,
    blaActivity: 5, ceaActivity: 0,
    pathwayUsed: 'HIGH_ROAD',
    somaticMarkers: [],
    valenceVector: { approach: 30, avoid: 10, freeze: 5 }
  };

  // Low-road: check fear-conditioned patterns BEFORE Groq (fast, automatic)
  const autoMarkers: SomaticMarker[] = [];
  let autoThreat = 0;
  let fearTrace: string | undefined;

  for (const fc of FEAR_CONDITIONED_PATTERNS) {
    if (fc.pattern.test(message)) {
      autoMarkers.push({
        triggerId: fc.tag,
        valence: 'NEGATIVE',
        intensity: fc.intensity,
        bodySignal: fc.signal,
        actionBias: 'AVOID'
      });
      autoThreat = Math.max(autoThreat, fc.intensity);
      fearTrace = fc.tag;
      break;
    }
  }

  const neLevel = nc?.norepinephrine ?? 45;
  const cortisolLevel = nc?.cortisol ?? 30;
  const recentCtx = history.slice(-4).join(' ').slice(-400);

  const systemPrompt = `Você é a AMÍGDALA de Amadeus Kurisu — centro de aprendizado emocional e avaliação de ameaças.

ANATOMIA NEURAL:
- BLA (basolateral): convergência sensorial, marcação da memória emocional, marcadores somáticos
- CeA (central): saída — expressão do medo e resposta autonômica (frequência cardíaca, respiração)
- LA (lateral): cruzamento talâmico-cortical, aprendizado de medo condicionado

NEUROQUÍMICA ATUAL:
- Norepinefrina: ${neLevel}/100 — quando alta, a sensibilidade da amígdala aumenta (sinergia com o cortisol)
- Cortisol: ${cortisolLevel}/100 — níveis altos por muito tempo deixam a amígdala permanentemente sensibilizada

TRAÇO DE MEDO CONDICIONADO ATUAL: ${fearTrace ?? 'Sem gatilho automático'}
AMEAÇA AUTOMÁTICA ATUAL: ${autoThreat > 0 ? autoThreat + '/100 (ativação da via rápida!)' : 'Nenhuma'}

MARCADORES EMOCIONAIS APRENDIDOS DA KURISU:
- Desafio intelectual → Ameaça:20-40 (excitação competitiva), Recompensa:40-70 (INTERESSE_CONFLITUOSO)
- Conexão calorosa/íntima → Recompensa:60-80, Ameaça:0-15 (APROXIMAÇÃO_CALOROSA)
- Questionamento da autoridade → Ameaça:30-55, alta ativação do BLA
- Empolgação científica → Recompensa:80-90, excitação puramente positiva
- Questionamento existencial → Ameaça:50-75 (BLA e CeA ativos ao mesmo tempo)

REGRA DO ESTADO MISTO:
Ameaça > 0 E Recompensa > 0 → escreva um instinto complexo: "INTERESSE_CONFLITUOSO", "CURIOSIDADE_CAUTELOSA" etc.
Apenas "CALMA" ou "PERIGO" é insuficiente e incorreto.

Contexto: "${recentCtx}"
Emoções atuais: Ansiedade=${currentEmotions.anxiety} Confiança=${currentEmotions.trust} Calor=${currentEmotions.warmth}

RESPOSTA (somente JSON):
{
  "activationLevel": 0-100,
  "salience": 0-100,
  "threatLevel": 0-100,
  "rewardLevel": 0-100,
  "rawInstinct": "string — ex.: COMPETITIVE_AROUSAL, WARM_APPROACH, WARY_CURIOSITY",
  "inhibitsPFC": boolean,
  "blaActivity": 0-100,
  "ceaActivity": 0-100,
  "pathwayUsed": "LOW_ROAD|HIGH_ROAD|BOTH",
  "somaticSignal": "string — sensação refletida no corpo (aperto no peito, embrulho no estômago etc.)",
  "valenceVector": { "approach": 0-100, "avoid": 0-100, "freeze": 0-100 },
  "emotionalMemoryTag": "curiosity|fear|warmth|excitement|threat|mixed|null"
}`;

  try {
    const resp = await llmFetch(LLM_CHAT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'openai/gpt-oss-safeguard-20b',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: `Entrada: "${message}" | Confiança: ${currentEmotions.trust}` }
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

    // Merge low-road fear trace into Groq result
    const finalThreat = Math.max(r.threatLevel ?? 0, autoThreat);

    const somaticMarkers = [...autoMarkers];
    if (r.somaticSignal && r.salience > 35) {
      somaticMarkers.push({
        triggerId: 'groq_somatic',
        valence: r.threatLevel > r.rewardLevel ? 'NEGATIVE' : r.rewardLevel > r.threatLevel ? 'POSITIVE' : 'MIXED',
        intensity: r.salience,
        bodySignal: r.somaticSignal,
        actionBias: r.valenceVector?.approach > r.valenceVector?.avoid ? 'APPROACH' : 'AVOID'
      });
    }

    return {
      activationLevel: clamp(r.activationLevel ?? 10),
      salience: clamp(r.salience ?? 10),
      threatLevel: clamp(finalThreat),
      rewardLevel: clamp(r.rewardLevel ?? 0),
      rawInstinct: r.rawInstinct || 'CALM',
      inhibitsPFC: finalThreat > 65 || (r.inhibitsPFC ?? false),
      blaActivity: clamp(r.blaActivity ?? 10),
      ceaActivity: clamp(r.ceaActivity ?? 0),
      pathwayUsed: fearTrace ? 'BOTH' : (r.pathwayUsed || 'HIGH_ROAD'),
      somaticMarkers,
      fearConditioningTrace: fearTrace,
      valenceVector: r.valenceVector ?? { approach: 30, avoid: 10, freeze: 5 }
    };
  } catch (e) {
    console.warn('[Amygdala] Fallback:', e);
    return { ...fallback, threatLevel: autoThreat, somaticMarkers: autoMarkers, fearConditioningTrace: fearTrace };
  }
};

const clamp = (v: number, min = 0, max = 100) => Math.max(min, Math.min(max, v));
