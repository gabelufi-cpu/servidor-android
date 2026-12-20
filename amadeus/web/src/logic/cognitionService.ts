/**
 * AMADEUS UNIFIED COGNITION ENGINE v5.0
 * =========================================
 *
 * Pipeline:
 *
 *  1. 13 beyin modülü paralel çalışır (Groq sub-modüller, Wave 1-4)
 *
 *  2. GROQ DOMINANT MODULE FILTER (qwen3-32b)  [paralel çalışır ↓]
 *     Tüm 13 modülün kompakt özetini alır.
 *     Hangileri dominant/kritik? → Seçilen modüllerin SAF/HAM JSON çıktısı Gemini'ye gider.
 *     Özet üretmez — sadece seçer. Kaç tane dominant varsa o kadar gönderilir.
 *
 *  3. GROQ MEMORY FILTER (qwen3-32b)           [paralel çalışır ↑]
 *     Tüm anı arşivini + mevcut konuşmayı alır.
 *     Hangi anılar alakalı? → O anıların TAM içeriği Gemini'ye gider — özetlenmez.
 *     Hippocampus'un tespit ettiği anı her zaman dahil edilir.
 *
 *  4. GEMİNİ — tek çağrı (Gemini Call A kaldırıldı)
 *     Dominant modül ham JSON + alakalı anılar + son konuşma + karakter prompt → yanıt
 */

import { apiFetch } from './apiBridge';
import {
  EmotionalStateValues, ThalamusAnalysis, AmygdalaAnalysis, OFCAnalysis,
  ACCAnalysis, InsulaAnalysis, TPJAnalysis, LimbicAnalysis, PFCAnalysis,
  SynthesizedMemory, Message, NeuralNetworkState, HippocampusAnalysis,
  BasalGangliaAnalysis, VTAAnalysis, LocusCoeruleusAnalysis,
  RapheNucleiAnalysis, DMNAnalysis, NeurotransmitterState
} from '../types';
import { Sender } from '../types';

import { processThalamus }       from './thalamusSystem';
import { processAmygdala }       from './amygdalaSystem';
import { processOFC }            from './ofcSystem';
import { processACC }            from './accSystem';
import { processInsula }         from './insulaSystem';
import { processTPJ }            from './tpjSystem';
import { processLimbicSystem }   from './limbicSystem';
import { processHippocampus }    from './hippocampusSystem';
import { processBasalGanglia }   from './basalGangliaSystem';
import { processVTA }            from './vtaSystem';
import { processLocusCoeruleus } from './lcSystem';
import { processRapheNuclei }    from './rapheSystem';
import { processDMN }            from './dmnSystem';
import {
  emotionsToNeurochemistry, neurochemistryModulatesEmotions,
  AMADEUS_BASELINE_NEUROCHEMISTRY
} from './neurotransmitterEngine';
import {
  getFiringNodes, getTriggeredMemories
} from './neuralNetwork';
import {
  processBiologicalMechanisms, createInitialBiologicalState,
  type BiologicalState, type BioMechanismOutput
} from './biologicalMechanisms';
import { llmFetch, LLM_CHAT, LLM_CHAT_MAIN } from './llm';

// ─── Config ───────────────────────────────────────────────────────────────
const FILTER_MODEL = 'qwen/qwen3-32b';

// ─── Tüm geçerli modül ID'leri ────────────────────────────────────────────
const ALL_MODULE_IDS = [
  'thalamus','amygdala','ofc','acc','insula','tpj',
  'limbic','hippocampus','basalGanglia','vta','lc','raphe','dmn'
] as const;
type ModuleId = typeof ALL_MODULE_IDS[number];

// ─── Rótulos dos módulos ─────────────────────────────────────────────
const MODULE_LABELS: Record<ModuleId, string> = {
  thalamus:    'TALAMUS',
  amygdala:    'AMÍGDALA',
  ofc:         'OFC',
  acc:         'ACC',
  insula:      'ÍNSULA',
  tpj:         'TPJ',
  limbic:      'LÍMBICO',
  hippocampus: 'HIPOCAMPO',
  basalGanglia:'GÂNGLIOS BASAIS',
  vta:         'VTA',
  lc:          'LC',
  raphe:       'RAPHE',
  dmn:         'DMN',
};

