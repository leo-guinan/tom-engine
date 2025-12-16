import { GateResult, GateFailure, Message, LevelConfig } from './types';

/**
 * Quality Gate System - enforces rules before message reaches recipient
 * This is the "spam-killer" mechanism
 */
export class QualityGate {
  private config: LevelConfig;

  constructor(config: LevelConfig) {
    this.config = config;
  }

  /**
   * Check if message passes all quality gates
   */
  check(message: Message): GateResult {
    const failures: GateFailure[] = [];
    const suggestedFixes: string[] = [];

    // 1. Brevity check
    if (message.word_count > this.config.max_words) {
      failures.push({
        type: "brevity",
        message: `Message exceeds word limit: ${message.word_count} > ${this.config.max_words}`,
        severity: 0.8,
      });
      suggestedFixes.push(`Reduce message length to ${this.config.max_words} words or less`);
    }

    // 2. Placeholder check (hard failure)
    if (this.hasPlaceholders(message.content)) {
      failures.push({
        type: "placeholder",
        message: "Message contains placeholders (e.g., [YourName], [YourTitle])",
        severity: 2.0,
      });
      suggestedFixes.push("Replace all placeholders with actual values");
    }

    // 3. Evidence distinctness check
    const distinctTexts = new Set(message.evidence.map(e => e.text)).size;
    if (distinctTexts < this.config.evidence_requirements.distinct_texts_min) {
      failures.push({
        type: "degenerate_evidence",
        message: `Insufficient distinct evidence: ${distinctTexts} < ${this.config.evidence_requirements.distinct_texts_min}`,
        severity: 0.7,
      });
      suggestedFixes.push(`Provide at least ${this.config.evidence_requirements.distinct_texts_min} distinct evidence texts`);
    }

    // 4. Degenerate evidence check (same text for multiple types)
    if (this.hasDegenerateEvidence(message.evidence)) {
      failures.push({
        type: "degenerate_evidence",
        message: "Same text used for multiple evidence types",
        severity: 0.7,
      });
      suggestedFixes.push("Use distinct text sources for each evidence type");
    }

    // 5. Timing evidence requirement
    if (this.config.evidence_requirements.timing_required) {
      const hasTiming = message.evidence.some(e => e.type === "timing");
      if (!hasTiming) {
        failures.push({
          type: "evidence_requirement",
          message: "Timing evidence is required for this level",
          severity: 0.6,
        });
        suggestedFixes.push("Include timing evidence (e.g., recent event, announcement)");
      }
    }

    // 6. Claims without proof check
    if (this.hasUnsupportedClaims(message)) {
      failures.push({
        type: "claims_without_proof",
        message: "Message contains numeric claims without supporting evidence",
        severity: 0.6,
      });
      suggestedFixes.push("Provide evidence for any numeric claims (percentages, dollar amounts, etc.)");
    }

    // 7. Clear ask check
    if (!message.ask_clear) {
      failures.push({
        type: "no_clear_ask",
        message: "Message does not have a clear, actionable ask",
        severity: 0.9,
      });
      suggestedFixes.push("Include a clear, specific ask (e.g., 'Can we schedule a 15-minute call?')");
    }

    return {
      pass: failures.length === 0,
      failures,
      suggested_fixes: suggestedFixes,
    };
  }

  /**
   * Check for placeholders in content
   */
  private hasPlaceholders(content: string): boolean {
    const placeholderPattern = /\[([^\]]+)\]/g;
    return placeholderPattern.test(content);
  }

  /**
   * Check for degenerate evidence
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
   * Check for unsupported claims
   */
  private hasUnsupportedClaims(message: Message): boolean {
    // Check for numeric claims without evidence
    const numericClaims = /\d+%|\d+x|\$\d+|\d+\.\d+/g;
    const hasNumbers = numericClaims.test(message.content);
    
    if (hasNumbers && message.evidence.length === 0) {
      return true;
    }
    
    // Check if claims in content aren't backed by evidence
    const claimKeywords = ["increase", "reduce", "save", "improve", "boost"];
    const hasClaimKeywords = claimKeywords.some(keyword => 
      message.content.toLowerCase().includes(keyword)
    );
    
    if (hasClaimKeywords && message.evidence.length === 0) {
      return true;
    }
    
    return false;
  }
}

