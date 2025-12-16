import { TOMEngine } from '../Engine';
import { LevelConfigs } from '../LevelConfig';
import { Persona, Message, ContextSignals } from '../types';

describe('TOMEngine', () => {
  const basePersona: Persona = {
    role: 'CFO',
    values: ['efficiency', 'cost reduction'],
    skepticism: 0.5,
    conscientiousness: 0.7,
    inbox_load: 0.6,
    style: 'short',
    taboo: ['guarantee'],
  };

  const createMessage = (overrides: Partial<Message>): Message => ({
    content: 'Test message with clear ask. Can we schedule a call?',
    evidence: [
      { text: 'Evidence 1', type: 'role_pain' },
      { text: 'Evidence 2', type: 'timing' },
    ],
    ask_type: 'call',
    ask_clear: true,
    word_count: 15,
    ...overrides,
  });

  describe('constructor', () => {
    it('should create engine with config', () => {
      const engine = new TOMEngine({
        level: LevelConfigs.level1(),
        persona: basePersona,
      });
      
      expect(engine).toBeDefined();
      const config = engine.getConfig();
      expect(config.persona.role).toBe('CFO');
      expect(config.level.level).toBe(1);
    });
  });

  describe('checkQualityGates', () => {
    it('should check quality gates before sending', () => {
      const engine = new TOMEngine({
        level: LevelConfigs.level1(),
        persona: basePersona,
      });
      
      const goodMessage = createMessage({});
      const result = engine.checkQualityGates(goodMessage);
      expect(result.pass).toBe(true);
    });

    it('should detect gate failures', () => {
      const engine = new TOMEngine({
        level: LevelConfigs.level1(),
        persona: basePersona,
      });
      
      const badMessage = createMessage({
        content: 'Hello [YourName]',
        word_count: 100,
        ask_clear: false,
      });
      
      const result = engine.checkQualityGates(badMessage);
      expect(result.pass).toBe(false);
      expect(result.failures.length).toBeGreaterThan(0);
    });
  });

  describe('runMatch', () => {
    it('should run a complete match', () => {
      const engine = new TOMEngine({
        level: LevelConfigs.level1(),
        persona: basePersona,
      });
      
      const message = createMessage({});
      const result = engine.runMatch([message]);
      
      expect(result).toBeDefined();
      expect(result.outcome).toBeDefined();
      expect(result.score).toBeGreaterThanOrEqual(0);
      expect(result.score).toBeLessThanOrEqual(100);
      expect(result.turns.length).toBe(1);
    });

    it('should handle multi-turn matches', () => {
      const engine = new TOMEngine({
        level: LevelConfigs.level3(), // 2 turns
        persona: basePersona,
      });
      
      const messages = [
        createMessage({ content: 'First message' }),
        createMessage({ content: 'Second message' }),
      ];
      
      const result = engine.runMatch(messages);
      expect(result.turns.length).toBe(2);
    });

    it('should terminate early on END condition', () => {
      const engine = new TOMEngine({
        level: LevelConfigs.level3(),
        persona: basePersona,
      });
      
      const terribleMessage = createMessage({
        content: '[YourName] [YourCompany] guarantee revolutionary results!',
        word_count: 200,
        ask_clear: false,
        evidence: [],
      });
      
      const result = engine.runMatch([terribleMessage]);
      expect(result.outcome).toBe('END');
    });

    it('should generate explanation', () => {
      const engine = new TOMEngine({
        level: LevelConfigs.level1(),
        persona: basePersona,
      });
      
      const message = createMessage({});
      const result = engine.runMatch([message]);
      
      expect(result.explanation).toBeDefined();
      expect(result.explanation.timeline.length).toBeGreaterThan(0);
      expect(result.explanation.score_movements.length).toBeGreaterThanOrEqual(0);
    });

    it('should calculate score correctly', () => {
      const engine = new TOMEngine({
        level: LevelConfigs.level1(),
        persona: basePersona,
      });
      
      const goodMessage = createMessage({
        content: 'Clear, concise message with evidence. Can we schedule a call?',
        evidence: [
          { text: 'Strong evidence 1', type: 'role_pain' },
          { text: 'Strong evidence 2', type: 'timing' },
        ],
      });
      
      const result = engine.runMatch([goodMessage]);
      expect(result.score).toBeGreaterThanOrEqual(0);
      expect(result.score).toBeLessThanOrEqual(100);
      expect(result.total_utility).toBeDefined();
    });
  });

  describe('processTurn', () => {
    it('should process a single turn', () => {
      const engine = new TOMEngine({
        level: LevelConfigs.level1(),
        persona: basePersona,
      });
      
      const message = createMessage({});
      const turnResult = engine.processTurn(message, 1);
      
      expect(turnResult.turn).toBe(1);
      expect(turnResult.state).toBeDefined();
      expect(turnResult.delta).toBeDefined();
      expect(turnResult.utility).toBeDefined();
      expect(turnResult.gate_result).toBeDefined();
    });

    it('should update recipient state', () => {
      const engine = new TOMEngine({
        level: LevelConfigs.level1(),
        persona: basePersona,
      });
      
      const initialState = engine.getRecipientState();
      const message = createMessage({
        evidence: [
          { text: 'Strong evidence', type: 'role_pain' },
        ],
      });
      
      engine.processTurn(message, 1);
      const newState = engine.getRecipientState();
      
      expect(newState.trust).not.toBe(initialState.trust);
    });
  });

  describe('getRecipientState', () => {
    it('should return current recipient state', () => {
      const engine = new TOMEngine({
        level: LevelConfigs.level1(),
        persona: basePersona,
      });
      
      const state = engine.getRecipientState();
      expect(state.trust).toBeDefined();
      expect(state.interest).toBeDefined();
      expect(state.confusion).toBeDefined();
      expect(state.irritation).toBeDefined();
    });
  });

  describe('reset', () => {
    it('should reset engine for new match', () => {
      const engine = new TOMEngine({
        level: LevelConfigs.level1(),
        persona: basePersona,
      });
      
      const message = createMessage({});
      engine.processTurn(message, 1);
      
      const state1 = engine.getRecipientState();
      engine.reset();
      const state2 = engine.getRecipientState();
      
      expect(state2.trust).toBe(0.3); // Default initial trust
      expect(state2.trust).not.toBe(state1.trust);
    });
  });

  describe('updateConfig', () => {
    it('should update configuration', () => {
      const engine = new TOMEngine({
        level: LevelConfigs.level1(),
        persona: basePersona,
      });
      
      engine.updateConfig({
        level: LevelConfigs.level3(),
      });
      
      const config = engine.getConfig();
      expect(config.level.level).toBe(3);
    });

    it('should update persona', () => {
      const engine = new TOMEngine({
        level: LevelConfigs.level1(),
        persona: basePersona,
      });
      
      const newPersona = { ...basePersona, role: 'Founder' };
      engine.updateConfig({ persona: newPersona });
      
      const config = engine.getConfig();
      expect(config.persona.role).toBe('Founder');
    });
  });

  describe('context signals', () => {
    it('should use context signals in simulation', () => {
      const context: ContextSignals = {
        role_pain: {
          pain_point: 'High costs',
          severity: 0.8,
        },
        timing: {
          event: 'Q4 review',
          relevance: 0.7,
        },
      };
      
      const engine = new TOMEngine({
        level: LevelConfigs.level1(),
        persona: basePersona,
        context,
      });
      
      const message = createMessage({
        evidence: [
          { text: 'High costs', type: 'role_pain' },
          { text: 'Q4 review', type: 'timing' },
        ],
      });
      
      const result = engine.runMatch([message]);
      // Context should boost interest
      expect(result.final_state.interest).toBeGreaterThan(0.2);
    });
  });

  describe('integration tests', () => {
    it('should handle complete successful match', () => {
      const engine = new TOMEngine({
        level: LevelConfigs.level1(),
        persona: basePersona,
        context: {
          role_pain: { pain_point: 'Costs', severity: 0.8 },
        },
      });
      
      const message = createMessage({
        content: 'I noticed your costs are high. Our solution reduces costs by 25%. Can we schedule a 15-minute call?',
        evidence: [
          { text: 'Costs are high', type: 'role_pain' },
          { text: 'Reduces costs by 25%', type: 'other' },
        ],
        word_count: 20,
      });
      
      // Check gates
      const gateResult = engine.checkQualityGates(message);
      expect(gateResult.pass).toBe(true);
      
      // Run match
      const result = engine.runMatch([message]);
      
      expect(result.outcome).toBeDefined();
      expect(result.score).toBeGreaterThanOrEqual(0);
      expect(result.turns.length).toBe(1);
      expect(result.explanation.timeline.length).toBeGreaterThan(0);
    });

    it('should handle failed match with gate violations', () => {
      const engine = new TOMEngine({
        level: LevelConfigs.level1(),
        persona: basePersona,
      });
      
      const badMessage = createMessage({
        content: 'Hello [YourName], we guarantee 30% improvement without evidence',
        word_count: 100,
        ask_clear: false,
        evidence: [],
      });
      
      const gateResult = engine.checkQualityGates(badMessage);
      expect(gateResult.pass).toBe(false);
      
      // Even with gate failures, we can still simulate
      const result = engine.runMatch([badMessage]);
      expect(result.outcome).toBeDefined();
      expect(result.score).toBeLessThan(50); // Should be low score
    });
  });
});