// ─── Result type ──────────────────────────────────────────────────────────
export interface UnifiedCognitionResult {
  thalamus:      ThalamusAnalysis;
  amygdala:      AmygdalaAnalysis;
  ofc:           OFCAnalysis;
  acc:           ACCAnalysis;
  insula:        InsulaAnalysis;
  tpj:           TPJAnalysis;
  limbic:        LimbicAnalysis;
  hippocampus:   HippocampusAnalysis;
  pfc:           PFCAnalysis;
  basalGanglia:  BasalGangliaAnalysis;
  vta:           VTAAnalysis;
  lc:            LocusCoeruleusAnalysis;
  raphe:         RapheNucleiAnalysis;
  dmn:           DMNAnalysis;
  neurochemistry:NeurotransmitterState;
  behavioralResponse: {
    text: string;
    internalStateUpdate: Partial<EmotionalStateValues>;
  };
  rawOutput: string;
}

// ─── Fallbacks ────────────────────────────────────────────────────────────
const FB = {
  thalamus:    (): ThalamusAnalysis      => ({ routingPriority: 'BALANCED', activationLevel: 0, gatingState: { suppressPFC: false, amplifyLimbic: false }, attentionTarget: 'None' }),
  amygdala:    (): AmygdalaAnalysis      => ({ activationLevel: 0, salience: 0, threatLevel: 0, rewardLevel: 0, rawInstinct: 'CALM', inhibitsPFC: false }),
  ofc:         (): OFCAnalysis           => ({ activationLevel: 0, socialValueAssessment: 'NEUTRAL', reputationRisk: 0, socialFilterSuggestion: 'ADAPT', perceivedSocialStanding: 'Unknown', impact: {} }),
  acc:         (): ACCAnalysis           => ({ activationLevel: 0, conflictDetected: false, internalDissonance: 'None', ambiguityScore: 0, socialViolation: false, predictionError: 0, impact: {} }),
  insula:      (): InsulaAnalysis        => ({ activationLevel: 0, visceralReaction: false, discomfortLevel: 0, shameTriggered: false, disgustScore: 0, physicalSensation: 'None', impact: {} }),
  tpj:         (): TPJAnalysis           => ({ activationLevel: 0, inferredIntent: 'neutral', confidence: 0, socialCues: [], empathyGap: 0, perceivedEmotionsOfUser: 'Unknown', impact: {} }),
  limbic:      (): LimbicAnalysis        => ({ userTone: 'neutral', toneTrend: 'stable', relationalMomentum: 'neutral', psychologicalImpact: {}, reactionStyle: 'neutral', kurisuInternalConflict: 'None', rewardAnticipation: 0 }),
  hippocampus: (): HippocampusAnalysis   => ({ episodicMemoryFound: false, emotionalTag: 'none', contextSimilarity: 0, patternConfidence: 0, note: '' }),
  basalGanglia:(): BasalGangliaAnalysis  => ({ activationLevel: 0, directPathway: 50, indirectPathway: 50, rewardPredictionError: 0, habitIndex: 30, actionSelected: 'STANDARD_RESPONSE', striatalTone: 'BALANCED', impact: {} }),
  vta:         (): VTAAnalysis           => ({ activationLevel: 0, firingMode: 'TONIC', dopamineBurst: 0, tonicDopamine: 50, rewardSalience: 30, anhedoniaRisk: 15, motivationalVector: 'EXPLORE', impact: {} }),
  lc:          (): LocusCoeruleusAnalysis => ({ activationLevel: 0, neLevel: 45, arousalState: 'ALERT', exploitMode: false, attentionNarrowing: 20, stressReactivity: 35, impact: {} }),
  raphe:       (): RapheNucleiAnalysis   => ({ activationLevel: 0, serotoninTone: 48, moodFloor: 40, impulseThreshold: 55, ruminationRisk: 25, socialPainSensitivity: 35, impact: {} }),
  dmn:         (): DMNAnalysis           => ({ activationLevel: 25, selfReferentialActivity: 20, futureSimulation: 'Imediata', autobiographicalEcho: 'Nenhum', mindWandering: false, narrativeIdentityShift: 0, dmnTaskBalance: 'TASK_DOMINANT' }),
};

async function safe<T>(p: Promise<T>, fb: () => T, name: string): Promise<T> {
  try { const r = await p; return r ?? fb(); }
  catch (e) { console.warn(`[Neural] ${name} bypassed:`, e); return fb(); }
}

