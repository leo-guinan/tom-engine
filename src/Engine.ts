import {
  Persona,
  Message,
  ContextSignals,
  LevelConfig,
  MatchResult,
  TurnResult,
  RecipientState,
  Outcome,
  EngineConfig,
} from './types';
import { RecipientSim } from './RecipientSim';
import { QualityGate } from './QualityGate';
import { ScoringEngine } from './ScoringEngine';
import { ExplanationGenerator } from './ExplanationGenerator';

/**
 * Main Theory of Mind Game Engine
 * Orchestrates all components to simulate recipient minds and score outreach attempts
 */
export class TOMEngine {
  private config: EngineConfig;
  private recipientSim: RecipientSim;
  private qualityGate: QualityGate;
  private scoringEngine: ScoringEngine;
  private explanationGenerator: ExplanationGenerator;

  constructor(config: EngineConfig) {
    this.config = config;
    this.recipientSim = new RecipientSim(config.persona, config.context);
    this.qualityGate = new QualityGate(config.level);
    this.scoringEngine = new ScoringEngine(config.level);
    this.explanationGenerator = new ExplanationGenerator();
  }

  /**
   * Process a single turn
   */
  processTurn(message: Message, turnNumber: number): TurnResult {
    // Check quality gates first
    const gateResult = this.qualityGate.check(message);

    // Get previous state
    const prevState = this.recipientSim.getState();

    // Process message (even if gate fails, we still simulate to show impact)
    const delta = this.recipientSim.processMessage(message, this.config.level.max_words);

    // Get current state
    const currState = this.recipientSim.getState();

    // Calculate scoring
    const turnReward = this.scoringEngine.calculateTurnReward(prevState, currState, delta);
    const penalties = this.scoringEngine.calculatePenalties(message, gateResult);
    const utility = this.scoringEngine.calculateTurnUtility(turnReward, penalties);

    return {
      turn: turnNumber,
      state: currState,
      delta,
      utility,
      penalties,
      gate_result: gateResult,
    };
  }

  /**
   * Run a complete match (multiple turns)
   */
  runMatch(messages: Message[]): MatchResult {
    // Reset recipient state
    this.recipientSim.reset();

    const turns: TurnResult[] = [];
    let outcome: Outcome | null = null;
    let agreeTurn: number | undefined = undefined;

    // Process each turn
    for (let i = 0; i < messages.length && i < this.config.level.max_turns; i++) {
      const message = messages[i];
      const turnResult = this.processTurn(message, i + 1);
      turns.push(turnResult);

      // Check for early termination conditions
      const currentState = turnResult.state;
      
      // END condition
      if (currentState.irritation >= 0.9 || currentState.trust <= 0.1) {
        outcome = "END";
        break;
      }

      // Check if we can determine outcome
      if (i === messages.length - 1 || i === this.config.level.max_turns - 1) {
        // Last turn, determine final outcome
        outcome = this.recipientSim.determineOutcome(this.config.level.max_turns);
        
        if (outcome === "agree") {
          agreeTurn = i + 1;
        }
      } else {
        // Check for early agreement
        const tempOutcome = this.recipientSim.determineOutcome(this.config.level.max_turns);
        if (tempOutcome === "agree") {
          outcome = "agree";
          agreeTurn = i + 1;
          break;
        }
      }
    }

    // If no outcome determined, check final state
    if (!outcome) {
      outcome = this.recipientSim.determineOutcome(this.config.level.max_turns);
      if (outcome === "agree" && !agreeTurn) {
        agreeTurn = turns.length;
      }
    }

    // Calculate final score
    const turnUtilities = turns.map(t => t.utility);
    const { totalUtility, outcomeReward, speedBonus } = this.scoringEngine.calculateTotalUtility(
      turnUtilities,
      outcome,
      agreeTurn
    );
    const score = this.scoringEngine.calculateMatchScore(totalUtility);

    const finalState = this.recipientSim.getState();

    // Build result
    const result: MatchResult = {
      outcome,
      final_state: finalState,
      turns,
      total_utility: totalUtility,
      score,
      speed_bonus: speedBonus,
      outcome_reward: outcomeReward,
      explanation: {
        timeline: [],
        score_movements: [],
      },
    };

    // Generate explanation
    result.explanation = this.explanationGenerator.generateExplanation(result);

    return result;
  }

  /**
   * Check if a message passes quality gates (before sending)
   */
  checkQualityGates(message: Message) {
    return this.qualityGate.check(message);
  }

  /**
   * Get current recipient state (for inspection)
   */
  getRecipientState(): RecipientState {
    return this.recipientSim.getState();
  }

  /**
   * Reset the engine (new match)
   */
  reset(): void {
    this.recipientSim.reset();
  }

  /**
   * Update configuration
   */
  updateConfig(config: Partial<EngineConfig>): void {
    this.config = { ...this.config, ...config };
    this.recipientSim = new RecipientSim(this.config.persona, this.config.context);
    this.qualityGate = new QualityGate(this.config.level);
    this.scoringEngine = new ScoringEngine(this.config.level);
  }

  /**
   * Get current configuration
   */
  getConfig(): EngineConfig {
    return { ...this.config };
  }
}

