# Test Suite

This directory contains comprehensive tests for the tom-engine package.

## Test Coverage

- **PersonaModel**: Tests for persona configuration, bounded rationality rules, taboo detection, and style matching
- **RecipientSim**: Tests for deterministic state simulation, outcome determination, and context signal handling
- **QualityGate**: Tests for all quality gate checks (brevity, placeholders, evidence, claims, clear ask)
- **ScoringEngine**: Tests for all mathematical scoring formulas (turn rewards, penalties, outcome rewards, speed bonus, match score)
- **LevelConfig**: Tests for predefined level configurations and custom level creation
- **ExplanationGenerator**: Tests for explanation and summary generation
- **Engine**: Integration tests for the main TOMEngine class

## Running Tests

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm run test:coverage
```

## Test Statistics

- **Total Test Suites**: 7
- **Total Tests**: 100+
- **Coverage**: All core modules tested

## Pre-Publish Validation

Tests automatically run before publishing via the `prepublishOnly` hook in `package.json`. This ensures:

1. TypeScript compilation succeeds
2. All tests pass
3. Package is ready for distribution

