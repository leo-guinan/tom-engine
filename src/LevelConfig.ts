import { LevelConfig } from './types';

/**
 * Predefined level configurations
 * 
 * LEVEL STRUCTURE:
 * 🟢 LEVEL 1 — "CLEAR THE GATE" - Easy, friendly, low inbox load
 * 🔵 LEVEL 2 — "MODEL THE ROLE" - Medium, role-specific skepticism
 * 🟣 LEVEL 3 — "WHY NOW?" - Medium-Hard, timing required
 * 🟠 LEVEL 4 — "MINIMAL ASK OPTIMIZATION" - Hard, high inbox load
 * 🔴 LEVEL 5 — "ADVERSARIAL MINDS" - Very Hard, one strike = END
 * ⚫ LEVEL 6 — "THE 10% ROOM" - Elite, can win by SKIP
 */
export class LevelConfigs {
  /**
   * 🟢 LEVEL 1 — "CLEAR THE GATE"
   * Difficulty: Easy
   * Goal: Don't get filtered out.
   * Win: Confusion → 0, Irritation < 0.2, Any non-negative response
   * Teaches: Clear ask, Basic relevance, Length discipline
   */
  static level1(): LevelConfig {
    return {
      level: 1,
      max_turns: 1,
      max_words: 55, // Strict length discipline
      weights: {
        trust: 0.8,
        interest: 0.7,
        confusion: 1.5, // Heavy penalty for confusion
        irritation: 1.4, // Heavy penalty for irritation
      },
      betas: {
        trust: 0.15,
        interest: 0.15,
        confusion: 0.4, // High bonus for low confusion
        irritation: 0.5, // High bonus for low irritation
      },
      penalties: {
        len: 0.9, // Strict length penalty
        ev: 0.5, // Lower evidence requirement
        claim: 0.5,
        ask: 1.0, // Clear ask is critical
      },
      evidence_requirements: {
        distinct_texts_min: 1, // Minimal evidence requirement
        timing_required: false,
      },
      outcome_rewards: {
        agree: 4.0,
        engage: 2.0, // Engagement is good enough
        ignore: -0.5, // Less harsh on ignore
        reject: -1.5,
        max_turns: -1.0,
        END: -6.0,
      },
      gamma: 1.0,
      k: 0.9,
      mu: 0.5,
    };
  }

  /**
   * 🔵 LEVEL 2 — "MODEL THE ROLE"
   * Difficulty: Medium
   * Goal: Match incentives.
   * Win: Trust ≥ 0.5, Interest ≥ 0.4
   * Teaches: CFO ≠ Founder ≠ Engineer, Proof requirements differ, Tone matters
   */
  static level2(): LevelConfig {
    return {
      level: 2,
      max_turns: 2,
      max_words: 70,
      weights: {
        trust: 1.2, // Trust is key
        interest: 1.0, // Interest is important
        confusion: 1.2,
        irritation: 1.3,
      },
      betas: {
        trust: 0.25, // Higher bonus for trust
        interest: 0.25, // Higher bonus for interest
        confusion: 0.3,
        irritation: 0.4,
      },
      penalties: {
        len: 0.8,
        ev: 0.8, // More evidence required
        claim: 0.7, // Claims need proof
        ask: 0.9,
      },
      evidence_requirements: {
        distinct_texts_min: 2, // Need distinct evidence
        timing_required: false,
      },
      outcome_rewards: {
        agree: 4.0,
        engage: 1.5,
        ignore: -1.0,
        reject: -1.8,
        max_turns: -1.2,
        END: -6.0,
      },
      gamma: 1.0,
      k: 0.9,
      mu: 0.5,
    };
  }

  /**
   * 🟣 LEVEL 3 — "WHY NOW?"
   * Difficulty: Medium-Hard
   * Goal: Prove timing.
   * Win: Recipient acknowledges relevance or timing
   * Teaches: Context anchoring, Avoiding fake personalization, Moment selection
   */
  static level3(): LevelConfig {
    return {
      level: 3,
      max_turns: 2,
      max_words: 75,
      weights: {
        trust: 1.0,
        interest: 1.1, // Interest boosted by timing
        confusion: 1.4, // Confusion from generic relevance
        irritation: 1.3,
      },
      betas: {
        trust: 0.2,
        interest: 0.25, // Higher interest bonus
        confusion: 0.35,
        irritation: 0.4,
      },
      penalties: {
        len: 0.8,
        ev: 0.9, // Evidence quality matters
        claim: 0.6,
        ask: 0.9,
      },
      evidence_requirements: {
        distinct_texts_min: 2,
        timing_required: true, // Timing is mandatory
      },
      outcome_rewards: {
        agree: 4.0,
        engage: 1.5,
        ignore: -1.2, // Harsher on ignore (should have timing)
        reject: -1.8,
        max_turns: -1.2,
        END: -6.0,
      },
      gamma: 1.0,
      k: 0.9,
      mu: 0.5,
    };
  }

