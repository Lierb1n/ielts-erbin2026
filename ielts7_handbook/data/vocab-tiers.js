/**
 * IELTS Vocabulary Dual-Tier Classification
 * - 'reading': 👁️ 仅认读（阅读核心/学术/科普/冷门专业词 — 考「看英写中 + 语境同义替换四选一」，跳过拼写题）
 * - 'active':  ✍️ 产出词（听力高频填空 + 写作/口语高频表达 — 考「看英写中 + 听音看意拼词」）
 *
 * Users can override any word's tier inside trainer.html (synced across 3 devices via Supabase).
 */

export const READING_ONLY_WORDS = new Set([
  // Rare / advanced academic verbs, adjectives & abstract nouns (Reading recognition & paraphrase)
  'linger', 'ubiquitous', 'conviction', 'warrant', 'analogy',
  'consecutive', 'adjacent', 'demolish', 'stagnant', 'dispose of',
  'anticipate', 'prey on', 'succumb to', 'have yet to', 'lucrative',
  'symbiotic', 'mutually', 'recession', 'proponent', 'abundant',
  'fertility', 'displacement', 'vandalism', 'extinct', 'impurities',
  'leukaemia', 'sculpture', 'obese', 'replicate', 'commodity',
  'ambient', 'dysentery', 'extroverted', 'introverted', 'spacious',
  'compact', 'breathtaking', 'stunning', 'fascinating', 'vibrant',
  'integral', 'supersede', 'counterpart', 'disseminate', 'duration',
  'temporal', 'approximate', 'formulate', 'conspicuous', 'successive',
  'advent', 'communal', 'denote', 'navigation', 'calibrate',
  'municipal', 'latitude', 'solar', 'lunar', 'orbit',
  'archaeological', 'nationwide', 'shipment', 'empire', 'beam',
  'basin', 'inscribe', 'cosmic', 'satisfactorily', 'astronomical',
  'all-important', 'razor', 'circulate', 'sharpen', 'chop',
  'prototype', 'prone', 'mechanical', 'fossil', 'synthetic',
  'scrap', 'rig', 'excavation', 'scroll', 'blade',
  'align', 'blizzard', 'pamphlet', 'disperse', 'goodwill',
  'equator', 'subtle', 'rectangular', 'fierce', 'flourish',
  'pulley', 'lime', 'cavity', 'gland', 'mould',
  'succession', 'counsel', 'captivity', 'overlap', 'consolation',
  'blonde', 'virgin', 'spine', 'predecessor', 'censure',
  'diminish', 'aggravate', 'witch', 'hysteria', 'fertile',
  'slate', 'obsess', 'recline', 'destine', 'cookery',
  'invert', 'flora', 'skull', 'prominent', 'interior',
  'manipulate', 'fauna', 'designate', 'sculpt', 'mansion',
  'utopian', 'literal', 'remnant', 'exterior', 'facade',
  'mimic', 'medieval', 'mosaic', 'commission', 'estate',
  'residence', 'texture', 'trivial', 'resemble', 'perceive',
  'comprehend', 'alter', 'rudimentary', 'preliminary',
  'oyster', 'dinghy', 'terminology', 'wetsuit', 'trunks',
  'repertoire', 'raft', 'calibre', 'shellfish', 'inanimate',
  'heal', 'mild', 'fluffy', 'feeble', 'batch',
  'fibre', 'vein', 'disclose', 'lining', 'twist',
  'contrary', 'aspiration', 'cord', 'aroma', 'ape',
  'acoustic', 'analogous', 'artifact', 'degrade',
  'distract', 'domain', 'obscure', 'plausible', 'instinct',
  'correspond', 'substantial', 'adaptation', 'constrain', 'embed',
  'grid', 'metabolic', 'asset', 'conventional', 'incorporate',
  'sophisticated', 'phenomenon', 'premium', 'comic', 'fragment',
  'amplify', 'capsule', 'underneath', 'agile', 'compel',
  'propel', 'swift', 'seal', 'detect', 'appraisal',
  'collate', 'lament', 'cognitive', 'compassion', 'acquisition',
  'venture', 'stake', 'deploy', 'dominate', 'dominant',
  'rigid', 'viable', 'promising', 'uproot', 'trilogy',
  'internal', 'vision', 'initial', 'accessory', 'magma',
  'erupt', 'volcano', 'crust', 'mantle', 'stifle',
  'silk', 'migration', 'biologist', 'vertebrate', 'counter',
  'weapon', 'distort', 'accuse', 'tendency', 'genuine',
  'assumption', 'implication', 'superior', 'inferior', 'fluctuate',
  'perspective', 'layer', 'apparent', 'rehearsal', 'opponent',
  'invalid', 'flare', 'peel', 'ultimately', 'insight',
  'conceal', 'surge', 'urge', 'sensation', 'destructive',
  'manifest', 'curiosity', 'curious', 'chest', 'abuse',
  'pinpoint', 'conscious', 'boundary', 'stimulus', 'clarity',
  'regain', 'reclaim', 'restoration', 'harsh', 'autonomy',
  'headquarters', 'horizon', 'initial appraisal', 'corrupt',
  'imperative', 'advisable', 'as though',
  // 2026-12-23 Listening L3 extension words (recognition only)
  'sunshade', 'overlook', 'all round'
]);

/**
 * Resolve default tier for a vocabulary item.
 * @param {string} word
 * @returns {'reading' | 'active'}
 */
export function getDefaultWordTier(word) {
  const lower = String(word || '').toLowerCase().trim();
  if (!lower) return 'active';
  return READING_ONLY_WORDS.has(lower) ? 'reading' : 'active';
}
