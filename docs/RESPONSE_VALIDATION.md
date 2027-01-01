# Constructed response validation

## Supported checks

- Exact rational polynomial equivalence in one variable, x: addition, subtraction,
  multiplication, parentheses, division by nonzero constants and bounded powers.
- No sampled equivalence, eval, variable division or unrestricted symbolic algebra. Sampling
  is used only to disprove a written step (see "Step boxes"), never to grant points.
- Numbers and fractions retain their question-specific deterministic checks.
- Prose receives automatic credit only for a predefined complete formulation;
  keyword presence alone never certifies a justification.
- Common labelled derivative calculations can span lines or use an equality chain.

## Uncertainty and academic state

An unmatched step in free writing is marked `needs_review`, not automatically wrong.
Its points are excluded from confirmed points. The UI shows “Avaliação incompleta”
and confirmed points, never a speculative score range. Legacy upper bounds remain
in stored data for compatibility but are not displayed.
There is no automatic human-review service. The UI must not imply one exists.
Partial or unverified items do not update the binary mastery evidence model.
Old completed exams retain their stored results; this change does not retroactively
regrade or undo past mastery updates.

## Limits

This remains a bounded checkpoint evaluator, not a general proof checker. Alternative
methods and unrestricted prose may need verification. Whole-answer consistency,
contradictory statements and arbitrary mathematical notation are not fully evaluated. Error
propagation is, where "Errors carried to later steps" says so. Do not describe the app as a reliable examiner for arbitrary work.
The writing toolbar provides input symbols, not automatic support for grading every
expression that can be entered (including roots, pi and infinity).

## Verification

`npm run constructed-response:audit` covers equivalent polynomials, rejected unsafe
and unsupported inputs, cursor insertion, incorrect quantity labels, negated prose,
incomplete score labels and isolation from mastery updates, plus existing sessions.

## Recognition and arithmetic feedback

- Unrecognizable input receives neutral “no recognizable work” feedback, not a
  mathematical declaration of invalidity. It awards no confirmed points.
- Labelled numeric/fraction steps accept bounded constant arithmetic and equality
  chains, including delta labels and equivalent decimal values.
- A labelled chain with an incorrect value fails that numeric checkpoint while
  independently recognized prior checkpoints can retain credit.
- Conflicting evaluable lines for the same numeric quantity require verification;
  the checker does not cherry-pick the correct line or assume the last is a correction.
- A bare, unlabelled line can satisfy only one rubric checkpoint. This prevents a
  single value from earning two steps that happen to share the same result. Labelled
  lines and equality chains can still support related checkpoints when appropriate.
- This is not whole-proof contradiction detection. Unmatched prose and alternative
  methods remain unsupported; the recognition heuristic never awards points.
- Stored completed exams keep their original grades; updated labels apply to them,
  while new grading reasons apply to newly delivered exams.

## Step boxes: extra steps and slips (2026-12-31)

Product owner decision: score each Matemática A step the way the national exam does. Source:
IAVE, exam 635, 2026 1st phase, general criteria, situations 7, 8, 17 and 18 and Note 2:
https://iave.pt/wp-content/uploads/2026/06/EX-MatA635-F1-2026-CC-VD_net.pdf

- A step is worth what it asks for. The requested element may be anywhere in the box; what comes
  after it belongs to the next step.
- Each wrong calculation or miscopied number that is proven costs 1 point in the step where it
  happens, even when the result is right: `x=50−32=8` scores 5/6. The same mistake carried to the
  next line costs 1 point once.
- Two different answers for the same quantity contradict each other and score 0 (`x=4 ⇔ x=5`,
  `x=5 ou x=4`). When it is not clear which one counts (`x>1` and then `x>2`), `needs_review`.
- Chained equalities that are not equal (`4+3=7+5=12`) cost 1 point of the whole answer, once.
- A line that cannot be read is not a mistake. If it has figures, the student is told that not
  every step was read (`unverifiedSteps`).