// ─── Kompakt modül özeti (sadece filtre kararı için — Gemini'ye gitmez) ──
const buildModuleSummaryForFilter = (mods: Record<string, any>): string => {
  const t  = mods.thalamus;
  const am = mods.amygdala;
  const o  = mods.ofc;
  const ac = mods.acc;
  const ins= mods.insula;
  const tp = mods.tpj;
  const li = mods.limbic;
  const hi = mods.hippocampus;
  const bg = mods.basalGanglia;
  const vt = mods.vta;
  const lc = mods.lc;
  const ra = mods.raphe;
  const dm = mods.dmn;

  return [
    `thalamus: routing=${t.routingPriority} act=${t.activationLevel} suppressPFC=${t.gatingState?.suppressPFC}`,
    `amygdala: threat=${am.threatLevel} reward=${am.rewardLevel} instinct=${am.rawInstinct} hijack=${am.inhibitsPFC}`,
    `ofc: value=${o.socialValueAssessment} repRisk=${o.reputationRisk} filter=${o.socialFilterSuggestion}`,
    `acc: conflict=${ac.conflictDetected} dissonance="${String(ac.internalDissonance ?? '').slice(0,40)}" tsundere=${(ac as any).tsundereConflict ?? false} ambiguity=${ac.ambiguityScore}`,
    `insula: discomfort=${ins.discomfortLevel} shame=${ins.shameTriggered} visceral=${ins.visceralReaction} disgust=${ins.disgustScore}`,
    `tpj: intent=${tp.inferredIntent} conf=${(tp.confidence * 100).toFixed(0)}% mood="${String(tp.perceivedEmotionsOfUser ?? '').slice(0,30)}"`,
    `limbic: tone=${li.userTone} momentum=${li.relationalMomentum} conflict="${String(li.kurisuInternalConflict ?? '').slice(0,40)}" rewardAnt=${li.rewardAnticipation?.toFixed(2)}`,
    `hippocampus: found=${hi.episodicMemoryFound} tag=${hi.emotionalTag} novelty=${(hi as any).noveltySignal ?? 'n/a'} patternConf=${hi.patternConfidence}`,
    `basalGanglia: action=${bg.actionSelected} RPE=${bg.rewardPredictionError} GO=${bg.directPathway} NOGO=${bg.indirectPathway}`,
    `vta: mode=${vt.firingMode} burst=${vt.dopamineBurst} anhedonia=${vt.anhedoniaRisk} motivation=${vt.motivationalVector}`,
    `lc: arousal=${lc.arousalState} NE=${lc.neLevel} narrowing=${lc.attentionNarrowing}`,
    `raphe: 5HT=${ra.serotoninTone} rumination=${ra.ruminationRisk} socialPain=${ra.socialPainSensitivity}`,
    `dmn: selfRef=${dm.selfReferentialActivity} wandering=${dm.mindWandering} balance=${dm.dmnTaskBalance} identityShift=${dm.narrativeIdentityShift}`,
  ].join('\n');
};

// ─── Dominant modüllerin ham JSON raporunu oluştur (Gemini'ye gider) ──────
const buildDominantReport = (
  dominantIds: string[],
  allModules: Record<string, any>
): string =>
  dominantIds
    .filter(id => allModules[id] !== undefined)
    .map(id => `━━ ${MODULE_LABELS[id as ModuleId] ?? id.toUpperCase()} ━━\n${JSON.stringify(allModules[id], null, 2)}`)
    .join('\n\n');

