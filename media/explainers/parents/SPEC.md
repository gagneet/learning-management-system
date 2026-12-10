# SPEC: "Your child's tutoring, at a glance" (parents' cut, storyline A "Pip's first lesson")

GOAL:    a parent ends thinking "I always know what's happening": password, Overview, Absent or late?, a session's page,
         Year levels, Payments.
OUTPUT:  HyperFrames, 1920 x 1080, 30 fps.
TIME:    89 s x 30 = 2670 frames. Music "Hammer and Damper" (first 88 s, 3 s fade at the end).
LOOK:    ground #FBFAF7 (paper), ink #1C2430; the parent violet is the only accent: #5B4FC4 highlight rings (5 px, 18 px radius),
         #3A3190 caption labels and the Set password button, #8B81DD / #5B4FC4 Kestrel's paper. Captions Lexend 600 46 px on a white
         card (3 px #E8E4DC border). Screens: real captures (parent1@lms.com, Jane Student) at 1440 x 900 CSS px, 1:1 in a card at
         (240, 60), 22 px radius, 2 px #E8E4DC border, shadow 0 18 44 rgba(28,36,48,.12). Drawn only where nothing can be captured
         read-only: the invitation email (subject and text from the app's invite route) and the /invite page (labels from InviteForm).
OBJECTS: Kestrel, a calm upright paper kite: tall diamond 96 x 200 px in two violet tints, crease, dashed spar, half-lidded eyes
         under brows, small smile, long tail with two pale bows; outline boils at 12 fps (2.8 px). Pip (children's film) visits
         once at the end.
MOTION:  Kestrel glides only: x sine.inOut, y power1.inOut, lean 4–10°, no squash, no hops; points by lifting one arm 0.35 s
         power2.inOut; nods 12 px. Screens enter x +70 → 0 with opacity in 0.5 s power3.out and leave x −70 in 0.4 s; highlight
         rings print in 0.3 s (scale 1.08 → 1); page scrolls are 1.0–1.4 s power2.inOut; one push-in (1.45x) on the level card.
SHOTS:   0–13.5 Invite: the email (link picked out) → Welcome, Robert: New password / Type it again fill, Set password (click)
                  → the real sign-in page with "Password set — …", email and password fill, Sign In (click).
         13.5–33.5 Overview: ring on the children; push into How Jane is going (Year 4, Age-expected: Year 5); scroll to the
                  term chart; back up, ring on the child switcher at the top right.
         33.5–47.5 Sessions: ring and press on Absent or late? → the real dialog "Can't make it as planned?"; rings on Absent,
                  Will be late, then the line saying the tutor is told and a catch-up will be ready.
         47.5–60.5 A past session's page: the bell (bell sound), What they worked on, scroll, Notes from the tutor,
                  Ask about this session.
         60.5–71.5 Year Levels & Progress: the subject card, then Level changes (Moved up Year 3 → Year 4, dates).
         71.5–81.5 Payments: Outstanding and Next payment due, then All / To pay / Paid.
         81.5–89 End: phone with the parent Overview; title and line print; Pip flutters onto the phone and waves; Kestrel waves.
BANNED:  as the children's SPEC; also: no hops or squash for Kestrel (calm), no invented report content (the seeded sessions have
         no released report, so the film shows the session page as it is, including "isn't ready yet").
QA:      3.3 email + caption; 8.7 form filled; 11.2 Password set banner; 19 push-in on Year 4; 24 chart; 29.5 switcher ring;
         37.2 Absent or late? pressed; 40.5 dialog with Absent ring; 49 bell ring; 54 Notes ring; 66 Level changes;
         74.5 totals; 79 filters; 87.5 end card with Pip and Kestrel.
