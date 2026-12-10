# SPEC: "Learning with AetherLearn" (children's cut, storyline A "Pip's first lesson")

GOAL:    a 5–8 year old ends thinking "I can do this, and someone will help": Start, a wrong try earns a hint, Help brings the tutor, a badge lands.
OUTPUT:  HyperFrames, 1920 x 1080, 30 fps.
TIME:    67 s x 30 = 2010 frames. Music "Marimbo" (first 67 s), no beat-locking: cuts follow Pip's actions.
LOOK:    ground #FFF6E5 (tier1 page), flat, no texture; ink #1C2430; accents only from the app: owl orange #F08A24 (Pip, Start),
         student teal #0E7C86 / #0E6E78 (labels in captions, the right counters), help red #C2362B, star yellow #F5C84B.
         Captions Lexend 600 46 px on a white card (3 px #F3E4C6 border, 22 px radius), labels Lexend 700 teal; question text
         Atkinson Hyperlegible 700 54 px (the app's reading face). Screens: real captures of the demo site at 1440 x 900,
         shown 1:1 in a 1440 x 900 card at (240, 60), 28 px radius, 3 px #F3E4C6 border, shadow 0 18 44 rgba(28,36,48,.14).
OBJECTS: Pip, a small round paper kite: diamond 124 x 160 px in two orange paper tints with one crease and a dashed spar,
         dot eyes, cheeks, ribbon tail with three bows; outline boils at 12 fps (seeded jitter, 1.6 px).
         Mia's pointer: a plain arrow cursor. Paper counters: 40 px orange discs with ink outline.
MOTION:  Pip: drops with power2.in, lands with squash 1.18/0.82 then elastic.out(1, 0.45); hops are anticipation 0.12 s,
         rise 0.2 s, fall 0.2 s, squash; flights are x power2.inOut + y back.inOut(1.4) so paths arc, banking 10–14°.
         UI: cards print in 0.3–0.35 s power3.out; buttons dip to 0.94 for 2 frames; camera dives scale 1 → 7 in 1.15 s power3.in
         into the pressed button, then the button's colour floods the frame (0.45 s) and fades into the next screen (0.5 s).
SHOTS:   0–3.6 Home: Pip drops onto Start, stomps it (tap), dive into the orange.
         3.6–27.6 Quick Check: Pip presses the teal Start; question prints; Mia types 6, Check; "Not quite. Here is a hint."
                  Pip jolts then thinks; 12 counters halve, then halve again (3 in teal); Mia types 3, Check; "Yes, that's it!"
                  (chime), Pip jumps; next question; Help button pulses, Pip taps it, dive into red.
         27.6–43.6 Help: Mia taps "I'm stuck", then "I need help"; the button turns to "Your tutor knows. They are coming.";
                  "Your tutor replied" slides in; Pip nods; Pip taps Stars, dive into yellow.
         43.6–58.6 Stars (My awards): scroll to Badges; Pip carries a badge disc in and drops it: "Never Give Up" turns earned
                  (pop), "3 of 5 earned", paper bits; push in 1.5x, hold, ease out.
         58.6–67 End: phone slides in with Mia's Home; title and line print left to right; Pip lands on the phone and waves.
BANNED:  dark or navy grounds; glow, neon, particles as decoration (the paper bits are the badge's confetti, 6 pieces, once);
         gradients; everything centred; fading-and-sliding-up titles; corner labels and HUD; three cards in a row;
         a docked logo; text that moves while it is read; synthetic tones; the same flutter on every move.
QA:      0.3 Home with caption; 1.55 Pip on Start; 8.6 hint panel + Pip's "oh"; 11.6 counters halved; 13.6 "3" in teal;
         15.9 "Yes, that's it!"; 22 Pip points at Help; 33.5 "Your tutor knows"; 35.6 reply card; 49.3 badge earned;
         51 push-in; 62 end card with Pip on the phone.