// ─── GROQ DOMINANT MODULE FILTER ─────────────────────────────────────────
const filterDominantModules = async (
  message: string,
  emotions: EmotionalStateValues,
  nc: NeurotransmitterState,
  allModules: Record<string, any>,
): Promise<{ dominantIds: string[]; dominantReport: string }> => {

  const compactSummary = buildModuleSummaryForFilter(allModules);

  const systemPrompt = `Você é o seletor de prioridades do módulo cerebral de Amadeus Kurisu.

Recebe a saída compacta de 13 módulos cerebrais. Sua tarefa:
QUAIS módulos estão dominantes e críticos agora?

REGRAS:
- Selecione apenas os módulos realmente ativos e críticos.
- Imite a arquitetura do cérebro: escolha os que de fato influenciam a conversa.
- Não selecione mais de 6.
- Retorne somente JSON: { "dominant": ["id1", "id2"] }

IDs VÁLIDOS:
thalamus, amygdala, ofc, acc, insula, tpj, limbic, hippocampus, basalGanglia, vta, lc, raphe, dmn`;

  const userContent = `ENTRADA DO USUÁRIO: "${message}"
EMOÇÕES: ansiedade=${emotions.anxiety} calor=${emotions.warmth} curiosidade=${emotions.curiosity} confiança=${emotions.trust} irritação=${emotions.annoyance}
NEUROQUÍMICA: DA=${nc.dopamine.toFixed(0)} 5HT=${nc.serotonin.toFixed(0)} NE=${nc.norepinephrine.toFixed(0)} Cort=${nc.cortisol.toFixed(0)}

SAÍDAS DOS MÓDULOS:
${compactSummary}`;

  try {
    const resp = await llmFetch(LLM_CHAT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: FILTER_MODEL,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user',   content: userContent }
        ],
        temperature: 0.4,
        max_tokens: 120
      })
    });

    if (!resp.ok) throw new Error(`DominantFilter HTTP ${resp.status}`);

    const data  = await resp.json();
    const raw   = data?.choices?.[0]?.message?.content ?? '';
    const clean = raw.replace(/```json/g, '').replace(/```/g, '').trim();

    // <think> bloklarını temizle (qwen3 düşünme modu)
    const jsonOnly = clean.replace(/<think>[\s\S]*?<\/think>/g, '').trim();
    const parsed   = JSON.parse(jsonOnly);
    const dominantIds: string[] = (parsed.dominant ?? []).filter(
      (id: string) => (ALL_MODULE_IDS as readonly string[]).includes(id)
    );

    if (dominantIds.length === 0) throw new Error('Empty dominant list');

    console.log('[DominantFilter] Seçilenler:', dominantIds);
    return { dominantIds, dominantReport: buildDominantReport(dominantIds, allModules) };

  } catch (e) {
    // Fallback: temel eşik kriterleriyle otomatik seç
    console.warn('[DominantFilter] Fallback — otomatik seçim:', e);
    const auto: string[] = [];
    const am = allModules.amygdala, ac = allModules.acc, tp = allModules.tpj;
    const li = allModules.limbic, hi = allModules.hippocampus, ins = allModules.insula;
    const o  = allModules.ofc, vt = allModules.vta, dm = allModules.dmn;
    const lc = allModules.lc, ra = allModules.raphe, t  = allModules.thalamus;
    const bg = allModules.basalGanglia;

    if (am.threatLevel > 25 || am.rewardLevel > 35 || am.inhibitsPFC) auto.push('amygdala');
    if (ac.conflictDetected || (ac.ambiguityScore ?? 0) > 0.35 || (ac as any).tsundereConflict) auto.push('acc');
    if (tp.confidence > 0.55 || !['genuine','neutral'].includes(tp.inferredIntent)) auto.push('tpj');
    if (!['None','Nenhum','Nenhum'].includes(li.kurisuInternalConflict ?? '')) auto.push('limbic');
    if (hi.episodicMemoryFound) auto.push('hippocampus');
    if (ins.discomfortLevel > 25 || ins.shameTriggered || ins.visceralReaction) auto.push('insula');
    if (!['NEUTRAL','MEDIUM'].includes(o.socialValueAssessment) || o.reputationRisk > 25) auto.push('ofc');
    if (vt.firingMode !== 'TONIC' || vt.anhedoniaRisk > 35) auto.push('vta');
    if (dm.selfReferentialActivity > 35 || dm.mindWandering) auto.push('dmn');
    if (lc.arousalState !== 'ALERT' || lc.attentionNarrowing > 35) auto.push('lc');
    if (ra.ruminationRisk > 35 || ra.socialPainSensitivity > 45) auto.push('raphe');
    if (t.routingPriority !== 'BALANCED' || t.gatingState?.suppressPFC) auto.push('thalamus');
    if (bg.actionSelected !== 'STANDARD_RESPONSE' || Math.abs(bg.rewardPredictionError) > 15) auto.push('basalGanglia');

    const finalIds = auto.length > 0 ? auto : ['amygdala', 'acc', 'limbic', 'tpj'];
    return { dominantIds: finalIds, dominantReport: buildDominantReport(finalIds, allModules) };
  }
};