A mistake is proven by evaluating both sides (`app/lib/mathReadings.js`): numbers exactly, letters
at sample points, where one difference is enough. Ambiguous writing (`√9/4`, `1/2x`, `e^2x`,
`cos(60)`) is read in every plausible way and is only a mistake if no reading works. Points are
granted using the standard reading alone. In rounded steps, a difference that the rounding of the
written numbers explains is not a mistake.

Known limits: limits, derivatives of written expressions, `[F]ₐᵇ` and vector sums are not evaluated.

`tests/unit/mathCorrectAnswers.fixture.mjs` holds hand-written correct answers that must keep full
marks. When a tester reports an unfair score, add the answer there first.

## Errors carried to later steps (2026-12-31)

Product owner decision: a mistake costs points where it happens, not again in the steps that follow.
Source: the same general criteria, situations 6, 8, 9, 10 and 13 and Note 2 (1st and 2nd phase of
2026: https://eduqa.pt/wp-content/uploads/2026/07/EX-MatA635-F2-2026-Adp-CC-VD_net.pdf).

- **Note 2.** `app/data/mathStepChains.js` says, for the 66 step questions, which earlier steps each
  step uses and how to redo it. `app/lib/stepChains.js` rebuilds the step with the student's own
  values and the usual grader scores it. If the mistake made the step easier (a value of 0 or ±1,
  fewer terms, a lower degree, fewer than half the operations: `3+n` for `3+2(n−1)`, not `3+2n`),
  the step is capped at half its points, rounded down. A blank step passes on the value it would have
  had. A value that follows from nothing the student wrote scores 0.
- **Situation 6.** In steps that only put the question's data in place, one number or sign that
  differs from the statement is a miscopied datum: the step counts and 1 point leaves the total. The
  sign of the operation and the constants of a formula are not data (`3+(−1)` for `3−(−1)`).
- **Situations 8 and 9.** One wrong passage, with everything after it consistent, costs 1 point if it
  is a calculation slip (`3x=13 ⇔ x=13/3`) and leaves the step at half at most if it breaks a rule
  (`3x=−12`, `√(9+16)=√9+√16`, `3²=6`). A wrong value without working scores 0: nothing shows where
  the mistake is, and the feedback says so.
- **Situation 10.** Only the last calculation missing (`√25`, `x=12/3`): minus 1 point. More than that
  missing (`√(3²+4²)`): half at most. Repeating the answer of an earlier step is not progress.
- **Situation 13.** A rounded value where the student's own exact value was due costs 1 point.

The dependencies live outside the questions, so they do not change content fingerprints.
`errorEffects` declared in a question still wins. The single-box layout follows the same rules,
with the lines that name each quantity or, with one line per step, by position.

Proof: `tests/unit/stepChains.test.mjs` rebuilds every dependent step with the right values and
requires the question's own answer; `tests/unit/stepOwnErrors.test.mjs` holds 71 hand-scored
resolutions with a mistake, plus what must not score.

Known limits: two independent mistakes in the same step score 0 when the result is wrong; a wrong
expression without a later value (`f′(x)=3x²+2` alone) still scores 0 in its own step, although the
criteria allow up to half.

## Practice outside the mini-exam

Missions select one guided constructed question after three interactions when an
eligible checkpoint exercise matches the assigned focus. Guided practice is excluded
from mastery evidence and causal probing, while counting toward session activity.
The mission assignment and resumed current exercise remain frozen as before.
Free training replaces its last item with a matching constructed exercise (eight
items total), with optional hints and feedback only after Responder. Basic difficulty
is not filled with harder constructed questions. Existing drafts retain their items.
The constructed-response bank now covers twenty-two distinct competencies. Other focuses
retain their existing questions until they receive purpose-built rubrics.
No diagnostic selection changes. No unsupported answer is certified by the UI.
Training with constructed practice does not produce automatic mastery-confirmation
signals in this first release, since hints and partial results need a richer model.
The completed Free Training summary now retains confirmed rubric points and flags
incomplete automatic evaluation, instead of reducing a multi-step answer to a binary
correct/incorrect count. XP remains activity-based and mastery remains unchanged.
