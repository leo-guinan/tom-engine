import { PersonaModel } from '../PersonaModel';
import { Persona, Message } from '../types';

describe('PersonaModel', () => {
  const basePersona: Persona = {
    role: 'CFO',
    values: ['efficiency', 'cost reduction'],
    skepticism: 0.6,
    conscientiousness: 0.8,
    inbox_load: 0.7,
    style: 'short',
    taboo: ['guarantee', 'revolutionary'],
  };

  describe('calculateLengthIrritation', () => {
    it('should return 0 for messages within limit', () => {
      const model = new PersonaModel(basePersona);
      const irritation = model.calculateLengthIrritation(50, 100);
      expect(irritation).toBe(0);
    });

    it('should calculate irritation for messages exceeding limit', () => {
      const model = new PersonaModel(basePersona);
      const irritation = model.calculateLengthIrritation(150, 100);
      expect(irritation).toBeGreaterThan(0);
    });

    it('should increase irritation with higher inbox load', () => {
      const lowLoadPersona = { ...basePersona, inbox_load: 0.2 };
      const highLoadPersona = { ...basePersona, inbox_load: 0.9 };
      
      const lowModel = new PersonaModel(lowLoadPersona);
      const highModel = new PersonaModel(highLoadPersona);
      
      const lowIrritation = lowModel.calculateLengthIrritation(150, 100);
      const highIrritation = highModel.calculateLengthIrritation(150, 100);
      
      expect(highIrritation).toBeGreaterThan(lowIrritation);
    });
  });

  describe('checkTaboos', () => {
    it('should detect taboo words', () => {
      const model = new PersonaModel(basePersona);
      const message: Message = {
        content: 'This is a revolutionary guarantee!',
        evidence: [],
        ask_type: 'call',
        ask_clear: true,
        word_count: 6,
      };
      
      const violations = model.checkTaboos(message);
      expect(violations).toContain('revolutionary');
      expect(violations).toContain('guarantee');
    });

    it('should be case insensitive', () => {
      const model = new PersonaModel(basePersona);
      const message: Message = {
        content: 'This is a REVOLUTIONARY product!',
        evidence: [],
        ask_type: 'call',
        ask_clear: true,
        word_count: 6,
      };
      
      const violations = model.checkTaboos(message);
      expect(violations).toContain('revolutionary');
    });

    it('should return empty array when no taboos found', () => {
      const model = new PersonaModel(basePersona);
      const message: Message = {
        content: 'This is a normal message',
        evidence: [],
        ask_type: 'call',
        ask_clear: true,
        word_count: 5,
      };
      
      const violations = model.checkTaboos(message);
      expect(violations).toEqual([]);
    });
  });

  describe('getSkepticismModifier', () => {
    it('should return lower modifier for higher skepticism', () => {
      const lowSkepticism = { ...basePersona, skepticism: 0.2 };
      const highSkepticism = { ...basePersona, skepticism: 0.9 };
      
      const lowModel = new PersonaModel(lowSkepticism);
      const highModel = new PersonaModel(highSkepticism);
      
      expect(lowModel.getSkepticismModifier()).toBeGreaterThan(
        highModel.getSkepticismModifier()
      );
    });
  });

  describe('checkStyleMatch', () => {
    it('should prefer shorter messages for short style', () => {
      const model = new PersonaModel(basePersona);
      const shortMessage: Message = {
        content: 'Short message',
        evidence: [],
        ask_type: 'call',
        ask_clear: true,
        word_count: 2,
      };
      
      const longMessage: Message = {
        content: 'This is a very long message that goes on and on and continues for many more words',
        evidence: [],
        ask_type: 'call',
        ask_clear: true,
        word_count: 60, // Over 50 threshold
      };
      
      expect(model.checkStyleMatch(shortMessage)).toBeGreaterThan(
        model.checkStyleMatch(longMessage)
      );
    });

    it('should detect informal language for formal style', () => {
      const formalPersona = { ...basePersona, style: 'formal' };
      const model = new PersonaModel(formalPersona);
      
      const informalMessage: Message = {
        content: 'Hey, what\'s up? Wanna chat?',
        evidence: [],
        ask_type: 'call',
        ask_clear: true,
        word_count: 5,
      };
      
      const formalMessage: Message = {
        content: 'Good day. I would like to schedule a call.',
        evidence: [],
        ask_type: 'call',
        ask_clear: true,
        word_count: 9,
      };
      
      expect(model.checkStyleMatch(formalMessage)).toBeGreaterThan(
        model.checkStyleMatch(informalMessage)
      );
    });
  });
});

