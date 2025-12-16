import {
  RecipientState,
  StateDelta,
  Outcome,
  LevelConfig,
  Message,
  GateResult,
} from './types';

/**
 * Scoring Engine - implements the mathematical scoring system
 */
export class ScoringEngine {
  private config: LevelConfig;

  constructor(config: LevelConfig) {
    this.config = config;
  }

  /**
   * Calculate turn utility (base math)
   * r_t = w_T * ΔT_t + w_I * ΔI_t - w_C * ΔC_t - w_R * ΔR_t
   * b_t = β_T * T_t + β_I * I_t - β_C * C_t - β_R * R_t
   * s_t = r_t + b_t
   */
  calculateTurnReward(
    prevState: RecipientState,
    currState: RecipientState,
    delta: StateDelta
  ): number {
    const { weights, betas } = this.config;

    // Base reward from deltas
    const r = 
      weights.trust * delta.trust +
      weights.interest * delta.interest -
      weights.confusion * delta.confusion -
      weights.irritation * delta.irritation;

    // Good-state bonus
    const b =
      betas.trust * currState.trust +
      betas.interest * currState.interest -
      betas.confusion * currState.confusion -
      betas.irritation * currState.irritation;

    return r + b;
  }

  /**
   * Calculate quality gate penalties
   * P_t = p_len + p_ph + p_ev + p_claim + p_ask
   */
  calculatePenalties(
    message: Message,
    gateResult: GateResult
  ): {
    len: number;
    ph: number;
    ev: number;
    claim: number;
    ask: number;
  } {
    const { penalties, max_words } = this.config;

    // Brevity penalty
    const lenPenalty = penalties.len * Math.max(
      0,
      (message.word_count - max_words) / max_words
    );

    // Placeholder penalty (hard)
    const phPenalty = gateResult.failures.some(f => f.type === "placeholder")
      ? 2.0
      : 0.0;

    // Degenerate evidence penalty
    const evPenalty = gateResult.failures.some(f => f.type === "degenerate_evidence")
      ? penalties.ev
      : 0.0;

    // Claims without proof penalty
    const claimPenalty = gateResult.failures.some(f => f.type === "claims_without_proof")
      ? penalties.claim
      : 0.0;

    // No clear ask penalty
    const askPenalty = gateResult.failures.some(f => f.type === "no_clear_ask")
      ? penalties.ask
      : 0.0;

    return {
      len: lenPenalty,
      ph: phPenalty,
      ev: evPenalty,
      claim: claimPenalty,
      ask: askPenalty,
    };
  }

  /**
   * Calculate turn utility
   * u_t = s_t - P_t
   */
  calculateTurnUtility(
    turnReward: number,
    penalties: ReturnType<typeof this.calculatePenalties>
  ): number {
    const totalPenalty = penalties.len + penalties.ph + penalties.ev + penalties.claim + penalties.ask;
    return turnReward - totalPenalty;
  }

  /**
   * Calculate outcome reward
   */
  getOutcomeReward(outcome: Outcome): number {
    return this.config.outcome_rewards[outcome] || 0;
  }

  /**
   * Calculate speed bonus
   * B_speed = γ * (1 - (t* - 1) / (max_turns - 1))
   */
  calculateSpeedBonus(agreeTurn: number, maxTurns: number): number {
    if (maxTurns <= 1) return 0;
    
    return this.config.gamma * (1 - (agreeTurn - 1) / (maxTurns - 1));
  }

  /**
   * Calculate match score (0-100)
   * Score = 100 * σ(k(U - μ))
   * where σ(x) = 1 / (1 + e^(-x))
   */
  calculateMatchScore(
    totalUtility: number
  ): number {
    const { k, mu } = this.config;
    const sigmoid = (x: number) => 1 / (1 + Math.exp(-x));
    
    return 100 * sigmoid(k * (totalUtility - mu));
  }

  /**
   * Calculate total match utility
   * U = Σ u_t + O(o) + B_speed
   */
  calculateTotalUtility(
    turnUtilities: number[],
    outcome: Outcome,
    agreeTurn?: number
  ): {
    totalUtility: number;
    outcomeReward: number;
    speedBonus: number;
  } {
    const sumTurnUtils = turnUtilities.reduce((sum, u) => sum + u, 0);
    const outcomeReward = this.getOutcomeReward(outcome);
    
    let speedBonus = 0;
    if (outcome === "agree" && agreeTurn !== undefined) {
      speedBonus = this.calculateSpeedBonus(agreeTurn, this.config.max_turns);
    }

    const totalUtility = sumTurnUtils + outcomeReward + speedBonus;

    return {
      totalUtility,
      outcomeReward,
      speedBonus,
    };
  }
}

