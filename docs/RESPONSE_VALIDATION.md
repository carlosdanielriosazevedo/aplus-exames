# Constructed response validation

## Supported checks

- Exact rational polynomial equivalence in one variable, x: addition, subtraction,
  multiplication, parentheses, division by nonzero constants and bounded powers.
- No sampled equivalence, eval, variable division or unrestricted symbolic algebra. Sampling
  is used only to disprove a written step (see "Step boxes"), never to grant points.
- Numbers and fractions retain their question-specific deterministic checks.
- Prose receives automatic credit only when a rule for that step finds the whole claim in it
  (`app/lib/answerSentences.js`); keyword presence alone never certifies a justification.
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
propagation is, where "Errors carried to later steps" says so. "Whole resolutions and everyday
writing" says what is read in a single box, and how well. Do not describe the app as a reliable examiner for arbitrary work.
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

Inside a step box, limits, derivatives of written expressions, `[F]ₐᵇ` and vector sums are not
evaluated. In a single-box resolution they are (`app/lib/lineChecks.js`).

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

- **Two slips in one step** cost 1 point each, if everything in between is consistent.
- **A wrong derivative or primitive** is worth half at most when a single term is wrong or missing
  (situation 9), and at least a third when the student clearly differentiated (the specific criteria of
  2026 give 1 of the 3 points). A loose number, the function itself or its primitive show nothing and
  score 0. Rule: `app/lib/derivativeStep.js`.

## Whole resolutions and everyday writing (2027-01-01)

