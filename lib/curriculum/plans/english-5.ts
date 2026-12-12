// @featuretrace:lesson-plans — Year 5 English lesson plans (LP-10), one per Skill Map step, written for AetherLearn.
// Layer: domain
// Data flow: ENGLISH_5_PLANS → PLATFORM_PLANS → lessonPlanOf (platform lessons), seed contentData (global)
// Related: lib/curriculum/plans/index.ts
//          lib/curriculum/english.ts
// Tests: tests/api/lesson-plan-content.test.ts
//
// I do, we do, you do: the tutor models in "teach", the group practises together in "guided", each student works alone in
// "independent". Four plans read the Year 5 passage (the Wattle Street garden, EN-COMP-5A). Prompts never repeat a Quick
// Check question. Not yet reviewed by a teacher (see tasks/archive/lessons/LP-10-content-year-5.md).
import type { LessonPlan, PracticeItem } from "../lesson-plan";

const q = (prompt: string, answer: string): PracticeItem => ({ prompt, answer });
/** 45-minute Year 5 lesson. */
const MINUTES = { warmUp: 5, teach: 12, guided: 10, independent: 13, check: 5 };
/** The Year 5 reading passage lives on this step (lib/curriculum/english.ts). */
const YEAR_5_PASSAGE = "EN-COMP-5A";

