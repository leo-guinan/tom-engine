/**
 * Basic usage example for tom-engine
 * 
 * This demonstrates how to:
 * 1. Create a persona
 * 2. Set up the engine
 * 3. Check quality gates
 * 4. Run a match
 * 5. Interpret results
 */

import { TOMEngine, LevelConfigs, Persona, Message } from '../src';

// Define a persona (the recipient)
const persona: Persona = {
  role: "CFO",
  values: ["efficiency", "cost reduction", "ROI"],
  skepticism: 0.6,
  conscientiousness: 0.8,
  inbox_load: 0.7,
  style: "short",
  taboo: ["guarantee", "revolutionary", "game-changing"],
};

// Create the engine
const engine = new TOMEngine({
  level: LevelConfigs.level1(),
  persona,
  context: {
    role_pain: {
      pain_point: "High operational costs",
      severity: 0.8,
    },
    timing: {
      event: "Q4 budget review",
      relevance: 0.7,
    },
  },
});

// Create a message
const message: Message = {
  content: "I noticed your company's operational costs have increased 30% this quarter. Our solution has helped similar CFOs reduce costs by 25%. Can we schedule a 15-minute call?",
  evidence: [
    {
      text: "operational costs have increased 30% this quarter",
      type: "role_pain",
    },
    {
      text: "helped similar CFOs reduce costs by 25%",
      type: "other",
    },
  ],
  ask_type: "call",
  ask_clear: true,
  word_count: 42,
};

// Check quality gates BEFORE sending
console.log("=== Quality Gate Check ===");
const gateResult = engine.checkQualityGates(message);
if (!gateResult.pass) {
  console.log("❌ Message failed quality gates:");
  gateResult.failures.forEach(failure => {
    console.log(`  - ${failure.type}: ${failure.message}`);
  });
  console.log("\nSuggested fixes:");
  gateResult.suggested_fixes.forEach(fix => {
    console.log(`  - ${fix}`);
  });
  process.exit(1);
} else {
  console.log("✅ Message passed all quality gates");
}

// Run the match
console.log("\n=== Running Match ===");
const result = engine.runMatch([message]);

// Display results
console.log("\n=== Results ===");
console.log(`Outcome: ${result.outcome}`);
console.log(`Score: ${result.score.toFixed(1)}/100`);
console.log(`Total Utility: ${result.total_utility.toFixed(2)}`);
console.log(`Speed Bonus: ${result.speed_bonus.toFixed(2)}`);
console.log(`Outcome Reward: ${result.outcome_reward.toFixed(2)}`);

console.log(`\nFinal State:`);
console.log(`  Trust: ${result.final_state.trust.toFixed(2)}`);
console.log(`  Interest: ${result.final_state.interest.toFixed(2)}`);
console.log(`  Confusion: ${result.final_state.confusion.toFixed(2)}`);
console.log(`  Irritation: ${result.final_state.irritation.toFixed(2)}`);

console.log(`\n=== Explanation ===");
console.log("\nTimeline:");
result.explanation.timeline.forEach(line => console.log(`  ${line}`));

if (result.explanation.score_movements.length > 0) {
  console.log("\nScore Movements:");
  result.explanation.score_movements.forEach(line => console.log(`  ${line}`));
}

if (result.explanation.success_factors) {
  console.log("\nSuccess Factors:");
  result.explanation.success_factors.forEach(factor => console.log(`  - ${factor}`));
}

if (result.explanation.failure_reasons) {
  console.log("\nFailure Reasons:");
  result.explanation.failure_reasons.forEach(reason => console.log(`  - ${reason}`));
}