Product owner order: keep the grading as close as possible to the national exam. In mini-exams and
full exams the student has one box and sees only the question, as on paper. Sources: the general
criteria of exam 635, 2026, 1st and 2nd phase (links above) and special season
(https://eduqa.pt/wp-content/uploads/2026/09/matematica_a_prova_635_ee_2026_cc.pdf).

What the criteria say, in our own words, and where each rule lives:

- **Situation 1: any scientifically correct way within the curriculum counts.** `app/lib/plainWriting.js` turns
  phone writing into mathematical writing before grading (`1000 x 1,07^5`, `3.2²−2=10`, `raiz de 25`,
  `1) …`, `pq`). Other valid methods are listed per question in `mathStepViews.js` (`instead`): the derivative
  by its definition, the vertex form, writing out the ten terms. `answerNames.js`
  reads the student's own name for a quantity (`juro = 50 €` for `J=50`) and refuses the name of another
  one (`Δx=2` for `Δy`). `answerShapes.js` reads sets, pairs, intervals, matrices and monotony written in
  other ways. `answerSentences.js` has one rule per text step. `app/data/mathAnswerForms.js` lists
  answers that cannot be deduced from the model answer.
- **A resolution told in words counts like a written one.** `app/lib/spokenMath.js` turns `somei os valores e deu 16;
  dividi 16 por 4 e deu 4` into `soma=16`, `16/4=4`. It never corrects a calculation, and it leaves alone what the
  student denies or only supposes.
- **Layout is not graded.** On a phone the whole resolution often comes in one paragraph (`Δy=2. Δx=4. m=1/2`,
  `3x=12, logo x=4`). When the grader does not understand everything as written, it also tries the same text
  with one statement per line (`layoutsOf`) and keeps the best reading. A wrong resolution in one line never
  scores more than the same one in several lines (tested for every known error).
- **Situation 2: a process the question does not allow scores 0**, and so do the steps that depend on it: the
  area of a triangle when the question asks for the primitive. `MATH_REQUIRED_PROCESS` lists those
  questions, and the student reads which process was asked for.
- **Situation 5: an omitted step that is plain to see elsewhere counts in full.**
  `app/data/mathStepViews.js` says, per question, which steps can be read inside others
  (`m=(4−2)/(5−1)=1/2` shows Δy, Δx and the slope), which cannot have been skipped, and which only
  gather values already there (`x=π/6` and `x=5π/6` are the solution set). In a single box a final
  sentence that only repeats the result (`O zero é 4`, after `x=4`) is not required. With one box per
  step, an empty box is still an unanswered step. Rule: `app/lib/stepsInView.js`.
- **Situation 3: only the final result scores 0**, in every question and even when repeated
  (`x=4`, then `O zero é 4`). `MATH_FINAL_RESULTS` names the steps that state the result.
- **Situation 10: what the question asks for separately and is missing** (the unit, G as an ordered pair)
  costs 1 point if it is only the final passage; otherwise that step is lost.
- **Situations 7 and 8: an isolated slip costs 1 point and the rest counts.** One wrong digit or sign
  could hide four steps. `app/lib/singleSlip.js` looks for it, tries the right one and grades again. A swap
  is accepted only when the resolution itself proves it: a false calculation becomes true, a later right
  step could not come from the wrong value, or the right number is written elsewhere and everything else is
  right. A broken rule (`√(9+16)=√9+√16`, `5% = 0,5`) is never repaired. The student always sees what they
  wrote, never the repaired text. Step boxes do not use this search.
- **A slip that changed nothing** (`1,5×11+4=19`, with the rest right) also costs 1 point, once, in the step of
  that line. Rule: `app/lib/lineChecks.js`. Only what is proven false counts.
- **A line that contradicts another line** (`x−1>0 ⇔ x<1`, `y=2x+1` after reaching `y=2x−1`, `a derivada de x³ é 4x²`)
  is also a slip, when it can be proven. Rule: `app/lib/lineEquivalences.js`. When the slip changes later
  calculations, those are redone from it and cost nothing more (Note 2): `6+7+9+10=33`, `40−33=7`.
- **Situation 9: a broken rule leaves the step at half, at most**, and the next steps count by what was done from
  it (Note 2): `x−2=−1 ⇔ x=−1`, `r=25` read from `r²=25`, the factor `x−1` for the root −1.
- **Situations 11, 14 and 15: rounding.** The final result with other decimal places than asked, or badly rounded,
  costs 1 point in the step of the final result (`P(5)=1402,55` when units are asked: it is not a missing step).
  An interval has two ends and is one result: 1 point, once. An intermediate value with fewer decimal places than
  asked, or badly rounded, costs 1 point of the total, once. Rounding too early and so reaching another result
  (`1,07⁵=1,4`, so 1400) leaves that step and the next ones at half. Writing `=` for `≈` costs nothing. Every
  question that asks for a rounding must be in `app/data/mathRounding.js` (there is a test); rules in
  `app/lib/rounding.js`.
- **Situation 12** costs 1 point only when the question asks for that form (also `1,11 rad` when degrees are asked). **Situation 16:** leaving the
  unit out costs nothing. A *wrong* unit costs 1 point of the total: this is our reading, not a written rule.
- **Two values for the same quantity** (`m=1/2`, then `m=1`) with nothing else written score 0 and stay “por
  rever”. With the working in sight, the wrong one is a slip (−1).
- **Situation 18:** the right calculation under another quantity's name (`f(2)=3×2²−2=10` for `f′(2)`) costs 1
  point of the total; without working it scores 0. One name for several right values (`P(A)=5/6`, then
  `P(A)=671/1296`) also costs 1 point of the total.

Evidence, all written by us (no exam text): `tests/unit/mathPaperResolutions.fixture.mjs` (792 right whole
resolutions, 97 incomplete, 55 with one slip, 94 with a concept error; the same ones are also graded in one
line) and `tests/unit/mathNaturalAnswers.fixture.mjs` (1760 right step answers, 753 wrong). The right ones
passed after fixes, so they only prevent regressions. The honest measure is the first try, on batches written
before running the grader:

| Batch (style) | Full marks at first try | Points given | Published on 2026-12-31 |
| --- | --- | --- | --- |
| 4 batches, one statement per line (246) | 76% | 89% | 22% full, 52% of the points |
| One paragraph, as on a phone (75) | 81% | 93% | 3%, 25% |
| Shorthand and lists (65) | 80% | 90% | 6%, 36% |
| Other valid methods (67) | 60% | 79% | 1%, 26% |
| Mixed, after those fixes (68) | 87% | 95% | 3%, 23% |

Second round (2027-01-02), closer to how people write on a phone: told in words, everything in one line,
abbreviations. “Published” is the version of 2027-01-01:

| Batch (style) | Full marks at first try | Published |
| --- | --- | --- |
| 11: notes and short sentences (82) | 94% (used to build) | 94% |
| 12: other layouts and methods (71) | 65% (used to build) | 65% |
| 13: told in words (107) | 78% | 77% |
| 14: told in words, one line (107) | 77% | 69% |
| 15: phone writing, no accents (107) | 93% | 81% |
| 16: typical resolutions (66) | 98% | 94% |

With one mistake, marked by hand with the criteria before running the grader (423 resolutions, 7 batches; “in range”
means inside the marks the criteria allow):

| Batch | In range at first try | Published |
| --- | --- | --- |
| 13e, 14e, 15e: told in words (152) | 126 | 113 |
| 16e, 17e: one slip, the rest coherent with it (130) | 105 | 103 |
| 18e, 19e: slips of every kind (141) | 97 | 92 |

About 25 of those hand marks were corrected afterwards, when the criteria allowed another reading or the exam's rounding
rule had been forgotten. All batches are now in `tests/unit/mathEverydayResolutions.fixture.mjs`: 537 right and 421 with
one mistake give what the criteria say, and the 4 that do not are in `KNOWN_LIMITS`.

Joining the lines of the 540 right resolutions with a comma, a semicolon, a full stop, `logo` or an arrow: 99% keep full
marks (79% to 80% before) and none loses a point for a slip that is not there (12 to 14 before).

**Before changing the grader, write a new batch first and record the first-try rate.**

Known limits: in the last two batches, 1 in 14 right resolutions in phone writing and 1 in 50 typical ones lost
something at first, mostly wordy ones and processes not foreseen in `instead` (“Não conseguimos confirmar esta
etapa”). L'Hôpital's rule is not read: to our knowledge it is outside the curriculum, and situation 1 asks for
processes within it. Between 1 in 5 and 1 in 4 single digits changed at random in wordy resolutions go unnoticed (24% to
28% before), mostly where they change no result; about 1 in 25 still costs a whole step. A miscopied datum (situation
6) is only recognised in some questions: in the others the resolution loses more than the 1 point the criteria take.
A search stops after 30 lines or 1000 readings, texts above 1200 characters get fewer readings, and each step remembers
what it has read (`app/lib/remembered.js`): an answer takes 9 ms at the median and 0.3 s at worst on a laptop, and a
line of 2000–3000 characters with no sense at all, 1 to 2 s.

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
