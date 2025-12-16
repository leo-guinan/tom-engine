import { QualityGate } from '../QualityGate';
import { LevelConfig, Message } from '../types';
import { LevelConfigs } from '../LevelConfig';

describe('QualityGate', () => {
  const createMessage = (overrides: Partial<Message>): Message => ({
    content: 'Test message',
    evidence: [],
    ask_type: 'call',
    ask_clear: true,
    word_count: 10,
    ...overrides,
  });

  describe('brevity check', () => {
    it('should pass when word count is within limit', () => {
      const config = LevelConfigs.level1(); // max_words: 60
      const gate = new QualityGate(config);
      const message = createMessage({ 
        word_count: 50,
        ask_clear: true,
        evidence: [{ text: 'Evidence', type: 'role_pain' }],
      });
      
      const result = gate.check(message);
      expect(result.pass).toBe(true);
      expect(result.failures.some(f => f.type === 'brevity')).toBe(false);
    });

    it('should fail when word count exceeds limit', () => {
      const config = LevelConfigs.level1(); // max_words: 60
      const gate = new QualityGate(config);
      const message = createMessage({ word_count: 80 });
      
      const result = gate.check(message);
      expect(result.pass).toBe(false);
      expect(result.failures.some(f => f.type === 'brevity')).toBe(true);
    });
  });

  describe('placeholder check', () => {
    it('should pass when no placeholders', () => {
      const config = LevelConfigs.level1();
      const gate = new QualityGate(config);
      const message = createMessage({
        content: 'Hello John, this is a normal message',
        ask_clear: true,
        evidence: [{ text: 'Evidence', type: 'role_pain' }],
      });
      
      const result = gate.check(message);
      expect(result.pass).toBe(true);
      expect(result.failures.some(f => f.type === 'placeholder')).toBe(false);
    });

    it('should fail when placeholders are present', () => {
      const config = LevelConfigs.level1();
      const gate = new QualityGate(config);
      const message = createMessage({
        content: 'Hello [YourName], this is [YourCompany]',
      });
      
      const result = gate.check(message);
      expect(result.pass).toBe(false);
      const placeholderFailure = result.failures.find(f => f.type === 'placeholder');
      expect(placeholderFailure).toBeDefined();
      expect(placeholderFailure?.severity).toBe(2.0);
    });
  });

  describe('evidence distinctness check', () => {
    it('should pass with sufficient distinct evidence', () => {
      const config = LevelConfigs.level1(); // distinct_texts_min: 1
      const gate = new QualityGate(config);
      const message = createMessage({
        evidence: [
          { text: 'Evidence 1', type: 'role_pain' },
          { text: 'Evidence 2', type: 'timing' },
        ],
      });
      
      const result = gate.check(message);
      expect(result.pass).toBe(true);
    });

    it('should fail with insufficient distinct evidence', () => {
      const config = LevelConfigs.level3(); // distinct_texts_min: 2
      const gate = new QualityGate(config);
      const message = createMessage({
        evidence: [
          { text: 'Same text', type: 'role_pain' },
          { text: 'Same text', type: 'timing' }, // Same text!
        ],
      });
      
      const result = gate.check(message);
      expect(result.pass).toBe(false);
      expect(result.failures.some(f => f.type === 'degenerate_evidence')).toBe(true);
    });

    it('should detect degenerate evidence (same text for same type)', () => {
      const config = LevelConfigs.level1();
      const gate = new QualityGate(config);
      // Same text with same type is degenerate
      const message = createMessage({
        evidence: [
          { text: 'Same evidence', type: 'role_pain' },
          { text: 'Same evidence', type: 'role_pain' }, // Same type!
        ],
        ask_clear: true,
      });
      
      const result = gate.check(message);
      // This should be detected as degenerate
      expect(result.failures.some(f => f.type === 'degenerate_evidence')).toBe(true);
    });
  });

  describe('timing evidence requirement', () => {
    it('should pass when timing evidence is present and required', () => {
      const config = LevelConfigs.level3(); // timing_required: true
      const gate = new QualityGate(config);
      const message = createMessage({
        evidence: [
          { text: 'Evidence 1', type: 'role_pain' },
          { text: 'Evidence 2', type: 'timing' },
        ],
      });
      
      const result = gate.check(message);
      expect(result.pass).toBe(true);
    });

    it('should fail when timing evidence is missing but required', () => {
      const config = LevelConfigs.level3(); // timing_required: true
      const gate = new QualityGate(config);
      const message = createMessage({
        evidence: [
          { text: 'Evidence 1', type: 'role_pain' },
          { text: 'Evidence 2', type: 'other' },
        ],
      });
      
      const result = gate.check(message);
      expect(result.pass).toBe(false);
      expect(result.failures.some(f => f.type === 'evidence_requirement')).toBe(true);
    });
  });

  describe('claims without proof check', () => {
    it('should pass when numeric claims have evidence', () => {
      const config = LevelConfigs.level1();
      const gate = new QualityGate(config);
      const message = createMessage({
        content: 'We increased revenue by 30%',
        evidence: [
          { text: 'Revenue data showing 30% increase', type: 'other' },
        ],
      });
      
      const result = gate.check(message);
      expect(result.pass).toBe(true);
    });

    it('should fail when numeric claims lack evidence', () => {
      const config = LevelConfigs.level1();
      const gate = new QualityGate(config);
      const message = createMessage({
        content: 'We increased revenue by 30%',
        evidence: [], // No evidence!
      });
      
      const result = gate.check(message);
      expect(result.pass).toBe(false);
      expect(result.failures.some(f => f.type === 'claims_without_proof')).toBe(true);
    });

    it('should detect claim keywords without evidence', () => {
      const config = LevelConfigs.level1();
      const gate = new QualityGate(config);
      const message = createMessage({
        content: 'We can help you save money and improve efficiency',
        evidence: [], // No evidence!
      });
      
      const result = gate.check(message);
      expect(result.pass).toBe(false);
      expect(result.failures.some(f => f.type === 'claims_without_proof')).toBe(true);
    });
  });

  describe('clear ask check', () => {
    it('should pass when ask is clear', () => {
      const config = LevelConfigs.level1();
      const gate = new QualityGate(config);
      const message = createMessage({
        ask_clear: true,
        evidence: [{ text: 'Evidence', type: 'role_pain' }],
      });
      
      const result = gate.check(message);
      expect(result.pass).toBe(true);
    });

    it('should fail when ask is not clear', () => {
      const config = LevelConfigs.level1();
      const gate = new QualityGate(config);
      const message = createMessage({
        ask_clear: false,
      });
      
      const result = gate.check(message);
      expect(result.pass).toBe(false);
      expect(result.failures.some(f => f.type === 'no_clear_ask')).toBe(true);
    });
  });

  describe('multiple failures', () => {
    it('should report all failures', () => {
      const config = LevelConfigs.level1();
      const gate = new QualityGate(config);
      const message = createMessage({
        content: 'Hello [YourName], we guarantee 30% improvement',
        word_count: 100, // Over limit
        ask_clear: false,
        evidence: [],
      });
      
      const result = gate.check(message);
      expect(result.pass).toBe(false);
      expect(result.failures.length).toBeGreaterThan(1);
      expect(result.suggested_fixes.length).toBeGreaterThan(1);
    });
  });
});

