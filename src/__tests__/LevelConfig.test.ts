import { LevelConfigs } from '../LevelConfig';
import { LevelConfig } from '../types';

describe('LevelConfigs', () => {
  describe('level1', () => {
    it('should return level 1 config', () => {
      const config = LevelConfigs.level1();
      expect(config.level).toBe(1);
      expect(config.max_turns).toBe(1);
      expect(config.max_words).toBe(55);
    });

    it('should emphasize confusion and irritation penalties', () => {
      const config = LevelConfigs.level1();
      expect(config.weights.confusion).toBeGreaterThan(1.0);
      expect(config.weights.irritation).toBeGreaterThan(1.0);
    });

    it('should have evidence requirements', () => {
      const config = LevelConfigs.level1();
      expect(config.evidence_requirements.distinct_texts_min).toBe(1);
      expect(config.evidence_requirements.timing_required).toBe(false);
    });

    it('should reward engagement', () => {
      const config = LevelConfigs.level1();
      expect(config.outcome_rewards.engage).toBeGreaterThan(1.5);
    });
  });

  describe('level2', () => {
    it('should return level 2 config', () => {
      const config = LevelConfigs.level2();
      expect(config.level).toBe(2);
      expect(config.max_turns).toBe(2);
      expect(config.max_words).toBe(70);
    });

    it('should emphasize trust and interest', () => {
      const config = LevelConfigs.level2();
      expect(config.weights.trust).toBeGreaterThan(1.0);
      expect(config.weights.interest).toBeGreaterThanOrEqual(1.0);
    });

    it('should require distinct evidence', () => {
      const config = LevelConfigs.level2();
      expect(config.evidence_requirements.distinct_texts_min).toBe(2);
    });
  });

  describe('level3', () => {
    it('should return level 3 config', () => {
      const config = LevelConfigs.level3();
      expect(config.level).toBe(3);
      expect(config.max_turns).toBe(2);
      expect(config.max_words).toBe(75);
    });

    it('should require timing evidence', () => {
      const config = LevelConfigs.level3();
      expect(config.evidence_requirements.timing_required).toBe(true);
      expect(config.evidence_requirements.distinct_texts_min).toBe(2);
    });

    it('should have higher confusion weight', () => {
      const config = LevelConfigs.level3();
      expect(config.weights.confusion).toBe(1.4);
    });
  });

  describe('level4', () => {
    it('should return level 4 config', () => {
      const config = LevelConfigs.level4();
      expect(config.level).toBe(4);
      expect(config.max_turns).toBe(2);
      expect(config.max_words).toBe(60);
    });

    it('should have high irritation penalty', () => {
      const config = LevelConfigs.level4();
      expect(config.weights.irritation).toBeGreaterThan(1.5);
    });

    it('should reward engagement highly', () => {
      const config = LevelConfigs.level4();
      expect(config.outcome_rewards.engage).toBeGreaterThan(2.0);
    });

    it('should have strict length penalty', () => {
      const config = LevelConfigs.level4();
      expect(config.penalties.len).toBeGreaterThanOrEqual(1.0);
    });
  });

  describe('level5', () => {
    it('should return level 5 config', () => {
      const config = LevelConfigs.level5();
      expect(config.level).toBe(5);
      expect(config.max_turns).toBe(2);
      expect(config.max_words).toBe(65);
    });

    it('should have very high irritation weight', () => {
      const config = LevelConfigs.level5();
      expect(config.weights.irritation).toBeGreaterThan(2.0);
    });

    it('should have stricter penalties', () => {
      const config = LevelConfigs.level5();
      expect(config.penalties.claim).toBeGreaterThan(1.0);
      expect(config.penalties.ev).toBeGreaterThanOrEqual(1.0);
    });

    it('should have catastrophic END penalty', () => {
      const config = LevelConfigs.level5();
      expect(config.outcome_rewards.END).toBeLessThan(-6.0);
    });

    it('should require more evidence', () => {
      const config = LevelConfigs.level5();
      expect(config.evidence_requirements.distinct_texts_min).toBeGreaterThanOrEqual(3);
    });
  });

  describe('level6', () => {
    it('should return level 6 config', () => {
      const config = LevelConfigs.level6();
      expect(config.level).toBe(6);
      expect(config.max_turns).toBe(2);
    });

    it('should have skip outcomes', () => {
      const config = LevelConfigs.level6();
      expect(config.outcome_rewards.good_skip).toBeGreaterThan(1.0);
      expect(config.outcome_rewards.bad_skip).toBeLessThan(0);
    });

    it('should have high trust weight', () => {
      const config = LevelConfigs.level6();
      expect(config.weights.trust).toBeGreaterThan(1.0);
    });

    it('should require deep evidence', () => {
      const config = LevelConfigs.level6();
      expect(config.evidence_requirements.distinct_texts_min).toBeGreaterThanOrEqual(3);
    });

    it('should have higher rewards for success', () => {
      const config = LevelConfigs.level6();
      expect(config.outcome_rewards.agree).toBeGreaterThan(4.0);
    });
  });

  describe('get', () => {
    it('should return correct level config', () => {
      expect(LevelConfigs.get(1).level).toBe(1);
      expect(LevelConfigs.get(2).level).toBe(2);
      expect(LevelConfigs.get(3).level).toBe(3);
      expect(LevelConfigs.get(4).level).toBe(4);
      expect(LevelConfigs.get(5).level).toBe(5);
      expect(LevelConfigs.get(6).level).toBe(6);
    });

    it('should default to level 1 for unknown levels', () => {
      const config = LevelConfigs.get(99);
      expect(config.level).toBe(1);
    });
  });

  describe('custom', () => {
    it('should create custom config with overrides', () => {
      const custom = LevelConfigs.custom({
        level: 2,
        max_turns: 3,
        max_words: 100,
      });
      
      expect(custom.level).toBe(2);
      expect(custom.max_turns).toBe(3);
      expect(custom.max_words).toBe(100);
    });

    it('should inherit defaults from level 1', () => {
      const custom = LevelConfigs.custom({
        level: 2,
      });
      
      expect(custom.weights.trust).toBe(0.8); // Level 1 has 0.8
      expect(custom.betas.trust).toBe(0.15); // Level 1 has 0.15
    });
  });

  describe('config validation', () => {
    it('should have all required outcome rewards', () => {
      const config = LevelConfigs.level1();
      expect(config.outcome_rewards.agree).toBeDefined();
      expect(config.outcome_rewards.engage).toBeDefined();
      expect(config.outcome_rewards.ignore).toBeDefined();
      expect(config.outcome_rewards.reject).toBeDefined();
      expect(config.outcome_rewards.max_turns).toBeDefined();
      expect(config.outcome_rewards.END).toBeDefined();
    });

    it('should have all required weights', () => {
      const config = LevelConfigs.level1();
      expect(config.weights.trust).toBeDefined();
      expect(config.weights.interest).toBeDefined();
      expect(config.weights.confusion).toBeDefined();
      expect(config.weights.irritation).toBeDefined();
    });

    it('should have all required betas', () => {
      const config = LevelConfigs.level1();
      expect(config.betas.trust).toBeDefined();
      expect(config.betas.interest).toBeDefined();
      expect(config.betas.confusion).toBeDefined();
      expect(config.betas.irritation).toBeDefined();
    });
  });
});

