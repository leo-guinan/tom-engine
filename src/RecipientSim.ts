import { RecipientState, StateDelta, Persona, Message, ContextSignals, Outcome } from './types';
import { PersonaModel } from './PersonaModel';

/**
 * RecipientSim - deterministic recipient state simulation
 * This is the heart of the engine
 */
export class RecipientSim {
  private state: RecipientState;
  private personaModel: PersonaModel;
  private context?: ContextSignals;
  private turnCount: number = 0;

  constructor(persona: Persona, context?: ContextSignals, initialState?: RecipientState) {
    this.personaModel = new PersonaModel(persona);
    this.context = context;
    this.state = initialState || {
      trust: 0.3,
      interest: 0.2,
      confusion: 0.1,
      irritation: 0.1,
    };
  }

  /**
   * Process a message and update state deterministically
   */
  processMessage(message: Message, maxWords: number): StateDelta {
    const prevState = { ...this.state };
    this.turnCount++;

    // Calculate deltas based on message quality and persona
    const delta = this.calculateDeltas(message, maxWords);
    
    // Apply deltas to state (clamped to [0, 1])
    this.state.trust = Math.max(0, Math.min(1, this.state.trust + delta.trust));
    this.state.interest = Math.max(0, Math.min(1, this.state.interest + delta.interest));
    this.state.confusion = Math.max(0, Math.min(1, this.state.confusion + delta.confusion));
    this.state.irritation = Math.max(0, Math.min(1, this.state.irritation + delta.irritation));

    return {
      trust: this.state.trust - prevState.trust,
      interest: this.state.interest - prevState.interest,
      confusion: this.state.confusion - prevState.confusion,
      irritation: this.state.irritation - prevState.irritation,
    };
  }

  /**
   * Calculate state deltas based on message characteristics
   */
  private calculateDeltas(message: Message, maxWords: number): StateDelta {
    const delta: StateDelta = {
      trust: 0,
      interest: 0,
      confusion: 0,
      irritation: 0,
    };

    // Evidence quality affects trust
    const evidenceQuality = this.evaluateEvidence(message.evidence);
    const skepticismMod = this.personaModel.getSkepticismModifier();
    delta.trust = evidenceQuality * 0.15 * skepticismMod;

    // Clear ask and relevance affect interest
    if (message.ask_clear) {
      delta.interest += 0.1;
    }
    
    // Context relevance boosts interest
    if (this.context?.role_pain && message.evidence.some(e => e.type === "role_pain")) {
      delta.interest += 0.15;
    }
    
    if (this.context?.timing && message.evidence.some(e => e.type === "timing")) {
      delta.interest += 0.1;
    }

    // Length irritation (bounded rationality)
    const lengthIrritation = this.personaModel.calculateLengthIrritation(
      message.word_count,
      maxWords
    );
    delta.irritation += lengthIrritation * 0.2;

    // Taboo violations cause irritation
    const tabooViolations = this.personaModel.checkTaboos(message);
    if (tabooViolations.length > 0) {
      delta.irritation += 0.3;
      delta.trust -= 0.2;
    }

    // Style mismatch causes irritation
    const styleMatch = this.personaModel.checkStyleMatch(message);
    if (styleMatch < 0.7) {
      delta.irritation += (1 - styleMatch) * 0.15;
    }

    // Confusion from unclear messages
    if (!message.ask_clear) {
      delta.confusion += 0.2;
    }

    // Placeholders cause confusion and irritation
    if (this.hasPlaceholders(message.content)) {
      delta.confusion += 0.3;
      delta.irritation += 0.25;
    }

    // Claims without evidence reduce trust
    if (this.hasUnsupportedClaims(message)) {
      delta.trust -= 0.15;
      delta.confusion += 0.1;
    }

    // Degenerate evidence (same text for multiple evidence types) reduces trust
    if (this.hasDegenerateEvidence(message.evidence)) {
      delta.trust -= 0.1;
    }

    // Irritation accumulates over turns
    if (this.turnCount > 1) {
      delta.irritation += 0.05 * (this.turnCount - 1);
    }

    return delta;
  }

  /**
   * Evaluate evidence quality
   */
  private evaluateEvidence(evidence: Message['evidence']): number {
    if (evidence.length === 0) return 0;
    
    // Distinct evidence sources boost quality
    const distinctTexts = new Set(evidence.map(e => e.text)).size;
    const distinctSources = new Set(evidence.map(e => e.source || e.text)).size;
    
    // Quality = distinctness + diversity of types
    const typeDiversity = new Set(evidence.map(e => e.type)).size;
    
    return Math.min(1.0, (distinctTexts / evidence.length) * 0.6 + (typeDiversity / 4) * 0.4);
  }

  /**
   * Check for placeholders in message
   */
  private hasPlaceholders(content: string): boolean {
    const placeholderPattern = /\[([^\]]+)\]/g;
    return placeholderPattern.test(content);
  }

  /**
   * Check for unsupported claims (simplified heuristic)
   */
  private hasUnsupportedClaims(message: Message): boolean {
    // Check for numeric claims without evidence
    const numericClaims = /\d+%|\d+x|\$\d+|\d+\.\d+/g;
    const hasNumbers = numericClaims.test(message.content);
    
    if (hasNumbers && message.evidence.length === 0) {
      return true;
    }
    
    return false;
  }

  /**
   * Check for degenerate evidence (same text used for multiple evidence types)
   */
  private hasDegenerateEvidence(evidence: Message['evidence']): boolean {
    if (evidence.length < 2) return false;
    
    const textCounts = new Map<string, number>();
    for (const ev of evidence) {
      textCounts.set(ev.text, (textCounts.get(ev.text) || 0) + 1);
    }
    
    // If any text appears for multiple evidence types, it's degenerate
    for (const [text, count] of textCounts.entries()) {
      if (count > 1) {
        const types = evidence.filter(e => e.text === text).map(e => e.type);
        if (new Set(types).size < count) {
          return true;
        }
      }
    }
    
    return false;
  }

  /**
   * Determine outcome based on current state
   */
  determineOutcome(maxTurns: number): Outcome {
    // END condition: catastrophic failure
    if (this.state.irritation >= 0.9 || this.state.trust <= 0.1) {
      return "END";
    }

    // Reject: high irritation or very low trust
    if (this.state.irritation >= 0.7 || this.state.trust <= 0.2) {
      return "reject";
    }

    // Ignore: low interest and low trust
    if (this.state.interest <= 0.2 && this.state.trust <= 0.3) {
      return "ignore";
    }

    // Agree: high trust and interest, low confusion/irritation
    if (this.state.trust >= 0.7 && this.state.interest >= 0.6 && 
        this.state.confusion <= 0.3 && this.state.irritation <= 0.3) {
      return "agree";
    }

    // Engage: moderate trust/interest, wants to learn more
    if (this.state.trust >= 0.5 && this.state.interest >= 0.4 && 
        this.state.confusion <= 0.5) {
      return "engage";
    }

    // Timeout
    if (this.turnCount >= maxTurns) {
      return "max_turns";
    }

    // Default: continue (but this shouldn't happen if called at right time)
    return "ignore";
  }

  /**
   * Get current state
   */
  getState(): RecipientState {
    return { ...this.state };
  }

  /**
   * Get turn count
   */
  getTurnCount(): number {
    return this.turnCount;
  }

  /**
   * Reset to initial state
   */
  reset(initialState?: RecipientState): void {
    this.state = initialState || {
      trust: 0.3,
      interest: 0.2,
      confusion: 0.1,
      irritation: 0.1,
    };
    this.turnCount = 0;
  }
}