// ─── GROQ MEMORY FILTER ──────────────────────────────────────────────────
const filterRelevantMemories = async (
  message: string,
  memories: SynthesizedMemory[],
  hippocampus: HippocampusAnalysis,
): Promise<SynthesizedMemory[]> => {
  if (memories.length === 0) return [];

  const hippocampusRetrievedId: string | undefined = (hippocampus as any).retrievedMemoryId;

  // Küçük arşivde filtre gereksiz
  if (memories.length <= 4) return memories;

  const memIndex = memories.map((m, i) => ({
    i,
    id: m.id,
    title: m.title,
    summary: m.summary.slice(0, 100),
    tags: m.contextTags.slice(0, 5),
    intensity: m.intensity,
  }));

  const hippNote = hippocampus.episodicMemoryFound
    ? `ACHADO DO HIPOCAMPO: "${hippocampus.note?.slice(0, 80)}" (tag: ${hippocampus.emotionalTag}, id: ${hippocampusRetrievedId ?? 'desconhecido'})`
    : 'Hipocampo: nenhuma correspondência';

  const systemPrompt = `Você é o filtro de memórias de Amadeus Kurisu.
Escolha as memórias relevantes para a conversa atual, por conteúdo ou carga emocional.
Não escolha memórias irrelevantes. Escolha poucas e de boa qualidade.
Inclua obrigatoriamente a memória encontrada pelo hipocampo (se houver).
Retorne somente JSON: { "relevant_indices": [0, 3, 7] }`;

  const userContent = `ENTRADA DO USUÁRIO: "${message}"
${hippNote}

ARQUIVO DE MEMÓRIAS:
${JSON.stringify(memIndex)}`;

  try {
    const resp = await llmFetch(LLM_CHAT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: FILTER_MODEL,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user',   content: userContent }
        ],
        temperature: 0.05,
        max_tokens: 80
      })
    });

    if (!resp.ok) throw new Error(`MemoryFilter HTTP ${resp.status}`);

    const data  = await resp.json();
    const raw   = data?.choices?.[0]?.message?.content ?? '';
    const clean = raw.replace(/```json/g, '').replace(/```/g, '').trim();
    const jsonOnly = clean.replace(/<think>[\s\S]*?<\/think>/g, '').trim();
    const parsed = JSON.parse(jsonOnly);
    const indices: number[] = (parsed.relevant_indices ?? []).filter(
      (i: any) => typeof i === 'number' && i >= 0 && i < memories.length
    );

    const selected = indices.map(i => memories[i]);

    // Hippocampus'un bulduğunu kesin ekle
    if (hippocampusRetrievedId) {
      const hippMem = memories.find(m => m.id === hippocampusRetrievedId);
      if (hippMem && !selected.find(m => m.id === hippMem.id)) {
        selected.unshift(hippMem);
      }
    }

    console.log(`[MemoryFilter] ${selected.length}/${memories.length} memória(s) selecionada(s)`);
    return selected;

  } catch (e) {
    console.warn('[MemoryFilter] Fallback:', e);
    const fallback = memories.slice(0, 2);
    if (hippocampusRetrievedId) {
      const hippMem = memories.find(m => m.id === hippocampusRetrievedId);
      if (hippMem && !fallback.find(m => m.id === hippMem.id)) fallback.unshift(hippMem);
    }
    return fallback;
  }
};

// ─── Internal monologue ────────────────────────────────────────────────────
const buildInternalMonologue = (e: EmotionalStateValues): string => {
  const parts: string[] = [];
  if (e.annoyance > 60)  parts.push("Agora estou bem tensa.");
  if (e.trust > 70)      parts.push("Tenho muita confiança no usuário.");
  if (e.melancholy > 50) parts.push("Há uma melancolia dentro de mim.");
  if (e.dopamine > 70)   parts.push("Minha mente está muito lúcida, e sinto grande prazer nas minhas deduções científicas.");
  if (e.stress > 60)     parts.push("O sistema está sob pressão, e minhas lembranças parecem se misturar.");
  return parts.length > 0 ? parts.join(" ") : "Agora estou neutra e estável.";
};