  /**
   * 🟠 LEVEL 4 — "MINIMAL ASK OPTIMIZATION"
   * Difficulty: Hard
   * Goal: Earn engagement with minimal friction.
   * Win: Engagement with ≤ 5-minute ask, No follow-up required
   * Teaches: Smallest possible ask, Respect signaling, Cognitive load awareness
   */
  static level4(): LevelConfig {
    return {
      level: 4,
      max_turns: 2,
      max_words: 60, // Shorter is better
      weights: {
        trust: 1.1,
        interest: 0.9,
        confusion: 1.3,
        irritation: 1.8, // High inbox load = high irritation penalty
      },
      betas: {
        trust: 0.2,
        interest: 0.2,
        confusion: 0.3,
        irritation: 0.5, // High bonus for low irritation
      },
      penalties: {
        len: 1.0, // Very strict on length
        ev: 0.7,
        claim: 0.6,
        ask: 1.2, // Over-asking kills trust (penalized heavily)
      },
      evidence_requirements: {
        distinct_texts_min: 2,
        timing_required: false,
      },
      outcome_rewards: {
        agree: 4.0,
        engage: 2.5, // Engagement is the win condition
        ignore: -1.5,
        reject: -2.0,
        max_turns: -1.5,
        END: -6.0,
      },
      gamma: 1.0,
      k: 0.9,
      mu: 0.5,
    };
  }

  /**
   * 🔴 LEVEL 5 — "ADVERSARIAL MINDS"
   * Difficulty: Very Hard
   * Goal: Survive hostile filtering.
   * Win: Any voluntary continuation, No END
   * Teaches: Precision, Humility, Not everyone should be contacted
   */
  static level5(): LevelConfig {
    return {
      level: 5,
      max_turns: 2,
      max_words: 65,
      weights: {
        trust: 1.0,
        interest: 0.8,
        confusion: 1.5, // Confusion is dangerous
        irritation: 2.5, // Irritation kills (one strike = END)
      },
      betas: {
        trust: 0.2,
        interest: 0.2,
        confusion: 0.4,
        irritation: 0.6, // Very high bonus for low irritation
      },
      penalties: {
        len: 0.9,
        ev: 1.0, // Evidence must be perfect
        claim: 1.3, // Claims without proof are deadly
        ask: 1.0,
      },
      evidence_requirements: {
        distinct_texts_min: 3, // More evidence required
        timing_required: true,
      },
      outcome_rewards: {
        agree: 4.0,
        engage: 2.0, // Engagement is a win
        ignore: -1.5,
        reject: -2.5,
        max_turns: -2.0,
        END: -8.0, // END is catastrophic
      },
      gamma: 1.0,
      k: 0.9,
      mu: 0.5,
    };
  }

  /**
   * ⚫ LEVEL 6 — "THE 10% ROOM"
   * Difficulty: Elite
   * Goal: Reach someone only you can reach.
   * Win: Engagement without elite intervention, Or justified SKIP with explanation
   * Teaches: Comparative advantage, Self-selection, When not to play
   */
  static level6(): LevelConfig {
    return {
      level: 6,
      max_turns: 2,
      max_words: 70,
      weights: {
        trust: 1.2, // Trust is critical
        interest: 1.0,
        confusion: 1.4,
        irritation: 2.0, // Hard-tail persona
      },
      betas: {
        trust: 0.3, // High trust bonus
        interest: 0.25,
        confusion: 0.4,
        irritation: 0.5,
      },
      penalties: {
        len: 0.9,
        ev: 1.1, // Deep alignment required
        claim: 0.8,
        ask: 1.0,
      },
      evidence_requirements: {
        distinct_texts_min: 3, // Deep evidence required
        timing_required: true,
      },
      outcome_rewards: {
        agree: 5.0, // Higher reward for success
        engage: 2.5,
        ignore: -1.5,
        reject: -2.0,
        max_turns: -1.8,
        END: -7.0,
        good_skip: 2.0, // Good skip is rewarded
        bad_skip: -1.5, // Bad skip is penalized
      },
      gamma: 1.2, // Speed bonus matters more
      k: 0.9,
      mu: 0.5,
    };
  }

  /**
   * Get level config by number
   */
  static get(level: number): LevelConfig {
    switch (level) {
      case 1:
        return this.level1();
      case 2:
        return this.level2();
      case 3:
        return this.level3();
      case 4:
        return this.level4();
      case 5:
        return this.level5();
      case 6:
        return this.level6();
      default:
        // Default to level 1
        return this.level1();
    }
  }

  /**
   * Create custom level config
   */
  static custom(overrides: Partial<LevelConfig>): LevelConfig {
    const base = this.level1();
    return { ...base, ...overrides };
  }
}

