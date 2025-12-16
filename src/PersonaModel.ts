import { Persona, Message } from './types';

/**
 * Persona Model - handles persona configuration and bounded rationality rules
 */
export class PersonaModel {
  private persona: Persona;

  constructor(persona: Persona) {
    this.persona = persona;
  }

  /**
   * Calculate irritation multiplier based on message length and inbox load
   * Implements bounded rationality: longer messages + high inbox load = more irritation
   */
  calculateLengthIrritation(wordCount: number, maxWords: number): number {
    const lengthRatio = wordCount / maxWords;
    const inboxMultiplier = 1 + (this.persona.inbox_load * 0.5);
    
    // If message exceeds ideal length, irritation increases
    if (lengthRatio > 1.0) {
      return (lengthRatio - 1.0) * inboxMultiplier;
    }
    
    return 0;
  }

  /**
   * Check if message violates persona taboos
   */
  checkTaboos(message: Message): string[] {
    const violations: string[] = [];
    const lowerContent = message.content.toLowerCase();
    
    for (const taboo of this.persona.taboo) {
      if (lowerContent.includes(taboo.toLowerCase())) {
        violations.push(taboo);
      }
    }
    
    return violations;
  }

  /**
   * Get persona's skepticism modifier
   * Higher skepticism = less trust from evidence
   */
  getSkepticismModifier(): number {
    return 1 - this.persona.skepticism;
  }

  /**
   * Get persona's conscientiousness modifier
   * Higher conscientiousness = more attention to detail, more irritation from errors
   */
  getConscientiousnessModifier(): number {
    return this.persona.conscientiousness;
  }

  /**
   * Check if message style matches persona preference
   */
  checkStyleMatch(message: Message): number {
    // Simple heuristic: check for style indicators
    const content = message.content.toLowerCase();
    
    if (this.persona.style === "short") {
      // Prefers brevity
      if (message.word_count > 50) return 0.3;
      return 1.0;
    }
    
    if (this.persona.style === "formal") {
      // Prefers formal language
      const informalIndicators = ["hey", "hi there", "what's up", "gonna", "wanna"];
      const hasInformal = informalIndicators.some(indicator => content.includes(indicator));
      if (hasInformal) return 0.5;
      return 1.0;
    }
    
    // Default: neutral
    return 1.0;
  }

  /**
   * Get the persona configuration
   */
  getPersona(): Persona {
    return { ...this.persona };
  }
}

