// @featuretrace:lesson-plans — Year 3 English lesson plans (LP-8), one per Skill Map step, written for AetherLearn.
// Layer: domain
// Data flow: ENGLISH_3_PLANS → PLATFORM_PLANS → lessonPlanOf (platform lessons), seed contentData (global)
// Related: lib/curriculum/plans/index.ts
//          lib/curriculum/english.ts
// Tests: tests/api/lesson-plan-content.test.ts
//
// I do, we do, you do: the tutor models in "teach", the group practises together in "guided", each student works alone in
// "independent". Four plans read the Year 3 passage (wombats, EN-COMP-3A). Prompts never repeat a Quick Check question.
// Not yet reviewed by a teacher (see tasks/archive/lessons/LP-8-content-year-3.md).
import type { LessonPlan, PracticeItem } from "../lesson-plan";

const q = (prompt: string, answer: string): PracticeItem => ({ prompt, answer });
/** 45-minute Year 3 lesson. */
const MINUTES = { warmUp: 5, teach: 12, guided: 10, independent: 13, check: 5 };
/** The Year 3 reading passage lives on this step (lib/curriculum/english.ts). */
const YEAR_3_PASSAGE = "EN-COMP-3A";

export const ENGLISH_3_PLANS: Record<string, LessonPlan> = {
  "EN-SPELL-3A": {
    version: 1,
    objective: "I can spell longer words by building them from a base word, a prefix and a suffix.",
    successCriteria: [
      "I can find the base word inside a longer word.",
      "I know when to change y to i, drop the e or double the last letter before a suffix.",
      "I can choose the right word from words that sound the same.",
    ],
    vocabulary: [
      { word: "base word", meaning: "the main word before anything is added, like 'play' in 'replaying'" },
      { word: "prefix", meaning: "letters added to the start of a word that change its meaning, like un- or re-" },
      { word: "suffix", meaning: "letters added to the end of a word, like -ing, -ful or -ness" },
      { word: "homophone", meaning: "a word that sounds the same as another but is spelt differently, like their and there" },
    ],
    warmUp: {
      title: "Prefixes and suffixes",
      steps: ["Revise Year 2: add un-, re-, -ed and -ing to simple words.", "Students write each new word on their whiteboard and read it aloud."],
      items: [q("Add un- to 'lock'.", "unlock"), q("Add -ing to 'jump'.", "jumping")],
    },
    teach: {
      explain:
        "Long words are often a base word with parts added. Find the base word first, then add the prefix at the start and the suffix at the end. Three rules help with suffixes. If a word ends in a consonant and y, change the y to i before most suffixes: carry, carried. If a word ends in a silent e, drop the e before a suffix that starts with a vowel: hope, hoping. If a short word has one short vowel and ends in one consonant, double that consonant: hop, hopping. Some words have patterns we just have to learn, like augh in daughter. Homophones sound the same, so we use the meaning of the sentence to choose.",
      workedExamples: [
        {
          problem: "I do: add -ful to 'beauty'.",
          steps: ["The base word is beauty. It ends in a consonant and y.", "I change the y to i, then add -ful."],
          answer: "beautiful",
        },
        {
          problem: "I do: add -ing to 'hope', then to 'hop'.",
          steps: ["Hope ends in a silent e, and -ing starts with a vowel, so I drop the e: hoping.", "Hop has one short vowel and ends in one consonant, so I double the p: hopping."],
          answer: "hoping; hopping",
        },
        {
          problem: "I do: choose there, their or they're: '___ bikes are by the gate.'",
          steps: ["The bikes belong to some people.", "Their is the word that shows belonging."],
          answer: "Their bikes are by the gate.",
        },
      ],
    },
    guided: {
      title: "We do: build the word",
      steps: ["Write the base word, then add the part together.", "Say which rule we used, if any."],
      items: [
        q("Add -ly to 'happy'.", "happily (y changes to i)"),
        q("Add -ed to 'stop'.", "stopped (double the p)"),
        q("Add re- and -ed to 'paint'.", "repainted"),
        q("Add -ing to 'smile'.", "smiling (drop the e)"),
      ],
    },
    independent: {
      title: "You do",
      steps: ["Write each word in your book.", "Underline the base word in each answer."],
      items: [
        q("Add -es to 'lunch'.", "lunches"),
        q("Write the plural of 'pony'.", "ponies (y changes to i, then add es)"),
        q("Add -ing to 'make'.", "making"),
        q("Add -er to 'big'.", "bigger"),
        q("Take the prefix off 'disagree'. What is the base word?", "agree"),
        q("Choose to, too or two: 'Can I come ___?'", "too (it means also)"),
        q("Which letters make the 'or' sound in 'daughter'?", "augh"),
        q("Fix the spelling: 'We were all tierd after the swimming carnival.'", "tired"),
      ],
    },
    fastFinisher: {
      title: "Word builder",
      steps: ["Start with the base word 'play'.", "Make as many new words as you can with prefixes and suffixes, for example replay or playful."],
    },
    support:
      "Write the base word on one card and each prefix or suffix on its own card, so the student can slide the parts together. Keep a small rule chart on the table (y to i, drop the e, double the letter) and ask which rule fits before writing.",
    resources: ["Word cards for base words, prefixes and suffixes", "A spelling rule chart", "Mini whiteboards and markers"],
    minutes: MINUTES,
  },

  "EN-GRAM-3A": {
    version: 1,
    objective: "I can find verbs, say what kind they are, and keep my sentences in the same tense.",
    successCriteria: [
      "I can find the verb in a sentence.",
      "I can say if a verb is doing, saying, thinking, feeling or relating.",
      "I can keep the past, present or future tense the same through my writing.",
    ],
    vocabulary: [
      { word: "verb", meaning: "a word that tells what is happening, being said, thought or felt" },
      { word: "tense", meaning: "when something happens: past, present or future" },
      { word: "subject", meaning: "who or what the sentence is about" },
    ],
    warmUp: {
      title: "Join it",
      steps: ["Revise Year 2: join two ideas with a conjunction.", "Students say the joined sentence aloud, then write one."],
      items: [
        q("Join with 'because': I wore a hat. It was sunny.", "I wore a hat because it was sunny."),
        q("Join with 'but': The beach was cold. We swam.", "The beach was cold but we swam."),
      ],
    },
    teach: {
      explain:
        "Every sentence needs a verb. Some verbs are doing verbs (dig, run), some are saying verbs (whisper, shout), some are thinking or feeling verbs (wonder, love) and some are relating verbs that link the subject to more information (is, are, has). Verbs also tell us when something happens. Past tense often ends in -ed (walked), but some verbs change (dig, dug). Future tense uses will (will dig). Once we choose a tense, we keep it the same unless the time changes. The verb must also agree with the subject: one wombat digs, two wombats dig.",
      workedExamples: [
        {
          problem: "I do: find the verb in 'During the day, wombats sleep in their burrows.'",
          steps: ["I ask: what are the wombats doing?", "They sleep. That is the verb."],
          answer: "sleep (a doing verb)",
        },
        {
          problem: "I do: sort the verbs whispered, thought, is and ran.",
          steps: ["Whispered is how someone says something.", "Thought happens in your head.", "Is links a subject to more information.", "Ran is an action."],
          answer: "saying: whispered; thinking: thought; relating: is; doing: ran",
        },
        {
          problem: "I do: fix the tense in 'Yesterday we walk to the park and played cricket.'",
          steps: ["Yesterday tells me it is the past.", "Played is past, but walk is present.", "I change walk to walked."],
          answer: "Yesterday we walked to the park and played cricket.",
        },
      ],
    },
    guided: {
      title: "We do: verb hunt in the wombat text",
      steps: ["Read the wombat text together.", "Highlight every verb, then answer each question together."],
      items: [
        q("Find the verb in 'They come out at night.'", "come (out)"),
        q("Change to the past tense: 'Wombats dig long burrows.'", "Wombats dug long burrows."),
        q("Choose: 'The wombat (dig / digs) a burrow.'", "digs (one wombat)"),
        q("What kind of verb is 'are' in 'Wombats are strong'?", "a relating verb"),
      ],
    },
    independent: {
      title: "You do",
      steps: ["Answer each one in your book.", "Read your sentences aloud quietly to check the tense."],
      items: [
        q("Find the verb: 'The kookaburra laughed from the gum tree.'", "laughed"),
        q("Is 'believe' a doing, saying or thinking verb?", "thinking"),
        q("Is 'shouted' a doing, saying or thinking verb?", "saying"),
        q("Change to the future tense: 'We swam at the beach.'", "We will swim at the beach."),
        q("Change to the past tense: 'Mum drives to work.'", "Mum drove to work."),
        q("Fix the tense: 'Last week Sam goes to the zoo and saw a wombat.'", "Last week Sam went to the zoo and saw a wombat."),
        q("Choose: 'The children (was / were) late.'", "were (more than one child)"),
        q("Write a sentence about a wombat with a doing verb in the past tense.", "any correct sentence, for example 'The wombat dug a deep burrow.'"),
      ],
    },
    fastFinisher: {
      title: "Long ago",
      steps: ["Rewrite the wombat text in the past tense, starting 'Long ago, wombats …'.", "Circle each verb you changed."],
    },
    support:
      "Act the doing verbs out: if you can do it, it is a doing verb. For tense, put three cards on the table (yesterday, today, tomorrow) and have the student point to one before choosing the verb.",
    resources: ["The Year 3 reading passage (wombats), one copy each", "Highlighters", "Yesterday, today and tomorrow cards", "Mini whiteboards and markers"],
    passageStep: YEAR_3_PASSAGE,
    minutes: MINUTES,
  },

  "EN-PUNC-3A": {
    version: 1,
    objective: "I can use apostrophes for short forms and to show who owns something.",
    successCriteria: [
      "I can put the apostrophe where letters are missing in a contraction.",
      "I can add 's to show one owner.",
      "I can add an apostrophe after the s for more than one owner.",
    ],
    vocabulary: [
      { word: "apostrophe", meaning: "a raised comma (') that shows missing letters or ownership" },
      { word: "contraction", meaning: "two words shortened into one, like can't for cannot" },
      { word: "possession", meaning: "owning or having something" },
    ],
    warmUp: {
      title: "Commas and capitals",
      steps: ["Revise Year 2: commas in a list and capitals for names.", "Students fix each sentence on their whiteboard."],
      items: [
        q("Add commas: 'We packed apples pears and grapes.'", "We packed apples, pears and grapes."),
        q("Add capitals: 'tom lives in perth.'", "Tom lives in Perth."),
      ],
    },
    teach: {
      explain:
        "An apostrophe has two jobs. First, it shows where letters are missing when we join two words into a contraction: I am becomes I'm, and the apostrophe sits where the a was. Second, it shows that something belongs to someone. For one owner, add 's: the dog's ball. For more than one owner when the word already ends in s, add only the apostrophe after the s: the girls' bags. Be careful with its and it's: it's always means it is or it has.",
      workedExamples: [
        {
          problem: "I do: shorten 'I am'.",
          steps: ["I join the words and leave out the a.", "The apostrophe goes where the a was."],
          answer: "I'm",
        },
        {
          problem: "I do: show that the ball belongs to the dog.",
          steps: ["There is one owner, the dog.", "I write dog, then 's, then the thing it owns."],
          answer: "the dog's ball",
        },
        {
          problem: "I do: show that the bags belong to the girls.",
          steps: ["There is more than one girl, and girls already ends in s.", "I add only an apostrophe after the s."],
          answer: "the girls' bags",
        },
      ],
    },
    guided: {
      title: "We do: apostrophe jobs",
      steps: ["Write each answer together on whiteboards.", "Say which job the apostrophe is doing: missing letters or owner."],
      items: [
        q("Shorten 'they are'.", "they're (missing letter: a)"),
        q("Shorten 'it is'.", "it's (missing letter: i)"),
        q("Write 'the tail of the kangaroo' with an apostrophe.", "the kangaroo's tail"),
        q("Write 'the toys of the puppies' with an apostrophe.", "the puppies' toys"),
      ],
    },
    independent: {
      title: "You do",
      steps: ["Write each answer in your book.", "Check: is it missing letters or an owner?"],
      items: [
        q("Shorten 'you will'.", "you'll"),
        q("Shorten 'did not'.", "didn't"),
        q("Shorten 'we have'.", "we've"),
        q("What two words make 'wouldn't'?", "would not"),
        q("Write 'the hat of my dad' with an apostrophe.", "my dad's hat"),
        q("Write 'the nest of the magpies' with an apostrophe.", "the magpies' nest"),
        q("Fix the sentence about one koala: 'The koalas ears are fluffy.'", "The koala's ears are fluffy."),
        q("Its or it's: '___ raining again today.'", "It's (it is)"),
      ],
    },
    fastFinisher: {
      title: "Note to a friend",
      steps: ["Write a short note to a friend about the weekend.", "Use three contractions and one apostrophe that shows an owner."],
    },
    support:
      "Write the two full words on a strip of paper, cut out the missing letters and glue the apostrophe in their place, so the student sees what it stands for. For owners, ask 'whose is it?' and point to the owner word before adding 's.",
    resources: ["Paper strips, scissors and glue", "Apostrophe cards", "Mini whiteboards and markers"],
    minutes: MINUTES,
  },

  "EN-VOCAB-3A": {
    version: 1,
    objective: "I can use topic words and work out which meaning a word has from the sentence.",
    successCriteria: [
      "I can find words that belong to a topic.",
      "I can use the rest of the sentence to choose a word's meaning.",
      "I can use a word with two meanings in two sentences.",
    ],
    vocabulary: [
      { word: "topic word", meaning: "a word that belongs with a subject, like burrow for animals' homes" },
      { word: "meaning", meaning: "what a word tells us" },
      { word: "context", meaning: "the words around a word that help us understand it" },
    ],
    warmUp: {
      title: "Better words",
      steps: ["Revise Year 2: choose a more exact word.", "Students suggest words; the group picks the best one for the sentence."],
      items: [
        q("Give a better word than 'big' for a mountain.", "for example huge, towering or enormous"),
        q("Give a better word than 'said' for a very quiet voice.", "whispered or murmured"),
      ],
    },
    teach: {
      explain:
        "Every topic has its own words. A text about wombats uses words like burrow, claws and roots; a text about the ocean uses words like reef and tide. Learning the topic words helps us read and write about the topic. Some words have more than one meaning, like trunk or light. To choose the right meaning, read the whole sentence and ask which meaning makes sense there. That is called using the context.",
      workedExamples: [
        {
          problem: "I do: find the topic words in the wombat text.",
          steps: ["I read the text and look for words about how wombats live.", "I find burrows, claws, dig, grasses and roots."],
          answer: "burrows, claws, dig, grasses and roots",
        },
        {
          problem: "I do: what does 'feed' mean in 'They come out at night to feed on grasses and roots'?",
          steps: ["Feed can mean give food to someone, or eat.", "The wombats are eating grasses and roots themselves."],
          answer: "to eat",
        },
        {
          problem: "I do: say the meaning of 'light' in 'The box is light' and in 'Turn on the light'.",
          steps: ["In the first sentence, light describes the box, so it means not heavy.", "In the second, we turn it on, so it is a lamp that helps us see."],
          answer: "not heavy; a lamp that helps us see",
        },
      ],
    },
    guided: {
      title: "We do: meanings from the sentence",
      steps: ["Read each sentence aloud together.", "Talk about the clue words that tell us the meaning."],
      items: [
        q("What does 'fast' mean in 'A wombat can move surprisingly fast'?", "quickly"),
        q("Which word in the wombat text names an animal's home under the ground?", "burrow"),
        q("What does 'park' mean in 'Dad will park the car' and in 'We played at the park'?", "to stop and leave a car; a green place to play"),
        q("Sort into a beach topic and a space topic: tide, planet, rocket, shell.", "beach: tide, shell; space: planet, rocket"),
      ],
    },
    independent: {
      title: "You do",
      steps: ["Answer each one in your book.", "Underline the clue words that helped you."],
      items: [
        q("What does 'trunk' mean in 'The elephant lifted its trunk'?", "an elephant's long nose"),
        q("What does 'trunk' mean in 'We sat on a fallen tree trunk'?", "the thick main stem of a tree"),
        q("What does 'match' mean in 'Our netball match starts at nine'?", "a game"),
        q("What does 'wave' mean in 'Wave goodbye to Nan'?", "move your hand to say goodbye"),
        q("Which word fits a text about the ocean: reef, desk or bicycle?", "reef"),
        q("Write three topic words for a text about bushfires.", "for example smoke, firefighter, evacuate"),
        q("Find a word in the wombat text that means 'holes dug in the ground to live in'.", "burrows"),
        q("Use 'bank' in two sentences with two different meanings.", "for example 'I put money in the bank.' and 'We fished from the river bank.'"),
      ],
    },
    fastFinisher: {
      title: "Double meanings",
      steps: ["Choose a word with two meanings: bat, ring, fly or spring.", "Draw a small picture for each meaning and write a sentence under each."],
    },
    support:
      "Give two picture cards for the two meanings of a word. Read the sentence aloud and ask the student to point to the picture that fits. Then ask which words in the sentence told them.",
    resources: ["The Year 3 reading passage (wombats), one copy each", "Picture cards for words with two meanings", "Mini whiteboards and markers"],
    passageStep: YEAR_3_PASSAGE,
    minutes: MINUTES,
  },

  "EN-COMP-3A": {
    version: 1,
    objective: "I can find the main idea of a text and the details that support it.",
    successCriteria: [
      "I can say what most of the sentences are about.",
      "I can find details that tell more about the main idea.",
      "I can write the main idea in my own words.",
    ],
    vocabulary: [
      { word: "main idea", meaning: "what the whole text is mostly about" },
      { word: "detail", meaning: "a small piece of information that tells more about the main idea" },
      { word: "burrow", meaning: "a hole or tunnel an animal digs to live in" },
    ],
    warmUp: {
      title: "Reading the clues",
      steps: ["Revise Year 2: use clues to work out what is not said.", "Read each mini story aloud; students explain their clue."],
      items: [
        q("Mia grabbed her umbrella and raincoat. What is the weather like?", "rainy: she needs an umbrella and raincoat"),
        q("Jack's lip shook and he looked at the floor. How does he feel?", "sad or upset"),
      ],
    },
    teach: {
      explain:
        "The main idea is what the whole text is mostly about. To find it, ask: what are most of the sentences telling me about? The first sentence often gives a clue. Details are the smaller facts that tell more about the main idea: where, when, how or why. Good readers check each detail against the main idea, and can say the main idea in one sentence of their own.",
      workedExamples: [
        {
          problem: "I do: read the wombat text. What are most of the sentences about?",
          steps: ["Sentence 1 says what wombats are and where they live.", "The next sentences tell how they dig, sleep and feed.", "So the text is mostly about how wombats live."],
          answer: "Main idea: wombats are strong diggers that live in burrows and feed at night.",
        },
        {
          problem: "I do: find a detail that tells why wombats sleep in their burrows during the day.",
          steps: ["I look for a sentence with 'day' in it.", "It says they sleep 'away from the heat'."],
          answer: "away from the heat: the burrow keeps them cool",
        },
        {
          problem: "I do: write the main idea in one sentence of my own.",
          steps: ["I use my own words, not a sentence copied from the text.", "I include the most important facts only."],
          answer: "Wombats are strong Australian animals that dig burrows, sleep in them by day and eat at night.",
        },
      ],
    },
    guided: {
      title: "We do: details that support",
      steps: ["Read the wombat text together.", "For each question, find and highlight the sentence that tells you."],
      items: [
        q("Which sentence tells us what wombats eat?", "They come out at night to feed on grasses and roots."),
        q("What do wombats use to dig?", "their strong claws"),
        q("Give one detail that shows wombats are strong.", "they dig long burrows with their strong claws"),
        q("Which is a better title: 'Life of a Wombat' or 'Australian Birds'? Why?", "Life of a Wombat: every sentence is about wombats"),
      ],
    },
    independent: {
      title: "You do",
      steps: ["Read the wombat text again on your own.", "Answer each question. Highlight the sentence that tells you."],
      items: [
        q("Where do wombats live? Give two answers from the text.", "in Australia; in burrows under the ground"),
        q("Which word in the text describes a wombat's legs?", "short-legged"),
        q("Why do wombats stay in their burrows in the day?", "to keep away from the heat"),
        q("Which detail tells you wombats are not always slow?", "A wombat can move surprisingly fast when it needs to."),
        q("Write the main idea in your own words.", "for example: Wombats dig burrows, sleep in them by day and come out at night to eat."),
        q("List three details that support the main idea.", "any three: strong claws for digging; long burrows; sleep by day; feed at night on grasses and roots"),
        q("Is this a detail from the text: 'Wombats eat insects'? Yes or no?", "No: the text says grasses and roots"),
        q("Which sentence could you leave out and still keep the main idea?", "A wombat can move surprisingly fast when it needs to."),
      ],
    },
    fastFinisher: {
      title: "One more detail",
      steps: ["Write one more question a reader might ask about wombats.", "Say where you could find the answer, for example a library book or a zoo website."],
    },
    support:
      "Read the text aloud together first. Give the student two colours: one to underline the main idea words in sentence 1, and one to underline each detail. Ask 'does this tell more about how wombats live?' for each sentence.",
    resources: ["The Year 3 reading passage (wombats), one copy each", "Two colours of highlighter", "Mini whiteboards and markers"],
    passageStep: YEAR_3_PASSAGE,
    minutes: MINUTES,
  },

  "EN-TEXT-3A": {
    version: 1,
    objective: "I can say why a text was written, who it is for, and how its paragraphs group ideas.",
    successCriteria: [
      "I can tell if a text is written to entertain, inform or persuade.",
      "I can say who a text is written for.",
      "I know each paragraph holds one group of ideas.",
    ],
    vocabulary: [
      { word: "purpose", meaning: "the reason a text was written" },
      { word: "audience", meaning: "the people a text is written for" },
      { word: "persuade", meaning: "try to make someone think or do something" },
      { word: "paragraph", meaning: "a group of sentences about one idea" },
    ],
    warmUp: {
      title: "Main idea check",
      steps: ["Revise last lesson: say the main idea of the wombat text in one sentence.", "Ask for one supporting detail."],
      items: [
        q("Say the main idea of the wombat text in one sentence.", "for example: Wombats dig burrows, sleep by day and feed at night."),
        q("Give one detail about where wombats sleep.", "in their burrows during the day"),
      ],
    },
    teach: {
      explain:
        "Writers always have a purpose. A text that tells a story is written to entertain. A text that gives facts, like the wombat text, is written to inform. A text that tries to make you think or do something is written to persuade, and often uses words like should, must and best. Writers also think about their audience: a picture book is written for young children, a recipe for people who cook. Longer texts are split into paragraphs. Each paragraph holds one idea or one stage, and a new paragraph starts on a new line when the idea, time or place changes.",
      workedExamples: [
        {
          problem: "I do: why was the wombat text written, and who is it for?",
          steps: ["It gives facts about wombats and tells no story.", "It uses simple words, so it suits young readers."],
          answer: "to inform; readers who want to learn about wombats, such as primary students",
        },
        {
          problem: "I do: what is the purpose of 'Once upon a time, a grumpy wombat lost his favourite hat'?",
          steps: ["'Once upon a time' starts a story.", "A grumpy wombat with a hat is made up and fun."],
          answer: "to entertain",
        },
        {
          problem: "I do: what is the purpose of 'Wombat crossings save lives. Drivers must slow down at night!'?",
          steps: ["The word 'must' tells the reader what to do.", "It wants drivers to change what they do."],
          answer: "to persuade",
        },
      ],
    },
    guided: {
      title: "We do: purpose and audience",
      steps: ["Read each text type together.", "Decide the purpose and audience, and point to the words that told us."],
      items: [
        q("A recipe for damper: what is its purpose and audience?", "to inform, by telling how to make it; people who want to cook damper"),
        q("A sign says 'Our school needs more shade trees!' What is its purpose?", "to persuade"),
        q("A joke book for kids: what is its purpose and audience?", "to entertain; children"),
        q("A wombat report has one paragraph on homes and one on food. Which paragraph gets 'They eat roots'?", "the food paragraph"),
      ],
    },
    independent: {
      title: "You do",
      steps: ["Answer each one in your book.", "Give a reason for each answer."],
      items: [
        q("A TV advertisement for sunscreen: what is its purpose?", "to persuade people to buy and use it"),
        q("A web page on how koalas care for their joeys: what is its purpose?", "to inform"),
        q("A bedtime story about a brave echidna: what is its purpose?", "to entertain"),
        q("Who is the school newsletter about the fete written for?", "families and students at the school"),
        q("Find the persuasive word: 'Everyone must recycle their cans.'", "must"),
        q("Why might a writer add a photo to the wombat text?", "to show readers what a wombat looks like"),
        q("A report has paragraphs on what wombats look like and where they live. Write a heading for a third paragraph.", "for example 'What wombats eat'"),
        q("In a story, what might make a writer start a new paragraph?", "a new time, a new place, a new idea or a new speaker"),
      ],
    },
    fastFinisher: {
      title: "Change the purpose",
      steps: ["Take one fact from the wombat text.", "Rewrite it to persuade, starting 'You should …', then to entertain, starting 'Once …'."],
    },
    support:
      "Give three cards: entertain (a smiley face), inform (a book) and persuade (a pointing hand). Read each text aloud and let the student hold up a card, then ask which words made them choose it.",
    resources: ["The Year 3 reading passage (wombats), one copy each", "Purpose cards: entertain, inform, persuade", "Short sample texts (a recipe, an ad, a story opening)", "Mini whiteboards and markers"],
    passageStep: YEAR_3_PASSAGE,
    minutes: MINUTES,
  },
};
