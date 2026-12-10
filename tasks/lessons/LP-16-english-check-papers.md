# LP-16 English Starting Point and Level Test questions apart from the Quick Check

**Status (2026-12-10):** Todo. Found while building LP-14.

## Problem
English Starting Point Check forms A and B and the English Level Test draw each step's questions from the same four
Quick Check items (variants only reorder them), so a student who has sat a Quick Check meets the same questions again.

## Goal
Each English step gets a small check bank (or draws from a split of the practice bank that the pack never prints) for
the Starting Point forms and the Level Test, with no question shared with the Quick Check, the practice sheet or the
other form. Level Test questions carry no `hint`/`explanation` (CLAUDE.md rule).

## Tests
- Negative: no Starting Point or Level Test question equals (`questionKey`) a Quick Check or practice question; forms A and B share none.
- Positive: every English step can fill both forms and the Level Test.
- Edge: a step with a short bank gives a shorter section, never a repeat.
