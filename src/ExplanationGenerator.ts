import { MatchResult, TurnResult, Outcome, RecipientState } from './types';

/**
 * Explanation Generator - produces human-readable explanations of match results
 */
export class ExplanationGenerator {
  /**
   * Generate explanation for a match result
   */
  generateExplanation(result: MatchResult): MatchResult['explanation'] {
    const timeline: string[] = [];
    const scoreMovements: string[] = [];
    const failureReasons: string[] = [];
    const successFactors: string[] = [];

    // Build timeline
    for (let i = 0; i < result.turns.length; i++) {
      const turn = result.turns[i];
      const state = turn.state;
      
      timeline.push(
        `Turn ${turn.turn}: ` +
        `Trust=${state.trust.toFixed(2)}, ` +
        `Interest=${state.interest.toFixed(2)}, ` +
        `Confusion=${state.confusion.toFixed(2)}, ` +
        `Irritation=${state.irritation.toFixed(2)} ` +
        `(Utility: ${turn.utility.toFixed(2)})`
      );
    }

    // Analyze score movements
    for (let i = 0; i < result.turns.length; i++) {
      const turn = result.turns[i];
      const delta = turn.delta;
      
      const movements: string[] = [];
      
      if (delta.trust > 0.05) {
        movements.push(`Trust increased by ${delta.trust.toFixed(2)}`);
      } else if (delta.trust < -0.05) {
        movements.push(`Trust decreased by ${Math.abs(delta.trust).toFixed(2)}`);
      }
      
      if (delta.interest > 0.05) {
        movements.push(`Interest increased by ${delta.interest.toFixed(2)}`);
      } else if (delta.interest < -0.05) {
        movements.push(`Interest decreased by ${Math.abs(delta.interest).toFixed(2)}`);
      }
      
      if (delta.confusion > 0.05) {
        movements.push(`Confusion increased by ${delta.confusion.toFixed(2)}`);
      }
      
      if (delta.irritation > 0.05) {
        movements.push(`Irritation increased by ${delta.irritation.toFixed(2)}`);
      }

      if (movements.length > 0) {
        scoreMovements.push(`Turn ${turn.turn}: ${movements.join(', ')}`);
      }

      // Penalty analysis
      const penalties: string[] = [];
      if (turn.penalties.len > 0.1) {
        penalties.push(`Length penalty: ${turn.penalties.len.toFixed(2)}`);
      }
      if (turn.penalties.ph > 0) {
        penalties.push(`Placeholder penalty: ${turn.penalties.ph.toFixed(2)}`);
      }
      if (turn.penalties.ev > 0.1) {
        penalties.push(`Evidence penalty: ${turn.penalties.ev.toFixed(2)}`);
      }
      if (turn.penalties.claim > 0.1) {
        penalties.push(`Claims penalty: ${turn.penalties.claim.toFixed(2)}`);
      }
      if (turn.penalties.ask > 0.1) {
        penalties.push(`Ask clarity penalty: ${turn.penalties.ask.toFixed(2)}`);
      }

      if (penalties.length > 0) {
        scoreMovements.push(`Turn ${turn.turn} penalties: ${penalties.join(', ')}`);
      }

      // Gate failures
      if (!turn.gate_result.pass) {
        const failures = turn.gate_result.failures.map(f => f.message);
        scoreMovements.push(`Turn ${turn.turn} gate failures: ${failures.join('; ')}`);
      }
    }

    // Outcome analysis
    const finalState = result.final_state;
    
    if (result.outcome === "END") {
      failureReasons.push("Catastrophic failure: Irritation too high or trust too low");
      if (finalState.irritation >= 0.9) {
        failureReasons.push(`Irritation reached ${finalState.irritation.toFixed(2)} (threshold: 0.9)`);
      }
      if (finalState.trust <= 0.1) {
        failureReasons.push(`Trust dropped to ${finalState.trust.toFixed(2)} (threshold: 0.1)`);
      }
    } else if (result.outcome === "reject") {
      failureReasons.push("Message was rejected");
      if (finalState.irritation >= 0.7) {
        failureReasons.push(`High irritation: ${finalState.irritation.toFixed(2)}`);
      }
      if (finalState.trust <= 0.2) {
        failureReasons.push(`Low trust: ${finalState.trust.toFixed(2)}`);
      }
    } else if (result.outcome === "ignore") {
      failureReasons.push("Message was ignored");
      if (finalState.interest <= 0.2) {
        failureReasons.push(`Low interest: ${finalState.interest.toFixed(2)}`);
      }
      if (finalState.trust <= 0.3) {
        failureReasons.push(`Low trust: ${finalState.trust.toFixed(2)}`);
      }
    } else if (result.outcome === "max_turns") {
      failureReasons.push("Maximum turns reached without agreement");
    } else if (result.outcome === "agree") {
      successFactors.push("Successfully achieved agreement");
      if (finalState.trust >= 0.7) {
        successFactors.push(`High trust: ${finalState.trust.toFixed(2)}`);
      }
      if (finalState.interest >= 0.6) {
        successFactors.push(`High interest: ${finalState.interest.toFixed(2)}`);
      }
      if (finalState.confusion <= 0.3) {
        successFactors.push(`Low confusion: ${finalState.confusion.toFixed(2)}`);
      }
      if (finalState.irritation <= 0.3) {
        successFactors.push(`Low irritation: ${finalState.irritation.toFixed(2)}`);
      }
      if (result.speed_bonus > 0) {
        successFactors.push(`Speed bonus: ${result.speed_bonus.toFixed(2)} (agreed quickly)`);
      }
    } else if (result.outcome === "engage") {
      successFactors.push("Recipient engaged (asked clarifying questions)");
      if (finalState.trust >= 0.5) {
        successFactors.push(`Moderate trust: ${finalState.trust.toFixed(2)}`);
      }
      if (finalState.interest >= 0.4) {
        successFactors.push(`Moderate interest: ${finalState.interest.toFixed(2)}`);
      }
    }

    // Overall score analysis
    if (result.score >= 80) {
      successFactors.push(`Excellent score: ${result.score.toFixed(1)}/100`);
    } else if (result.score >= 60) {
      successFactors.push(`Good score: ${result.score.toFixed(1)}/100`);
    } else if (result.score < 40) {
      failureReasons.push(`Low score: ${result.score.toFixed(1)}/100`);
    }

    return {
      timeline,
      score_movements: scoreMovements,
      failure_reasons: failureReasons.length > 0 ? failureReasons : undefined,
      success_factors: successFactors.length > 0 ? successFactors : undefined,
    };
  }

  /**
   * Generate summary explanation
   */
  generateSummary(result: MatchResult): string {
    const lines: string[] = [];
    
    lines.push(`Outcome: ${result.outcome}`);
    lines.push(`Final Score: ${result.score.toFixed(1)}/100`);
    lines.push(`Total Utility: ${result.total_utility.toFixed(2)}`);
    lines.push(`Turns: ${result.turns.length}`);
    
    const final = result.final_state;
    lines.push(`Final State: Trust=${final.trust.toFixed(2)}, Interest=${final.interest.toFixed(2)}, Confusion=${final.confusion.toFixed(2)}, Irritation=${final.irritation.toFixed(2)}`);
    
    if (result.speed_bonus > 0) {
      lines.push(`Speed Bonus: ${result.speed_bonus.toFixed(2)}`);
    }
    
    if (result.explanation.success_factors) {
      lines.push(`Success Factors: ${result.explanation.success_factors.join('; ')}`);
    }
    
    if (result.explanation.failure_reasons) {
      lines.push(`Failure Reasons: ${result.explanation.failure_reasons.join('; ')}`);
    }
    
    return lines.join('\n');
  }
}

