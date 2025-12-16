import { ExplanationGenerator } from '../ExplanationGenerator';
import { MatchResult, TurnResult, RecipientState } from '../types';

describe('ExplanationGenerator', () => {
  let generator: ExplanationGenerator;

  beforeEach(() => {
    generator = new ExplanationGenerator();
  });

  describe('generateExplanation', () => {
    it('should generate timeline for all turns', () => {
      const result: MatchResult = {
        outcome: 'agree',
        final_state: { trust: 0.8, interest: 0.7, confusion: 0.2, irritation: 0.2 },
        turns: [
          {
            turn: 1,
            state: { trust: 0.5, interest: 0.4, confusion: 0.2, irritation: 0.2 },
            delta: { trust: 0.2, interest: 0.2, confusion: 0, irritation: 0 },
            utility: 0.5,
            penalties: { len: 0, ph: 0, ev: 0, claim: 0, ask: 0 },
            gate_result: { pass: true, failures: [], suggested_fixes: [] },
          },
        ],
        total_utility: 5.5,
        score: 85.0,
        speed_bonus: 1.0,
        outcome_reward: 4.0,
        explanation: {
          timeline: [],
          score_movements: [],
        },
      };

      const explanation = generator.generateExplanation(result);
      expect(explanation.timeline.length).toBeGreaterThan(0);
      expect(explanation.timeline[0]).toContain('Turn 1');
    });

    it('should identify score movements', () => {
      const result: MatchResult = {
        outcome: 'agree',
        final_state: { trust: 0.8, interest: 0.7, confusion: 0.2, irritation: 0.2 },
        turns: [
          {
            turn: 1,
            state: { trust: 0.6, interest: 0.5, confusion: 0.1, irritation: 0.1 },
            delta: { trust: 0.3, interest: 0.3, confusion: 0, irritation: 0 },
            utility: 0.8,
            penalties: { len: 0, ph: 0, ev: 0, claim: 0, ask: 0 },
            gate_result: { pass: true, failures: [], suggested_fixes: [] },
          },
        ],
        total_utility: 5.8,
        score: 87.0,
        speed_bonus: 1.0,
        outcome_reward: 4.0,
        explanation: {
          timeline: [],
          score_movements: [],
        },
      };

      const explanation = generator.generateExplanation(result);
      expect(explanation.score_movements.length).toBeGreaterThan(0);
      expect(explanation.score_movements.some(m => m.includes('Trust increased'))).toBe(true);
    });

    it('should identify success factors for agree outcome', () => {
      const result: MatchResult = {
        outcome: 'agree',
        final_state: { trust: 0.8, interest: 0.7, confusion: 0.2, irritation: 0.2 },
        turns: [],
        total_utility: 5.0,
        score: 85.0,
        speed_bonus: 1.0,
        outcome_reward: 4.0,
        explanation: {
          timeline: [],
          score_movements: [],
        },
      };

      const explanation = generator.generateExplanation(result);
      expect(explanation.success_factors).toBeDefined();
      expect(explanation.success_factors!.length).toBeGreaterThan(0);
      expect(explanation.success_factors!.some(f => f.includes('Successfully achieved agreement'))).toBe(true);
    });

    it('should identify failure reasons for END outcome', () => {
      const result: MatchResult = {
        outcome: 'END',
        final_state: { trust: 0.05, interest: 0.1, confusion: 0.3, irritation: 0.95 },
        turns: [],
        total_utility: -5.0,
        score: 15.0,
        speed_bonus: 0,
        outcome_reward: -6.0,
        explanation: {
          timeline: [],
          score_movements: [],
        },
      };

      const explanation = generator.generateExplanation(result);
      expect(explanation.failure_reasons).toBeDefined();
      expect(explanation.failure_reasons!.length).toBeGreaterThan(0);
      expect(explanation.failure_reasons!.some(r => r.includes('Catastrophic failure'))).toBe(true);
    });

    it('should identify penalties in score movements', () => {
      const result: MatchResult = {
        outcome: 'reject',
        final_state: { trust: 0.2, interest: 0.2, confusion: 0.3, irritation: 0.7 },
        turns: [
          {
            turn: 1,
            state: { trust: 0.3, interest: 0.2, confusion: 0.2, irritation: 0.5 },
            delta: { trust: 0, interest: 0, confusion: 0.1, irritation: 0.4 },
            utility: -0.5,
            penalties: { len: 0.3, ph: 2.0, ev: 0, claim: 0, ask: 0 },
            gate_result: {
              pass: false,
              failures: [{ type: 'placeholder', message: 'Has placeholder', severity: 2.0 }],
              suggested_fixes: [],
            },
          },
        ],
        total_utility: -2.3,
        score: 30.0,
        speed_bonus: 0,
        outcome_reward: -1.8,
        explanation: {
          timeline: [],
          score_movements: [],
        },
      };

      const explanation = generator.generateExplanation(result);
      expect(explanation.score_movements.some(m => m.includes('penalty'))).toBe(true);
    });
  });

  describe('generateSummary', () => {
    it('should generate summary with all key information', () => {
      const result: MatchResult = {
        outcome: 'agree',
        final_state: { trust: 0.8, interest: 0.7, confusion: 0.2, irritation: 0.2 },
        turns: [
          {
            turn: 1,
            state: { trust: 0.8, interest: 0.7, confusion: 0.2, irritation: 0.2 },
            delta: { trust: 0.5, interest: 0.5, confusion: 0.1, irritation: 0.1 },
            utility: 1.0,
            penalties: { len: 0, ph: 0, ev: 0, claim: 0, ask: 0 },
            gate_result: { pass: true, failures: [], suggested_fixes: [] },
          },
        ],
        total_utility: 6.0,
        score: 90.0,
        speed_bonus: 1.0,
        outcome_reward: 4.0,
        explanation: {
          timeline: [],
          score_movements: [],
          success_factors: ['High trust', 'Low irritation'],
        },
      };

      const summary = generator.generateSummary(result);
      expect(summary).toContain('agree');
      expect(summary).toContain('90.0');
      expect(summary).toContain('6.0');
      expect(summary).toContain('Trust=');
      expect(summary).toContain('Success Factors');
    });
  });
});