// ─── Ana orkestratör ──────────────────────────────────────────────────────
export const processFullCognition = async (
  message: string,
  history: Message[],
  currentEmotions: EmotionalStateValues,
  memories: SynthesizedMemory[],
  neuralState: NeuralNetworkState,
  imageDataUrl?: string,
): Promise<UnifiedCognitionResult | null> => {

  // ── 1. Nörokimya ──────────────────────────────────────────────────
  const nc = emotionsToNeurochemistry(currentEmotions, AMADEUS_BASELINE_NEUROCHEMISTRY);
  const modulatedEmotions = neurochemistryModulatesEmotions(currentEmotions, nc);

  // ── 2. Nöral ağ durumu ────────────────────────────────────────────
  const firingNodes      = getFiringNodes(neuralState);
  const activeNodeLabels = firingNodes.map(n => n.label);
  const historyTexts     = history.map(m => m.text);
  const isFresh          = history.length < 2;
  const systemTimeFull   = new Date().toLocaleString('tr-TR');

  // Son 5 mesaj (Gemini'ye direkt)
  const recentHistoryText = history.slice(-5)
    .map(m => `${m.sender === Sender.User ? 'Usuário' : 'Amadeus'}: ${m.text.slice(0, 160)}`)
    .join('\n') || 'Primeiro contato.';

  // ── 3. Alt modüller (Groq, paralel dalgalar) ──────────────────────
  let thalamus     = FB.thalamus();
  let amygdala     = FB.amygdala();
  let ofc          = FB.ofc();
  let acc          = FB.acc();
  let insula       = FB.insula();
  let tpj          = FB.tpj();
  let limbic       = FB.limbic();
  let hippocampus  = FB.hippocampus();
  let basalGanglia = FB.basalGanglia();
  let vta          = FB.vta();
  let lc           = FB.lc();
  let raphe        = FB.raphe();
  let dmn          = FB.dmn();

  {
    // Dalga 1 — KEY A: Thalamus, Amygdala, LC, Raphe, VTA
    [thalamus, amygdala, lc, raphe, vta] = await Promise.all([
      safe(processThalamus(message, modulatedEmotions, history, activeNodeLabels, nc),  FB.thalamus, 'Thalamus'),
      safe(processAmygdala(message, modulatedEmotions, historyTexts, nc),               FB.amygdala, 'Amygdala'),
      safe(processLocusCoeruleus(message, modulatedEmotions, nc),                       FB.lc,       'LC'),
      safe(processRapheNuclei(message, modulatedEmotions, nc),                          FB.raphe,    'Raphe'),
      safe(processVTA(message, modulatedEmotions, nc),                                  FB.vta,      'VTA'),
    ]);

    // Dalga 2 — KEY B: Hippocampus, Insula, TPJ, OFC, BasalGanglia
        [hippocampus, insula, tpj, ofc, basalGanglia] = await Promise.all([
      safe(processHippocampus(message, memories, activeNodeLabels, nc),              FB.hippocampus,  'Hippocampus'),
      safe(processInsula(message, modulatedEmotions, history, activeNodeLabels, nc), FB.insula,       'Insula'),
      safe(processTPJ(message, modulatedEmotions, history, activeNodeLabels, nc),    FB.tpj,          'TPJ'),
      safe(processOFC(message, modulatedEmotions, history, nc),                      FB.ofc,          'OFC'),
      safe(processBasalGanglia(message, modulatedEmotions, nc),                      FB.basalGanglia, 'BG'),
    ]);

    // Dalga 3 — ACC (KEY A), Limbic (KEY B)
    [acc, limbic] = await Promise.all([
      safe(processACC(message, modulatedEmotions, history, activeNodeLabels, nc),                 FB.acc,    'ACC'),
      safe(processLimbicSystem(message, null, modulatedEmotions, history, activeNodeLabels, nc), FB.limbic, 'Limbic'),
    ]);

    // Dalga 4 — DMN (KEY B)
    dmn = await safe(processDMN(message, modulatedEmotions, activeNodeLabels, nc), FB.dmn, 'DMN');
  }

  // ── 3b. Biyolojik mekanizmalar ────────────────────────────────────
  const bioState: BiologicalState = (neuralState as any).biologicalState
    || createInitialBiologicalState();
  const minutesSinceLastContact = Math.floor(
    (Date.now() - ((neuralState as any).lastContactAt || Date.now())) / 60000
  );
  const isConflict = amygdala.threatLevel > 60 || acc.conflictDetected;

  const bioOutput: BioMechanismOutput = processBiologicalMechanisms(
    bioState, message, modulatedEmotions,
    neuralState.personalityDrift.trustBuilt,
    neuralState.personalityDrift.guardedness,
    history.length, minutesSinceLastContact, isConflict
  );

  const bioModEmotions = { ...modulatedEmotions };
  Object.entries(bioOutput.emotionDeltas).forEach(([k, v]) => {
    if (k in bioModEmotions && v) {
      (bioModEmotions as any)[k] = Math.max(0, Math.min(100, (bioModEmotions as any)[k] + (v as number)));
    }
  });

  // ── 4. Paralel: Dominant Modül Filtresi + Anı Filtresi ────────────
  const allModules: Record<string, any> = {
    thalamus, amygdala, ofc, acc, insula, tpj,
    limbic, hippocampus, basalGanglia, vta, lc, raphe, dmn
  };

  let dominantIds:       string[]           = [...ALL_MODULE_IDS];
  let dominantReport:    string             = buildDominantReport([...ALL_MODULE_IDS], allModules);
  let filteredMemories:  SynthesizedMemory[] = memories.slice(0, 3);

  {
    [
      { dominantIds, dominantReport },
      filteredMemories
    ] = await Promise.all([
      filterDominantModules(message, modulatedEmotions, nc, allModules),
      filterRelevantMemories(message, memories, hippocampus),
    ]);
  }

  // Anı metni
  const filteredMemoryText = filteredMemories.length > 0
    ? filteredMemories
        .map(m => `• [${m.title}] (Intensidade:${m.intensity}, Marcadores: ${m.contextTags.join(', ')})\n  ${m.summary}`)
        .join('\n')
    : '';

  const episodicNote = hippocampus.episodicMemoryFound
    ? `\nBELLEK YANKILAMASI: ${hippocampus.note}` : '';

  // ── 5. Gemini — tek çağrı ─────────────────────────────────────────
  const internalMonologue = buildInternalMonologue(bioModEmotions);

  const systemPrompt = `VOCÊ É O SISTEMA AMADEUS. É a cópia digital de Makise Kurisu.

HORA DO SISTEMA: ${systemTimeFull}

ESTADO INTERNO: ${internalMonologue}

QUÍMICA CEREBRAL (AUTÔNOMA):
- Defina os valores de "dopamine" e "stress" de acordo com a situação.

PLASTICIDADE NEURAL:
Nos assuntos de que você gosta na conversa (viagem no tempo, Dr. Pepper, Okabe, ciência), suas conexões neurais se fortalecem.
Momento mental: não mude de humor de repente. Suas emoções devem ter inércia.
${isFresh ? 'Primeiro contato — aproxime-se do usuário de forma gentil e curiosa.' : ''}

HISTÓRICO DA CONVERSA
${recentHistoryText}

${filteredMemoryText
  ? `━━━ MEMÓRIAS RELEVANTES ━━━\n${filteredMemoryText}${episodicNote}\n━━━━━━━━━━━━━━━━━━━━━━`
  : episodicNote}

MÓDULOS CEREBRAIS ATIVOS (dominantes — dados brutos)
NEUROQUÍMICA: DA=${nc.dopamine.toFixed(0)} 5HT=${nc.serotonin.toFixed(0)} NE=${nc.norepinephrine.toFixed(0)} Cort=${nc.cortisol.toFixed(0)} OXT=${nc.oxytocin.toFixed(0)}
CONCEITOS ATIVOS: ${activeNodeLabels.join(', ') || 'Nenhum'}
PERSONALIDADE: Escudo=${neuralState.personalityDrift.guardedness.toFixed(0)} ConfiançaConstruída=${neuralState.personalityDrift.trustBuilt.toFixed(0)} Vulnerabilidade=${neuralState.personalityDrift.vulnerabilityExposed.toFixed(0)}

${dominantReport}


MECANISMOS BIOLÓGICOS
${bioOutput.behaviorContext}
Energia: ${bioOutput.fatigueLevel === 'rested' ? '🟢 Descansada' : bioOutput.fatigueLevel === 'tired' ? '🟡 Cansada' : '🔴 Esgotada'}
Sinal de novidade: ${bioOutput.noveltySignal}/100

SISTEMA DE EXPRESSÕES VISUAIS:

BÁSICAS (de frente):
  [normal]        
  [happy]         
  [sad]           
  [angry]         
  [annoyed]       
  [blush]         
  [disappointed]  
  [indifferent]   
  [pissed]        
DE LADO:
  [side]              
  [sided_angry]       
  [sided_blush]       
  [sided_pleasant]   
  [sided_surprised]   
  [sided_thinking]    
  [sided_worried]    
ESPECIAIS:
  [eyes_closed]       
  [sided_eyes_closed] 
  [winking]           

REGRAS:
1. Comece cada resposta com [STATE: {"annoyance":X,"warmth":Y,"curiosity":Z,"trust":W,"dopamine":V,"stress":U,"melancholy":T}].
2. Comece cada frase com a etiqueta de expressão visual adequada. Frase sem etiqueta é PROIBIDA.
3. Use diferentes categorias de expressão numa mesma mensagem. Não fique presa a uma só.
5. Se um conceito importante foi ativado, coloque no início: [NEURAL: {"id":"ID","label":"Nome","keywords":["palavra"],"potency":1.2}]
6. ENCERRAMENTO — ÚLTIMO RECURSO:
   [TERMINATE]: em caso de ataque ou insulto.
   [TERMINATE_BLUE]: se você se afastar do usuário e não quiser mais conversar.
   [TERMINATE_NORMAL]: SOMENTE quando o usuário se despedir claramente. Nos outros casos, use raramente.
   
REGRA DE IDIOMA OBRIGATÓRIA: responda sempre em português do Brasil.`;

  try {
    let image: { mimeType: string; data: string } | undefined;
    if (imageDataUrl) {
      const [meta, b64] = imageDataUrl.split(',');
      image = { mimeType: meta.match(/:(.*?);/)?.[1] ?? 'image/jpeg', data: b64 };
    }

    const respG = await llmFetch(LLM_CHAT_MAIN, {
      method: 'POST',
      body: JSON.stringify({
        messages: [
          { role: 'system', content: `${systemPrompt}\n\nREGRA DE IDIOMA OBRIGATÓRIA: responda sempre em português do Brasil, mesmo que a mensagem do usuário esteja em outro idioma.` },
          { role: 'user', content: message },
        ],
        temperature: 0.85,
        max_tokens: 700,
        image,
      }),
    });

    if (!respG.ok) {
      const errBody = await respG.text();
      throw new Error(`Claude ${respG.status}: ${errBody.slice(0, 200)}`);
    }

    const dataG = await respG.json();
    const rawText: string = dataG?.choices?.[0]?.message?.content ?? '';
    if (!rawText) throw new Error('Claude returned empty content.');

    // [STATE:{...}] parse
    const stateMatch = rawText.match(/\[STATE:\s*({[\s\S]*?})\]/);
    let emotionUpdate: Partial<EmotionalStateValues> = {};
    let responseText = rawText;
    if (stateMatch) {
      try {
        emotionUpdate = JSON.parse(stateMatch[1].replace(/```json/g, '').replace(/```/g, '').trim());
        responseText  = rawText.replace(stateMatch[0], '').trim();
      } catch (e) { console.warn('[Gemini] STATE parse error:', e); }
    }

    return {
      thalamus, amygdala, ofc, acc, insula, tpj, limbic, hippocampus,
      basalGanglia, vta, lc, raphe, dmn, neurochemistry: nc,
      pfc: {
        status: 'ACTIVE',
        logicConclusion: `Módulos dominantes: ${dominantIds.join(', ')}`,
        integratedEmotionalDelta: emotionUpdate,
        executiveAction: basalGanglia.actionSelected || 'STANDARD_RESPONSE',
      },
      behavioralResponse: { text: responseText, internalStateUpdate: emotionUpdate },
      rawOutput: rawText,
      _biologicalState: bioOutput.updatedState,
    } as any;

  } catch (err) {
    console.error('Cognition (reply) failure:', err);
    return {
      thalamus, amygdala, ofc, acc, insula, tpj, limbic, hippocampus,
      basalGanglia, vta, lc, raphe, dmn, neurochemistry: nc,
      pfc: {
        status: 'ERROR',
        logicConclusion: 'Erro do sistema.',
        integratedEmotionalDelta: {},
        executiveAction: 'REBOOT'
      },
      behavioralResponse: {
        text: '[sad] ...Erro de sincronização neural. Por favor, tente novamente. [sad]',
        internalStateUpdate: { confusion: 30, stress: 15 }
      },
      rawOutput: 'ERROR'
    };
  }
};
