import { ScoringEngine } from '../ScoringEngine';
import { LevelConfig, RecipientState, StateDelta, Outcome, Message, GateResult } from '../types';
import { LevelConfigs } from '../LevelConfig';

describe('ScoringEngine', () => {
  let engine: ScoringEngine;
  let config: LevelConfig;

  beforeEach(() => {
    config = LevelConfigs.level1();
    engine = new ScoringEngine(config);
  });

  describe('calculateTurnReward', () => {
    it('should calculate positive reward for trust increase', () => {
      const prevState: RecipientState = { trust: 0.3, interest: 0.2, confusion: 0.1, irritation: 0.1 };
      const currState: RecipientState = { trust: 0.5, interest: 0.2, confusion: 0.1, irritation: 0.1 };
      const delta: StateDelta = { trust: 0.2, interest: 0, confusion: 0, irritation: 0 };
      
      const reward = engine.calculateTurnReward(prevState, currState, delta);
      expect(reward).toBeGreaterThan(0);
    });

    it('should calculate negative reward for irritation increase', () => {
      const prevState: RecipientState = { trust: 0.3, interest: 0.2, confusion: 0.1, irritation: 0.1 };
      const currState: RecipientState = { trust: 0.3, interest: 0.2, confusion: 0.1, irritation: 0.5 };
      const delta: StateDelta = { trust: 0, interest: 0, confusion: 0, irritation: 0.4 };
      
      const reward = engine.calculateTurnReward(prevState, currState, delta);
      expect(reward).toBeLessThan(0);
    });

    it('should include good-state bonus', () => {
      const prevState: RecipientState = { trust: 0.3, interest: 0.2, confusion: 0.1, irritation: 0.1 };
      const goodState: RecipientState = { trust: 0.9, interest: 0.8, confusion: 0.1, irritation: 0.1 };
      const delta: StateDelta = { trust: 0, interest: 0, confusion: 0, irritation: 0 };
      
      const reward = engine.calculateTurnReward(prevState, goodState, delta);
      // Should be positive due to good-state bonus
      expect(reward).toBeGreaterThan(0);
    });
  });

  describe('calculatePenalties', () => {
    it('should calculate length penalty for long messages', () => {
      const message: Message = {
        content: 'Test',
        evidence: [],
        ask_type: 'call',
        ask_clear: true,
        word_count: 80, // Over limit of 60
      };
      
      const gateResult: GateResult = {
        pass: false,
        failures: [{ type: 'brevity', message: 'Too long', severity: 0.8 }],
        suggested_fixes: [],
      };
      
      const penalties = engine.calculatePenalties(message, gateResult);
      expect(penalties.len).toBeGreaterThan(0);
    });

    it('should apply placeholder penalty', () => {
      const message: Message = {
        content: 'Hello [YourName]',
        evidence: [],
        ask_type: 'call',
        ask_clear: true,
        word_count: 10,
      };
      
      const gateResult: GateResult = {
        pass: false,
        failures: [{ type: 'placeholder', message: 'Has placeholder', severity: 2.0 }],
        suggested_fixes: [],
      };
      
      const penalties = engine.calculatePenalties(message, gateResult);
      expect(penalties.ph).toBe(2.0);
    });

    it('should calculate all penalty types', () => {
      const message: Message = {
        content: 'We guarantee 30% improvement',
        evidence: [],
        ask_type: 'call',
        ask_clear: false,
        word_count: 80,
      };
      
      const gateResult: GateResult = {
        pass: false,
        failures: [
          { type: 'brevity', message: 'Too long', severity: 0.8 },
          { type: 'degenerate_evidence', message: 'Bad evidence', severity: 0.7 },
          { type: 'claims_without_proof', message: 'No proof', severity: 0.6 },
          { type: 'no_clear_ask', message: 'No ask', severity: 0.9 },
        ],
        suggested_fixes: [],
      };
      
      const penalties = engine.calculatePenalties(message, gateResult);
      expect(penalties.len).toBeGreaterThan(0);
      expect(penalties.ev).toBeGreaterThan(0);
      expect(penalties.claim).toBeGreaterThan(0);
      expect(penalties.ask).toBeGreaterThan(0);
    });
  });

  describe('calculateTurnUtility', () => {
    it('should subtract penalties from reward', () => {
      const turnReward = 1.0;
      const penalties = {
        len: 0.3,
        ph: 0,
        ev: 0,
        claim: 0,
        ask: 0,
      };
      
      const utility = engine.calculateTurnUtility(turnReward, penalties);
      expect(utility).toBeLessThan(turnReward);
      expect(utility).toBeCloseTo(0.7, 2);
    });
  });

  describe('getOutcomeReward', () => {
    it('should return highest reward for agree', () => {
      const agreeReward = engine.getOutcomeReward('agree');
      const engageReward = engine.getOutcomeReward('engage');
      const ignoreReward = engine.getOutcomeReward('ignore');
      
      expect(agreeReward).toBeGreaterThan(engageReward);
      expect(agreeReward).toBeGreaterThan(ignoreReward);
      expect(agreeReward).toBe(4.0);
    });

    it('should return negative reward for END', () => {
      const endReward = engine.getOutcomeReward('END');
      expect(endReward).toBe(-6.0);
    });

    it('should return appropriate rewards for all outcomes', () => {
      // Note: rewards vary by level, so we check the level1 config
      expect(engine.getOutcomeReward('agree')).toBe(4.0);
      expect(engine.getOutcomeReward('engage')).toBe(2.0); // Level 1 has 2.0
      expect(engine.getOutcomeReward('ignore')).toBe(-0.5); // Level 1 has -0.5
      expect(engine.getOutcomeReward('reject')).toBe(-1.5); // Level 1 has -1.5
      expect(engine.getOutcomeReward('max_turns')).toBe(-1.0); // Level 1 has -1.0
    });
  });

  describe('calculateSpeedBonus', () => {
    it('should return maximum bonus for turn 1', () => {
      const bonus = engine.calculateSpeedBonus(1, 5);
      expect(bonus).toBeGreaterThan(0);
      expect(bonus).toBeCloseTo(1.0, 2); // gamma = 1.0
    });

    it('should return lower bonus for later turns', () => {
      const bonus1 = engine.calculateSpeedBonus(1, 5);
      const bonus3 = engine.calculateSpeedBonus(3, 5);
      const bonus5 = engine.calculateSpeedBonus(5, 5);
      
      expect(bonus1).toBeGreaterThan(bonus3);
      expect(bonus3).toBeGreaterThan(bonus5);
    });

    it('should return 0 for max_turns = 1', () => {
      const bonus = engine.calculateSpeedBonus(1, 1);
      expect(bonus).toBe(0);
    });
  });

  describe('calculateMatchScore', () => {
    it('should return score between 0 and 100', () => {
      const score = engine.calculateMatchScore(0);
      expect(score).toBeGreaterThanOrEqual(0);
      expect(score).toBeLessThanOrEqual(100);
    });

    it('should return higher score for higher utility', () => {
      const lowScore = engine.calculateMatchScore(0);
      const highScore = engine.calculateMatchScore(5);
      
      expect(highScore).toBeGreaterThan(lowScore);
    });

    it('should use logistic function', () => {
      // Test that it's a sigmoid curve
      const score1 = engine.calculateMatchScore(-5);
      const score2 = engine.calculateMatchScore(0);
      const score3 = engine.calculateMatchScore(5);
      
      // Should be increasing
      expect(score2).toBeGreaterThan(score1);
      expect(score3).toBeGreaterThan(score2);
      
      // Should be bounded
      expect(score1).toBeGreaterThan(0);
      expect(score3).toBeLessThan(100);
    });
  });

  describe('calculateTotalUtility', () => {
    it('should sum turn utilities and outcome reward', () => {
      const turnUtilities = [0.5, 0.3, 0.2];
      const { totalUtility, outcomeReward } = engine.calculateTotalUtility(
        turnUtilities,
        'agree'
      );
      
      expect(totalUtility).toBeCloseTo(0.5 + 0.3 + 0.2 + 4.0, 2);
      expect(outcomeReward).toBe(4.0);
    });

    it('should include speed bonus for agree outcome', () => {
      // Use level 3 which has max_turns > 1
      const config3 = LevelConfigs.level3();
      const engine3 = new ScoringEngine(config3);
      
      const turnUtilities = [0.5];
      const { totalUtility, speedBonus } = engine3.calculateTotalUtility(
        turnUtilities,
        'agree',
        1 // Agreed on turn 1
      );
      
      expect(speedBonus).toBeGreaterThan(0);
      expect(totalUtility).toBeGreaterThan(turnUtilities[0] + 4.0);
    });

    it('should not include speed bonus for non-agree outcomes', () => {
      const turnUtilities = [0.5];
      const { speedBonus } = engine.calculateTotalUtility(
        turnUtilities,
        'engage'
      );
      
      expect(speedBonus).toBe(0);
    });
  });
});