export const ENGLISH_5_PLANS: Record<string, LessonPlan> = {
  "EN-SPELL-5A": {
    version: 1,
    objective: "I can spell words by building them from a base word, prefixes and suffixes, and spell less common plurals.",
    successCriteria: [
      "I can split a long word into prefix, base word and suffix.",
      "I know when to drop an e or change y to i before a suffix.",
      "I can spell plurals that end in -ves, change inside, or do not change.",
    ],
    vocabulary: [
      { word: "base word", meaning: "the main word we build on, like 'break' in 'unbreakable'" },
      { word: "prefix", meaning: "letters added to the start of a word that change its meaning, like un- or re-" },
      { word: "suffix", meaning: "letters added to the end of a word, like -ful, -ness or -able" },
      { word: "plural", meaning: "the form of a word that means more than one" },
    ],
    warmUp: {
      title: "Homophones and doubles",
      steps: ["Revise Year 4: homophones and doubled letters.", "Read each sentence aloud; students write the right word on their whiteboard."],
      items: [
        q("Choose there, their or they're: ___ bikes are by the gate.", "Their"),
        q("Add -ing to 'swim'.", "swimming (double the m)"),
      ],
    },
    teach: {
      explain:
        "Long words are often built from parts. Find the base word, then the prefix at the start and the suffix at the end: un + break + able. A prefix does not change the spelling of the base word (dis + appear = disappear). Some suffixes do. Drop the final e before a suffix that starts with a vowel (care → caring) but keep it before one that starts with a consonant (care → careful). Change y to i after a consonant (happy → happiness). Most plurals add s, or es after s, x, ch and sh. Many words ending in f or fe change to ves (knife → knives), but some just add s (roof → roofs). Some plurals change inside the word (mouse → mice, tooth → teeth), and some do not change at all (sheep, deer).",
      workedExamples: [
        {
          problem: "I do: build two words from 'care', one with -less and one with -ing.",
          steps: ["-less starts with a consonant, so I keep the e: careless.", "-ing starts with a vowel, so I drop the e: caring.", "I read both words to check they look right."],
          answer: "careless, caring",
        },
        {
          problem: "I do: write the plurals of 'wolf', 'roof' and 'mouse'.",
          steps: ["wolf ends in f and changes: wolves.", "roof is an exception and just adds s: roofs.", "mouse changes inside the word: mice."],
          answer: "wolves, roofs, mice",
        },
        {
          problem: "I do: split 'unbreakable' into its parts and say what it means.",
          steps: ["Base word: break.", "Prefix un- means not. Suffix -able means can be.", "Put the meanings together."],
          answer: "un + break + able: cannot be broken",
        },
      ],
    },
    guided: {
      title: "We do: build and check",
      steps: ["Say the base word and the part we are adding.", "Decide together whether the spelling changes, then write the word."],
      items: [
        q("Add -able to 'enjoy'.", "enjoyable (no change: y comes after a vowel)"),
        q("Add -ness to 'lazy'.", "laziness (y changes to i)"),
        q("Write the plural of 'half'.", "halves"),
        q("Write the plural of 'tomato'.", "tomatoes"),
      ],
    },
    independent: {
      title: "You do: word builder",
      steps: ["Write each word.", "Underline any letter that changed or was dropped."],
      items: [
        q("Write the plural of 'knife'.", "knives"),
        q("Write the plural of 'sheep'.", "sheep (no change)"),
        q("Write the plural of 'tooth'.", "teeth"),
        q("Write the plural of 'chief'.", "chiefs (an exception to the f rule)"),
        q("Add the prefix dis- to 'appear'.", "disappear (the prefix does not change the base word)"),
        q("Add -ful to 'beauty'.", "beautiful (y changes to i, and -ful has one l)"),
        q("Add -ing to 'write'.", "writing (drop the e)"),
        q("What does the prefix re- mean in 'reheat'?", "again: to heat again"),
      ],
    },
    fastFinisher: {
      title: "Word family tree",
      steps: ["Write as many words as you can from the base word 'friend' (friendly, friendship …).", "Make one with a prefix and a suffix."],
      items: [q("Write the plural of 'cactus'.", "cacti (cactuses is also used)")],
    },
    support:
      "Write the base word in a box and the prefix and suffix on separate cards, so the student can see the parts join. Keep a rule card on the desk: drop the e before a vowel suffix; y to i after a consonant. For plurals, use look, say, cover, write, check on five words only.",
    resources: ["Prefix and suffix cards", "A dictionary", "Mini whiteboards and markers"],
    minutes: MINUTES,
  },

  "EN-GRAM-5A": {
    version: 1,
    objective: "I can build complex sentences with a main and a subordinate clause, and expand noun groups.",
    successCriteria: [
      "I can find the main clause, which makes sense on its own.",
      "I can add a subordinate clause with a word like although, unless or since.",
      "I can add detail before and after a noun.",
    ],
    vocabulary: [
      { word: "clause", meaning: "a group of words with a verb and who or what is doing it" },
      { word: "main clause", meaning: "a clause that makes sense on its own" },
      { word: "subordinate clause", meaning: "a clause that adds information and cannot stand on its own" },
      { word: "noun group", meaning: "a noun and the words that add detail to it, like 'the old green gate'" },
    ],
    warmUp: {
      title: "Clauses from Year 4",
      steps: ["Revise Year 4: find the main clause in a complex sentence.", "Join two short sentences with a joining word."],
      items: [
        q("Find the main clause: We stayed inside because it was raining.", "We stayed inside"),
        q("Join with 'when': The bell rang. We lined up.", "When the bell rang, we lined up."),
      ],
    },
    teach: {
      explain:
        "A clause has a verb and someone or something doing it. A main clause makes sense on its own. A subordinate clause adds information about when, why, or under what condition, and cannot stand alone. It often starts with a word like because, although, when, if, unless, until, since, while, after or before. It can go before or after the main clause; when it comes first, put a comma after it. A relative clause starts with who, which or that and tells us more about a noun. We can also expand a noun group: put describing words before the noun and a phrase after it, as in 'the old green gate at the end of the lane'.",
      workedExamples: [
        {
          problem: "I do: find the clauses in this sentence from the passage: 'Soon neighbours who had never met were swapping seeds and recipes over the fence.'",
          steps: ["I find the verbs: had met, were swapping.", "Main clause: Soon neighbours were swapping seeds and recipes over the fence. It makes sense alone.", "'who had never met' tells us more about the neighbours. It is a relative clause."],
          answer: "Main: Soon neighbours were swapping seeds and recipes over the fence. Subordinate: who had never met",
        },
        {
          problem: "I do: join two sentences with 'although': The block was empty. Ms Okoro saw a garden there.",
          steps: ["'Although' shows a surprise or contrast.", "I put it in front of the first sentence to make a subordinate clause.", "The subordinate clause comes first, so I add a comma."],
          answer: "Although the block was empty, Ms Okoro saw a garden there.",
        },
        {
          problem: "I do: expand the noun group 'the gate'.",
          steps: ["Before the noun I add describing words: the old green gate.", "After the noun I add a phrase that says where: at the end of Wattle Street."],
          answer: "the old green gate at the end of Wattle Street",
        },
      ],
    },
    guided: {
      title: "We do: build it together",
      steps: ["Read each sentence together.", "Agree on the answer and write it on whiteboards."],
      items: [
        q("Underline the subordinate clause: Until the rain came, the beans grew slowly.", "Until the rain came"),
        q("Join with 'since': The gate was never locked. Anyone could come in.", "Since the gate was never locked, anyone could come in."),
        q("Expand 'the tomatoes' with a describing word before and a phrase after.", "For example: the fat red tomatoes in the back bed"),
        q("Is 'while the kids watered the beds' a sentence on its own?", "No: it is a subordinate clause and needs a main clause"),
      ],
    },
    independent: {
      title: "You do: clause builder",
      steps: ["Answer each one in a full sentence.", "Check: does your main clause make sense on its own?"],
      items: [
        q("Underline the main clause: Although she was tired, Ms Okoro kept digging.", "Ms Okoro kept digging"),
        q("Finish with a main clause: If the seeds sprout, …", "Any main clause, for example: we will plant them in the garden bed."),
        q("Finish with a subordinate clause: The neighbours shared their recipes …", "For example: because they had grown too many tomatoes."),
        q("Add a relative clause: The woman ___ put up the sign.", "For example: who lived at number 12"),
        q("Move the subordinate clause to the start and add a comma: We ate lunch after we finished weeding.", "After we finished weeding, we ate lunch."),
        q("Expand 'a spade' into a noun group of at least five words.", "For example: a heavy spade with a muddy handle"),
        q("Choose unless or and: We cannot plant the seeds ___ we dig the bed first.", "unless"),
        q("Write your own complex sentence about a place in your street.", "Any sentence with a main clause and a subordinate clause, punctuated correctly"),
      ],
    },
    fastFinisher: {
      title: "Rewrite the passage",
      steps: ["Rewrite one sentence from the passage as a complex sentence.", "Then write a sentence that has two subordinate clauses."],
      items: [q("Rewrite 'At first only two families came.' using 'even though'.", "For example: Even though the sign was big, only two families came at first.")],
    },
    support:
      "Write the main clause on one colour of paper strip and the subordinate clause on another. Let the student move the strips to put the subordinate clause first or second, and add a comma card when it comes first. Keep a list of joining words on the desk.",
    resources: ["The Year 5 reading passage", "Two colours of paper strips", "A card of joining words (because, although, unless …)", "Mini whiteboards and markers"],
    passageStep: YEAR_5_PASSAGE,
    minutes: MINUTES,
  },

  "EN-PUNC-5A": {
    version: 1,
    objective: "I can use a comma after an opening phrase and an apostrophe to show that many people own something.",
    successCriteria: [
      "I can put a comma after an opening phrase or clause.",
      "I can show one owner with 's and many owners ending in s with s'.",
      "I can show many owners with 's when the plural does not end in s.",
    ],
    vocabulary: [
      { word: "opening phrase", meaning: "words at the start of a sentence that tell when, where or how, like 'By spring'" },
      { word: "possessive apostrophe", meaning: "an apostrophe that shows something belongs to someone" },
      { word: "plural owner", meaning: "more than one person or thing that owns something" },
    ],
    warmUp: {
      title: "Punctuating speech",
      steps: ["Revise Year 4: quotation marks and commas in dialogue.", "Students rewrite each sentence with the punctuation."],
      items: [
        q("Punctuate: can I help asked Ben", "'Can I help?' asked Ben."),
        q("Punctuate: Mum said bring a hat", "Mum said, 'Bring a hat.'"),
      ],
    },
    teach: {
      explain:
        "When a sentence starts with an opening phrase or a subordinate clause, put a comma after it, before the main clause: 'By spring, there were beds of tomatoes.' The comma shows the reader where to pause. An apostrophe can show that something belongs to someone. For one owner, add 's: the dog's bowl. For more than one owner, first write the plural. If the plural ends in s, add only an apostrophe: the dogs' bowls. If the plural does not end in s, add 's: the women's team, the people's choice. Ask: who owns it, one or many? Write that word, then add the apostrophe.",
      workedExamples: [
        {
          problem: "I do: add a comma to this sentence from the passage: 'By spring there were beds of tomatoes, beans and herbs.'",
          steps: ["'By spring' is an opening phrase that tells when.", "The main clause is 'there were beds of tomatoes, beans and herbs'.", "I put a comma after the opening phrase."],
          answer: "By spring, there were beds of tomatoes, beans and herbs.",
        },
        {
          problem: "I do: show that the seeds belong to several neighbours.",
          steps: ["The owners are many neighbours: neighbours.", "The plural ends in s, so I add only an apostrophe."],
          answer: "the neighbours' seeds",
        },
        {
          problem: "I do: show that the garden belongs to the people of the street.",
          steps: ["The owners are the people. People is already plural.", "It does not end in s, so I add 's."],
          answer: "the people's garden",
        },
      ],
    },
    guided: {
      title: "We do: fix it together",
      steps: ["Read each one aloud together and listen for the pause.", "Ask: one owner or many? Then write it."],
      items: [
        q("Add a comma to the passage sentence: At first only two families came.", "At first, only two families came."),
        q("Write with an apostrophe: the hats of the players", "the players' hats"),
        q("Write with an apostrophe: the books of the men", "the men's books"),
        q("Add a comma: When the gate opened the kids ran in.", "When the gate opened, the kids ran in."),
      ],
    },
    independent: {
      title: "You do: proofread",
      steps: ["Rewrite each one correctly.", "Circle the owner word before you add an apostrophe."],
      items: [
        q("Write with an apostrophe: the toys of the puppies", "the puppies' toys"),
        q("Write with an apostrophe: the nest of the bird", "the bird's nest"),
        q("Write with an apostrophe: the votes of the women", "the women's votes"),
        q("Write with an apostrophe: the change rooms of the teams", "the teams' change rooms"),
        q("Add a comma: On Saturday morning we planted beans.", "On Saturday morning, we planted beans."),
        q("Add a comma: Before the storm hit the farmers moved the sheep.", "Before the storm hit, the farmers moved the sheep."),
        q("Correct it: The familys' vegetables grew well.", "The families' vegetables grew well."),
        q("Which is right: the geese's feathers or the geeses' feathers?", "the geese's feathers (geese does not end in s)"),
      ],
    },
    fastFinisher: {
      title: "Write it yourself",
      steps: [
        "Write two sentences about the Wattle Street garden.",
        "One starts with an opening phrase and a comma; one shows that something belongs to many owners.",
      ],
    },
    support:
      "Use two steps on a card. Step 1: write the owner word, one or many. Step 2: add the apostrophe straight after it, then s only if the word does not already end in s. For commas, read the sentence aloud and mark where the voice pauses.",
    resources: ["The Year 5 reading passage", "Apostrophe two-step card", "Mini whiteboards and markers"],
    passageStep: YEAR_5_PASSAGE,
    minutes: MINUTES,
  },

  "EN-VOCAB-5A": {
    version: 1,
    objective: "I can choose precise words that give the reader an exact meaning.",
    successCriteria: [
      "I can swap a general word for a precise one.",
      "I can choose words that fit the kind of text I am writing.",
      "I can use words like might, should and must to show how sure I am.",
    ],
    vocabulary: [
      { word: "precise", meaning: "exact; saying just what you mean" },
      { word: "technical word", meaning: "a word used in one subject, like evaporate in science" },
      { word: "modality", meaning: "how sure or how strong a statement is: might, should, must" },
    ],
    warmUp: {
      title: "Synonyms and antonyms",
      steps: ["Revise Year 4: synonyms and antonyms.", "Students write as many as they can in one minute."],
      items: [q("Give a synonym for 'begin'.", "start, commence"), q("Give an antonym for 'ancient'.", "modern, new")],
    },
    teach: {
      explain:
        "Precise words give the reader an exact picture. General verbs like went, got and said tell us little; precise verbs like sprinted, collected and muttered show how something happened. Vague describing words like nice, good and bad can be replaced by exact ones: delicious, generous, freezing. In a factual text, use the technical word: evaporate, not dry up. Writers also choose how sure to sound. Low modality: might, possibly, could. Medium: should, likely. High: must, will, certainly. Choose the word that fits the purpose and the reader.",
      workedExamples: [
        {
          problem: "I do: improve the sentence 'The dog went across the yard.'",
          steps: ["I ask: how did the dog move? Fast and happy.", "'Went' is general. 'Bounded' shows speed and energy.", "I reread the sentence to check it fits."],
          answer: "The dog bounded across the yard.",
        },
        {
          problem: "I do: choose the precise word for a science report: 'In the sun, the water in the puddle ___.' (went away or evaporated)",
          steps: ["It is a science report, so I need the technical word.", "'Evaporated' names exactly what happened to the water."],
          answer: "evaporated",
        },
        {
          problem: "I do: put 'might', 'will' and 'should' in order from least sure to most sure.",
          steps: ["'Might' means it could happen or not.", "'Should' means it is likely.", "'Will' means it is certain."],
          answer: "might, should, will",
        },
      ],
    },
    guided: {
      title: "We do: word swap",
      steps: ["Read the sentence together.", "Suggest three words, then vote on the most precise one."],
      items: [
        q("Replace 'said' to show the speaker is angry: 'Give it back,' Jo said.", "For example: snapped, demanded"),
        q("Replace 'big' to describe a mountain.", "For example: towering, massive"),
        q("Which is more certain: 'It will rain' or 'It might rain'?", "It will rain"),
        q("Replace 'good' in: The firefighters did a good job.", "For example: courageous, outstanding"),
      ],
    },
    independent: {
      title: "You do: sharpen it",
      steps: ["Rewrite each sentence with a more precise word.", "Use a thesaurus if you need one, then reread."],
      items: [
        q("Replace 'ran' to show the possum was scared: The possum ran up the tree.", "For example: scrambled, scurried"),
        q("Replace 'got to' in: We got to Uluru at sunrise.", "arrived at, reached"),
        q("Replace 'bad' in: The bad storm knocked down trees.", "For example: violent, fierce"),
        q("Choose the word for a science report: The ice ___ in the warm room. (melted or went)", "melted"),
        q("Rewrite with low modality: The team will win on Saturday.", "For example: The team might win on Saturday."),
        q("Rewrite with high modality: You could wear a hat in the sun.", "For example: You must wear a hat in the sun."),
        q("Replace 'looked' to show Sam looked for a long time: Sam looked at the painting.", "gazed, stared"),
        q("Which is more precise for a cold winter morning, 'cold' or 'frosty'? Why?", "frosty: it tells us there was ice on the ground"),
      ],
    },
    fastFinisher: {
      title: "Beach postcard",
      steps: ["Write two sentences about a beach in summer using at least three precise words.", "Swap with a partner, who underlines the precise words."],
    },
    support:
      "Use paint chip cards to show shades of meaning (cool, cold, icy, freezing). Give the student three choices instead of an open swap, and ask 'which one shows it best?' Keep a short list of 'tired words' (went, got, said, nice, good) with better choices next to each.",
    resources: ["A thesaurus", "Paint chip cards for shades of meaning", "Mini whiteboards and markers"],
    minutes: MINUTES,
  },

  "EN-COMP-5A": {
    version: 1,
    objective: "I can work out what a text means but does not say, and sum it up in a sentence or two.",
    successCriteria: [
      "I can use a clue in the text and what I know to make an inference.",
      "I can find the main ideas and leave out small details.",
      "I can write a summary in my own words.",
    ],
    vocabulary: [
      { word: "infer", meaning: "work something out from clues and what you already know" },
      { word: "summary", meaning: "a short version of a text with only the main ideas" },
      { word: "main idea", meaning: "the most important thing the text is about" },
    ],
    warmUp: {
      title: "Cause and effect",
      steps: ["Revise Year 4: cause and effect.", "Read each sentence; students say what happened and why."],
      items: [
        q("'The creek flooded, so the road was closed.' What was the cause?", "The creek flooded"),
        q("'The power went out, so the shop closed early.' What was the effect?", "The shop closed early"),
      ],
    },
    teach: {
      explain:
        "Authors do not tell us everything. When we infer, we put a clue from the text together with what we already know: clue + what I know = inference. Always be ready to point to the clue. To summarise, ask: who is it about, what happened, and how did things change? Keep the main ideas, leave out small details like lists, and use your own words. A good summary of a short text is one or two sentences.",
      workedExamples: [
        {
          problem: "I do: what can I infer about the neighbours at the start, from 'the neighbours hardly spoke to one another'?",
          steps: ["Clue: they hardly spoke.", "What I know: people who don't talk often don't know each other.", "Inference: the neighbours were strangers and the street was not friendly."],
          answer: "They did not know each other well; the street felt unfriendly",
        },
        {
          problem: "I do: what does the sign 'Bring a spade' tell me about Ms Okoro's plan?",
          steps: ["Clue: she asks people to bring a spade.", "What I know: a spade is for digging.", "Inference: she wanted everyone to help build the garden, not only visit it."],
          answer: "She wanted the neighbours to work on the garden together",
        },
        {
          problem: "I do: sum up the first two sentences of the passage in under fifteen words.",
          steps: ["Who: the neighbours and Ms Okoro. What: a bare block, then a sign.", "I leave out details like the street name.", "I write it in my own words."],
          answer: "The neighbours were strangers until Ms Okoro asked them to make a garden.",
        },
      ],
    },
    guided: {
      title: "We do: clue + what I know",
      steps: ["Read the passage together.", "For each question, find the clue first, then agree on the inference."],
      items: [
        q("'At first only two families came.' What do the words 'at first' tell us about later?", "More families came later"),
        q("What can you infer from 'By spring there were beds of tomatoes, beans and herbs'?", "People had worked on the garden over the cooler months, and it was growing well"),
        q("Why might the neighbours swap recipes as well as seeds?", "They were cooking what they grew, and they were becoming friends"),
        q("Write a title for the text that sums it up.", "For example: Neighbours Grow Together"),
      ],
    },
    independent: {
      title: "You do: read and infer",
      steps: ["Reread the passage.", "Answer each question and name the clue you used."],
      items: [
        q("Find two words that show the block was not used before.", "empty, bare"),
        q("What kind of person is Ms Okoro? Give a clue.", "For example: generous or friendly; she invites everyone and the gate is never locked"),
        q("Why do you think only two families came at first?", "For example: people were shy or busy, or did not think it would work"),
        q("What does 'over the fence' suggest about where the neighbours live?", "They live right next to each other"),
        q("Put these in order: swapping seeds; the sign goes up; beds of tomatoes; the block is bare.", "the block is bare, the sign goes up, beds of tomatoes, swapping seeds"),
        q("Write a one-sentence summary that says who, what and how things changed.", "For example: Ms Okoro started a garden on an empty block, and it brought her neighbours together."),
        q("Which would you leave out of a summary: the list of vegetables, or that the neighbours became friends?", "The list of vegetables: it is a small detail"),
        q("What might happen next on Wattle Street? Use a clue.", "For example: a street party, because the neighbours are now friends"),
      ],
    },
    fastFinisher: {
      title: "Another point of view",
      steps: ["Retell the story as one of the first two families, in four or five sentences.", "Include one thing you inferred that the text does not say."],
    },
    support:
      "Use a three-column table: clue, what I know, inference. Highlight the clue in the passage before the student writes. For summaries, give the frame 'At first … Then … In the end …' and limit it to one sentence per part.",
    resources: ["The Year 5 reading passage", "Clue, what I know, inference table", "Highlighters"],
    passageStep: YEAR_5_PASSAGE,
    minutes: MINUTES,
  },

  "EN-DEVICE-5A": {
    version: 1,
    objective: "I can recognise similes, metaphors and personification and explain why an author uses them.",
    successCriteria: [
      "I can tell a simile from a metaphor.",
      "I can spot when a thing is given human actions or feelings.",
      "I can explain the picture or feeling the words create.",
    ],
    vocabulary: [
      { word: "figurative language", meaning: "words that mean more than what they literally say, to create a picture" },
      { word: "simile", meaning: "a comparison using like or as: as brave as a lion" },
      { word: "metaphor", meaning: "saying one thing is another: the road was a ribbon" },
      { word: "personification", meaning: "giving human actions or feelings to something that is not human" },
    ],
    warmUp: {
      title: "Inferring",
      steps: ["Revise the last lesson: clue + what I know = inference.", "Read each sentence; students write what they infer."],
      items: [
        q("'Kai's knees shook as he walked on stage.' How did Kai feel?", "Nervous"),
        q("'The fridge was empty and the shops were shut.' What might happen?", "The family may have to wait until morning or find food somewhere else"),
      ],
    },
    teach: {
      explain:
        "Figurative language says something that is not literally true, to give the reader a picture or a feeling. A simile compares two things using like or as: 'as cold as ice'. A metaphor says one thing is another: 'the playground was a battlefield'. Personification gives human actions or feelings to an animal, an object or nature: 'the old house sighed'. To explain one, ask: what two things are being compared, and what do they have in common? What feeling does it give me? Authors use these to show rather than tell.",
      workedExamples: [
        {
          problem: "I do: name the device in 'The thunder grumbled overhead' and explain it.",
          steps: ["Can thunder really grumble? No, people grumble.", "So it is personification.", "It makes the thunder sound like a cranky person, low and annoyed."],
          answer: "Personification: the thunder sounds like a grumpy person",
        },
        {
          problem: "I do: explain the simile 'The road was as straight as a ruler.'",
          steps: ["It uses 'as', so it is a simile.", "The road is compared with a ruler.", "What they share: a ruler has no bends."],
          answer: "The road had no bends at all",
        },
        {
          problem: "I do: explain the metaphor 'After a day in the sun, the car was an oven.'",
          steps: ["It says the car IS an oven, so it is a metaphor.", "What they share: an oven is very hot inside."],
          answer: "The car was extremely hot inside",
        },
      ],
    },
    guided: {
      title: "We do: name it and explain it",
      steps: ["Read each line together.", "Decide: simile, metaphor or personification? Then say what it shows."],
      items: [
        q("Name the device: The old gate groaned when we pushed it.", "Personification: a gate cannot groan"),
        q("Name the device: Her voice was like honey.", "Simile: it uses like"),
        q("What does 'Dad is a night owl' mean?", "He stays up late (a metaphor)"),
        q("Finish the simile: The bushfire smoke was as thick as …", "For example: a woollen blanket"),
      ],
    },
    independent: {
      title: "You do: spot and write",
      steps: ["Name each device and explain it.", "Then write your own."],
      items: [
        q("Name the device: The waves were wild horses.", "Metaphor"),
        q("Name the device: The stars winked at us.", "Personification"),
        q("Name the device: He ran like the wind.", "Simile"),
        q("What does 'the waves were wild horses' suggest about the waves?", "They were strong, fast and hard to control"),
        q("Write a simile about a hot day in January.", "For example: The footpath was as hot as a frying pan."),
        q("Write a sentence that uses personification about rain on a tin roof.", "For example: The rain drummed its fingers on the tin roof."),
        q("Turn this into a metaphor: The garden on Wattle Street brought people together.", "For example: The garden was the heart of Wattle Street."),
        q("Why might an author write 'the gate stood open like a welcome' instead of 'the gate was open'?", "It shows the garden was friendly and welcoming, not only unlocked"),
      ],
    },
    fastFinisher: {
      title: "Garden poem",
      steps: ["Write a four-line poem about the Wattle Street garden.", "Use one simile, one metaphor and one personification, and label them."],
    },
    support:
      "Sort cards into three columns. Simile: look for like or as. Metaphor: it says one thing IS another. Personification: ask 'can that thing really do that?' Explain one example together before the student tries one alone.",
    resources: ["The Year 5 reading passage", "Figurative language sorting cards", "Mini whiteboards and markers"],
    passageStep: YEAR_5_PASSAGE,
    minutes: MINUTES,
  },
};
