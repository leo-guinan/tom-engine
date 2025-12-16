/**
 * Core types for the Theory of Mind game engine
 */

export type Role = "CFO" | "Founder" | "CTO" | "VP Engineering" | "CEO" | string;
export type Style = "short" | "formal" | "casual" | "technical" | string;
export type Outcome = "agree" | "engage" | "ignore" | "reject" | "max_turns" | "END" | "good_skip" | "bad_skip";
export type AskType = "call" | "meeting" | "demo" | "trial" | "read" | string;

/**
 * Persona configuration
 */
export interface Persona {
  role: Role;
  values: string[];
  skepticism: number; // 0-1
  conscientiousness: number; // 0-1
  inbox_load: number; // 0-1
  style: Style;
  taboo: string[];
}

/**
 * Recipient state (trust, interest, confusion, irritation)
 */
export interface RecipientState {
  trust: number; // 0-1
  interest: number; // 0-1
  confusion: number; // 0-1
  irritation: number; // 0-1
}

/**
 * State delta (change from previous turn)
 */
export interface StateDelta {
  trust: number;
  interest: number;
  confusion: number;
  irritation: number;
}

/**
 * Context signals for the recipient
 */
export interface ContextSignals {
  timing?: {
    event?: string;
    relevance?: number; // 0-1
  };
  role_pain?: {
    pain_point?: string;
    severity?: number; // 0-1
  };
  public_events?: string[];
}

/**
 * Evidence token
 */
export interface EvidenceToken {
  text: string;
  source?: string;
  type: "role_pain" | "timing" | "public_event" | "other";
}

/**
 * Message input
 */
export interface Message {
  content: string;
  evidence: EvidenceToken[];
  ask_type: AskType;
  ask_clear: boolean;
  word_count: number;
}

/**
 * Quality gate failure
 */
export interface GateFailure {
  type: "brevity" | "placeholder" | "degenerate_evidence" | "claims_without_proof" | "no_clear_ask" | "evidence_requirement";
  message: string;
  severity: number;
}

/**
 * Quality gate result
 */
export interface GateResult {
  pass: boolean;
  failures: GateFailure[];
  suggested_fixes: string[];
}

/**
 * Scoring weights
 */
export interface ScoringWeights {
  trust: number;
  interest: number;
  confusion: number;
  irritation: number;
}

/**
 * Scoring betas (good-state bonuses)
 */
export interface ScoringBetas {
  trust: number;
  interest: number;
  confusion: number;
  irritation: number;
}

/**
 * Penalty lambdas
 */
export interface PenaltyLambdas {
  len: number; // brevity
  ev: number; // degenerate evidence
  claim: number; // claims without proof
  ask: number; // no clear ask
}

/**
 * Outcome rewards
 */
export interface OutcomeRewards {
  agree: number;
  engage: number;
  ignore: number;
  reject: number;
  max_turns: number;
  END: number;
  good_skip?: number;
  bad_skip?: number;
}

/**
 * Level configuration
 */
export interface LevelConfig {
  level: number;
  max_turns: number;
  max_words: number;
  weights: ScoringWeights;
  betas: ScoringBetas;
  penalties: PenaltyLambdas;
  evidence_requirements: {
    distinct_texts_min: number;
    timing_required: boolean;
  };
  outcome_rewards: OutcomeRewards;
  gamma: number; // speed bonus coefficient
  k: number; // logistic scaling
  mu: number; // logistic centering
}

/**
 * Turn result
 */
export interface TurnResult {
  turn: number;
  state: RecipientState;
  delta: StateDelta;
  utility: number;
  penalties: {
    len: number;
    ph: number;
    ev: number;
    claim: number;
    ask: number;
  };
  gate_result: GateResult;
}

/**
 * Match result
 */
export interface MatchResult {
  outcome: Outcome;
  final_state: RecipientState;
  turns: TurnResult[];
  total_utility: number;
  score: number; // 0-100
  speed_bonus: number;
  outcome_reward: number;
  explanation: {
    timeline: string[];
    score_movements: string[];
    failure_reasons?: string[];
    success_factors?: string[];
  };
}

/**
 * Engine configuration
 */
export interface EngineConfig {
  level: LevelConfig;
  persona: Persona;
  context?: ContextSignals;
}

