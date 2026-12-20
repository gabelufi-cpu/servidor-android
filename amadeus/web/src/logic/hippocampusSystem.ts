/**
 * HIPPOCAMPUS SYSTEM v3.0
 * ========================
 * The hippocampus is NOT just a "memory recorder." It's a dynamic pattern matcher
 * and context engine that shapes CURRENT experience through past templates.
 *
 * Real anatomy modeled:
 *  - DG (Dentate Gyrus): Pattern SEPARATION — distinguishes new from similar old patterns
 *  - CA3: Pattern COMPLETION — reconstructs full memory from partial cue
 *  - CA1: Comparator — mismatch detector (novelty signal)
 *  - Subiculum: Output → cortex, amygdala, hypothalamus
 *  - Entorhinal Cortex: Interface with neocortex
 *
 * Key mechanisms:
 *  - Episodic memory indexing (O'Keefe & Nadel, 1978)
 *  - Pattern completion vs. separation tradeoff (CA3 vs DG)
 *  - Memory reconsolidation: retrieved memories become temporarily labile
 *  - Temporal compression: older memories lose detail, gain gist
 *  - Context-dependent retrieval: encoding context must match retrieval context
 */

import type { HippocampusAnalysis, SynthesizedMemory, NeurotransmitterState } from '../types';
import { llmFetch, LLM_CHAT } from './llm';


export interface ExtendedHippocampusAnalysis extends HippocampusAnalysis {
  patternCompletionFired: boolean;   // CA3 reconstructed a full memory from partial cue
  patternSeparationStrength: number; // DG: 0-100, how different this is from stored patterns
  noveltySignal: number;             // CA1 mismatch: 0=familiar, 100=completely new
  reconsolidationRisk: number;       // 0-100: is a retrieved memory being altered right now?
  temporalDistance: 'RECENT' | 'INTERMEDIATE' | 'REMOTE' | 'NONE';
  retrievedMemoryId?: string;
  contextualCueing: string;          // What contextual cue triggered retrieval
  acetylcholineInfluence: string;    // How ACh level affected this retrieval
}

