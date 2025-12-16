/**
 * Theory of Mind Game Engine
 * 
 * A deterministic, testable game engine that:
 * - Simulates recipient minds
 * - Scores outreach attempts
 * - Enforces quality gates
 * - Produces explainable feedback
 */

// Main engine
export { TOMEngine } from './Engine';

// Core types
export * from './types';

// Modules (for advanced usage)
export { PersonaModel } from './PersonaModel';
export { RecipientSim } from './RecipientSim';
export { QualityGate } from './QualityGate';
export { ScoringEngine } from './ScoringEngine';
export { ExplanationGenerator } from './ExplanationGenerator';
export { LevelConfigs } from './LevelConfig';