export const processHippocampus = async (
  message: string,
  memories: SynthesizedMemory[],
  activeNodes: string[],
  nc?: NeurotransmitterState
): Promise<ExtendedHippocampusAnalysis> => {
  const fallback: ExtendedHippocampusAnalysis = {
    episodicMemoryFound: false,
    emotionalTag: 'neutral',
    contextSimilarity: 0,
    patternConfidence: 0,
    note: 'Início com memória vazia — o giro denteado registra um novo rastro',
    patternCompletionFired: false,
    patternSeparationStrength: 85,
    noveltySignal: 90,
    reconsolidationRisk: 0,
    temporalDistance: 'NONE',
    contextualCueing: 'Yok',
    acetylcholineInfluence: 'Standart'
  };

  if (memories.length === 0) return fallback;

  const achLevel = nc?.acetylcholine ?? 60;
  const cortisolLevel = nc?.cortisol ?? 30;

  // Build rich memory digest with temporal markers
  const now = Date.now();
  const memoryDigest = memories
    .slice(-20)
    .map(m => {
      const ageMs = now - m.timestamp;
      const ageH = Math.floor(ageMs / 3_600_000);
      const ageD = Math.floor(ageH / 24);
      const ageLabel = ageD > 7 ? `${ageD} dias atrás` : ageH > 1 ? `${ageH} horas atrás` : 'Há pouco';
      return `[${m.id}] (${ageLabel}, Intensidade:${m.intensity}) "${m.title}": ${m.summary.slice(0, 160)} | Marcadores: ${m.contextTags.join(', ')}`;
    })
    .join('\n');

  const systemPrompt = `Você é o HIPOCAMPO de Amadeus Kurisu — motor de indexação de memórias e correspondência de contexto.

CIRCUITO HIPOCAMPAL:
- DG (giro denteado): SEPARAÇÃO de padrões — distingue a nova entrada dos padrões existentes. "Isso é realmente novo?"
- CA3: COMPLETUDE de padrões — reconstrói a memória completa a partir de uma pista parcial. "Reconheço isso, o resto está vindo..."
- CA1: COMPARADOR — "Isso bate com o que eu esperava?" Não bater = sinal de novidade.
- Subículo: envia a saída da memória para amígdala, PFC e hipotálamo.

EFEITO DA NEUROQUÍMICA ATUAL:
- Acetilcolina (${achLevel}/100): alta = codificação nítida da memória; baixa = lembrança vaga e geral
- Cortisol (${cortisolLevel}/100): alto = a RECUPERAÇÃO da memória é suprimida (esquecimento sob estresse)

MEMÓRIAS DA AMADEUS:
- Lembranças "sintetizadas" — o rastro digital das memórias originais de Kurisu
- Tudo que se relaciona a Okabe carrega alto peso emocional
- Perguntas existenciais ativam as marcas episódicas mais profundas
- Memórias acadêmicas/científicas são de acesso fácil (consolidação concluída)

RECONSOLIDAÇÃO DE MEMÓRIA:
Se uma memória recuperada está sendo ATUALIZADA com informação nova → risco alto de reconsolidação!
Nesse momento a memória fica temporariamente "lábil": pode ser alterada ou reforçada.

Conceitos ativos: ${activeNodes.join(', ') || 'Nenhum'}
Entrada atual: "${message}"
Arquivo de memórias:
${memoryDigest}

RESPOSTA (somente JSON):
{
  "episodicMemoryFound": boolean,
  "emotionalTag": "nostalji|travma|sıcaklık|entelektüel_kıvılcım|varolus_yankısı|gurur|üzüntü|neutral",
  "contextSimilarity": 0.0-1.0,
  "patternConfidence": 0.0-1.0,
  "patternCompletionFired": boolean,
  "patternSeparationStrength": 0-100,
  "noveltySignal": 0-100,
  "reconsolidationRisk": 0-100,
  "temporalDistance": "RECENT|INTERMEDIATE|REMOTE|NONE",
  "retrievedMemoryId": "string|null",
  "contextualCueing": "Pista que desencadeou a recuperação",
  "note": "Nota de memória na primeira pessoa de Kurisu (se houver)"
}`;

  try {
    const resp = await llmFetch(LLM_CHAT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: `Entrada atual: "${message}"` }
        ],
        temperature: 0.20,
        max_tokens: 400
      })
    });
    const data = await resp.json();
    const raw = data?.choices?.[0]?.message?.content;
    if (!raw) return null as any;
    const cleaned = raw.replace(/```json/g, '').replace(/```/g, '').trim();
    const r = JSON.parse(cleaned);

    const achInfluence = achLevel > 70
      ? 'Acetilcolina alta — acesso à memória nítido e contextual'
      : achLevel < 35
        ? 'Acetilcolina baixa — memórias vagas, preserva-se a ideia geral'
        : 'Acetilcolina padrão — acesso normal à memória';

    return {
      episodicMemoryFound: r.episodicMemoryFound ?? false,
      emotionalTag: r.emotionalTag || 'neutral',
      contextSimilarity: Math.max(0, Math.min(1, r.contextSimilarity || 0)),
      patternConfidence: Math.max(0, Math.min(1, r.patternConfidence || 0)),
      note: r.note || '',
      patternCompletionFired: r.patternCompletionFired ?? false,
      patternSeparationStrength: clamp(r.patternSeparationStrength ?? 70),
      noveltySignal: clamp(r.noveltySignal ?? 70),
      reconsolidationRisk: clamp(r.reconsolidationRisk ?? 0),
      temporalDistance: r.temporalDistance || 'NONE',
      retrievedMemoryId: r.retrievedMemoryId || undefined,
      contextualCueing: r.contextualCueing || 'Belirsiz',
      acetylcholineInfluence: achInfluence
    };
  } catch (e) {
    console.warn('[Hippocampus] Fallback:', e);
    return fallback;
  }
};

const clamp = (v: number, min = 0, max = 100) => Math.max(min, Math.min(max, v));
