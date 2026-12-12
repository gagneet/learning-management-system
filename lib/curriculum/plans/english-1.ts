// @featuretrace:lesson-plans — Year 1 English lesson plans (LP-6), one per Skill Map step, written for AetherLearn.
// Layer: domain
// Data flow: ENGLISH_1_PLANS → PLATFORM_PLANS → lessonPlanOf (platform lessons), seed contentData (global)
// Related: lib/curriculum/plans/index.ts
//          lib/curriculum/english.ts
// Tests: tests/api/lesson-plan-content.test.ts
//
// I do, we do, you do: the tutor models in "teach", the group practises together in "guided", each student works alone in
// "independent". Three plans read the Year 1 passage ("Tess had a tiny seed", EN-COMP-1A). Prompts never repeat a Quick
// Check question. Not yet reviewed by a teacher (see tasks/archive/lessons/LP-6-content-year-1.md).
import type { LessonPlan, PracticeItem } from "../lesson-plan";

const q = (prompt: string, answer: string): PracticeItem => ({ prompt, answer });
/** 30-minute Year 1 lesson. */
const MINUTES = { warmUp: 5, teach: 8, guided: 6, independent: 8, check: 3 };
/** The Year 1 reading passage lives on this step (lib/curriculum/english.ts). */
const YEAR_1_PASSAGE = "EN-COMP-1A";

export const ENGLISH_1_PLANS: Record<string, LessonPlan> = {
  "EN-PHON-1A": {
    version: 1,
    objective: "I can read and write words with two letters that make one sound, and with blends.",
    successCriteria: ["I can hear sh, ch, th and ck as one sound.", "I can hear both sounds in a blend like st or fl.", "I can tap the sounds before I write a word."],
    vocabulary: [
      { word: "sound", meaning: "what we hear when we say part of a word" },
      { word: "digraph", meaning: "two letters that make one sound, like sh" },
      { word: "blend", meaning: "two sounds said quickly together, like s-t in stop" },
    ],
    warmUp: {
      title: "Blend it",
      steps: [
        "Revise blending from Foundation: say the sounds d – o – g. Students say the word.",
        "Do three more: s – i – t, m – a – p, c – u – p. Students tap one finger for each sound.",
      ],
      items: [q("Blend: p – i – g", "pig"), q("Blend: h – o – t", "hot")],
    },
    teach: {
      explain:
        "Sometimes two letters work together to make one sound. We call them a digraph: sh, ch, th and ck. In a blend, like st or fl, we still hear both sounds, just said quickly. To read a word, say each sound, then push the sounds together. To write a word, tap the sounds first.",
      workedExamples: [
        {
          problem: "I do: read the word 'shop'.",
          steps: ["I point to s and h. Together they say sh.", "I say the sounds: sh – o – p.", "I push them together: shop."],
          answer: "shop: 3 sounds, sh – o – p",
        },
        {
          problem: "I do: read the word 'frog'.",
          steps: ["f and r are a blend. I can hear both sounds.", "I say the sounds: f – r – o – g.", "I push them together: frog."],
          answer: "frog: 4 sounds, f – r – o – g",
        },
        {
          problem: "I do: write the word 'chest'.",
          steps: ["I say it slowly and tap: ch – e – s – t.", "ch is one sound, written with two letters.", "s and t at the end are a blend."],
          answer: "chest: 4 sounds, 5 letters",
        },
      ],
    },
    guided: {
      title: "We do: whiteboards",
      steps: ["Say each word. Tap the sounds together.", "Everyone writes the word, then holds up their board."],
      items: [
        q("Write the word 'thin'.", "thin (th – i – n)"),
        q("Which two letters start the word 'chip'?", "ch"),
        q("Read 'spot'. How many sounds?", "4: s – p – o – t"),
        q("Write the word 'duck'.", "duck (ck makes one sound)"),
      ],
    },
    independent: {
      title: "You do",
      steps: ["Read each word aloud quietly.", "Answer each one on your sheet."],
      items: [
        q("Circle the two letters that make one sound in 'fish'.", "sh"),
        q("Circle the two letters that make one sound in 'lunch'.", "ch"),
        q("Circle the blend at the start of 'black'.", "bl"),
        q("How many sounds are in 'flag'?", "4: f – l – a – g"),
        q("Write the word for this picture: a ship.", "ship"),
        q("Which word ends with a blend: 'hand' or 'hat'?", "hand (n – d)"),
        q("Put the sounds together: ch – o – p", "chop"),
        q("Put the sounds together: s – t – e – p", "step"),
      ],
    },
    fastFinisher: {
      title: "Word race",
      steps: ["Write as many words as you can that start with sh, ch or th.", "Use two of your words in one sentence."],
    },
    support:
      "Use magnetic letters or letter cards. Keep the two letters of a digraph stuck together on one card, so the student sees one sound. Tap one finger for each sound before writing.",
    resources: ["Magnetic letters or letter cards", "Picture cards (ship, frog, chick, duck)", "Mini whiteboards and markers"],
    minutes: MINUTES,
  },

  "EN-SPELL-1A": {
    version: 1,
    objective: "I can spell words by breaking them into beats.",
    successCriteria: ["I can clap the beats in a word.", "I can spell one beat at a time.", "I can remember the tricky part of a word we see often."],
    vocabulary: [
      { word: "beat", meaning: "one part of a word we can clap; also called a syllable" },
      { word: "vowel", meaning: "a, e, i, o or u; every beat has a vowel sound" },
      { word: "tricky part", meaning: "the part of a word that is not spelt the way it sounds" },
    ],
    warmUp: {
      title: "Look, say, cover, write, check",
      steps: [
        "Revise four words we see all the time from Foundation: the, have, said, are.",
        "For each word: look at it, say it, cover it, write it, then check it.",
      ],
    },
    teach: {
      explain:
        "Long words are easier to spell when we break them into beats. Clap the beats, then spell one beat at a time. Every beat has a vowel sound. Some words we see often have a tricky part we just have to remember, like the e-y in 'they'.",
      workedExamples: [
        {
          problem: "I do: spell 'rabbit'.",
          steps: ["I clap the beats: rab – bit. That is 2 beats.", "I spell the first beat: r-a-b.", "I spell the second beat: b-i-t."],
          answer: "rabbit",
        },
        {
          problem: "I do: spell 'they'.",
          steps: ["I say it: th – ay.", "In this word, the ay sound is spelt e-y. That is the tricky part.", "Look, say, cover, write, check."],
          answer: "t-h-e-y",
        },
        {
          problem: "I do: spell 'sunset'.",
          steps: ["I clap: sun – set. 2 beats.", "Each beat is a small word I know: sun and set."],
          answer: "sunset",
        },
      ],
    },
    guided: {
      title: "We do: clap and spell",
      steps: ["Clap each word together.", "Draw a line for each beat, then spell each beat on its line."],
      items: [
        q("Clap 'picnic'. How many beats?", "2: pic – nic"),
        q("Spell 'kitten'.", "kit – ten: k-i-t-t-e-n"),
        q("Spell 'went'.", "w-e-n-t"),
        q("What is the tricky part of 'said'?", "ai, which sounds like e"),
      ],
    },
    independent: {
      title: "You do",
      steps: ["The tutor reads each word. Clap it, then spell it."],
      items: [
        q("Spell 'sunhat'.", "sun – hat: sunhat"),
        q("Spell 'basket'.", "bas – ket: basket"),
        q("Spell 'when'.", "w-h-e-n"),
        q("Spell 'here'.", "h-e-r-e"),
        q("How many beats are in 'kangaroo'?", "3: kan – ga – roo"),
        q("How many beats are in 'cat'?", "1"),
        q("Spell 'magnet'.", "mag – net: magnet"),
        q("Spell 'little'.", "lit – tle: little"),
      ],
    },
    fastFinisher: {
      title: "Beach words",
      steps: ["Write three words with two beats about a day at the beach.", "Clap each one and check every beat has a vowel."],
    },
    support:
      "Say the word slowly with the student and draw one line for each beat. Spell one beat on each line. For tricky words, colour the tricky part and practise with look, say, cover, write, check.",
    resources: ["Mini whiteboards and markers", "Coloured pencils", "A word wall or high-frequency word cards"],
    minutes: MINUTES,
  },

  "EN-GRAM-1A": {
    version: 1,
    objective: "I can find naming words, doing words and describing words in a sentence.",
    successCriteria: ["I can find the naming word (noun).", "I can find the doing word (verb).", "I can find the describing word (adjective)."],
    vocabulary: [
      { word: "noun", meaning: "a naming word for a person, place or thing" },
      { word: "verb", meaning: "a doing word: what someone does" },
      { word: "adjective", meaning: "a describing word: what something is like" },
    ],
    warmUp: {
      title: "Is it a sentence?",
      steps: [
        "Revise from Foundation: a sentence tells who or what, and what happens.",
        "Say 'The dog ran.' and 'The dog.' Students show thumbs up for a whole sentence.",
      ],
    },
    teach: {
      explain:
        "Words have different jobs. A naming word, or noun, names a person, place or thing. A doing word, or verb, tells what someone or something does. A describing word, or adjective, tells what something is like. Ask: who or what? What do they do? What is it like?",
      workedExamples: [
        {
          problem: "I do: 'The happy dog barks.' Find the noun, the verb and the adjective.",
          steps: ["Who or what? The dog. 'Dog' is the naming word.", "What does the dog do? It barks. 'Barks' is the doing word.", "What is the dog like? Happy. 'Happy' is the describing word."],
          answer: "noun: dog; verb: barks; adjective: happy",
        },
        {
          problem: "I do, from our story: 'Tess had a tiny seed.'",
          steps: ["Who? Tess. What thing? A seed. Both are naming words.", "What did Tess do? She had a seed. 'Had' is the doing word.", "What was the seed like? Tiny."],
          answer: "nouns: Tess, seed; verb: had; adjective: tiny",
        },
      ],
    },
    guided: {
      title: "We do: the Tess story",
      steps: ["Read the story together.", "Find each word and hold up the right card: noun, verb or adjective."],
      items: [
        q("Find a naming word: 'She put it in a pot of soil.'", "pot or soil"),
        q("Find the doing word: 'Every day she gave it water.'", "gave"),
        q("Find the describing words: 'a green shoot' and 'a yellow flower'.", "green, yellow"),
        q("Find the doing word: 'Tess smiled at her flower.'", "smiled"),
      ],
    },
    independent: {
      title: "You do",
      steps: ["Read each one and write your answer."],
      items: [
        q("'The big kookaburra laughs.' Which word is the noun?", "kookaburra"),
        q("'The big kookaburra laughs.' Which word is the verb?", "laughs"),
        q("'The big kookaburra laughs.' Which word is the adjective?", "big"),
        q("Sort these words: run, bike, red.", "run: verb; bike: noun; red: adjective"),
        q("'Ben kicks the round ball.' Which word is the verb?", "kicks"),
        q("'Ben kicks the round ball.' Which word is the adjective?", "round"),
        q("Write a describing word for a koala.", "any adjective, for example sleepy, grey or soft"),
        q("Write a sentence with a noun, a verb and an adjective.", "any, for example: The fast horse runs."),
      ],
    },
    fastFinisher: {
      title: "Describe the flower",
      steps: ["Write a new sentence about Tess's flower with two describing words."],
    },
    support:
      "Use three coloured cards: blue for naming words, red for doing words, green for describing words. Act out the doing words (jump, run) and point to real things for the naming words.",
    resources: ["The Year 1 reading passage (Tess and the seed)", "Blue, red and green word cards", "Mini whiteboards and markers"],
    passageStep: YEAR_1_PASSAGE,
    minutes: MINUTES,
  },

  "EN-PUNC-1A": {
    version: 1,
    objective: "I can end a sentence with a full stop, a question mark or an exclamation mark.",
    successCriteria: ["I can tell if a sentence tells, asks or shows strong feeling.", "I can choose the right mark for the end.", "I start sentences and names with a capital letter."],
    vocabulary: [
      { word: "full stop", meaning: "the dot at the end of a telling sentence" },
      { word: "question mark", meaning: "the mark at the end of an asking sentence" },
      { word: "exclamation mark", meaning: "the mark for a sentence said with strong feeling" },
    ],
    warmUp: {
      title: "Capitals and full stops",
      steps: [
        "Revise from Foundation: a sentence starts with a capital letter and ends with a full stop.",
        "Write 'my dog is big' on the board. Students tell you what to fix.",
      ],
      items: [q("Fix it: my dog is big", "My dog is big.")],
    },
    teach: {
      explain:
        "A telling sentence ends with a full stop. An asking sentence, a question, ends with a question mark. A sentence said with strong feeling, or a warning, ends with an exclamation mark. Every sentence starts with a capital letter, and so do names of people and places, like Sam or Perth.",
      workedExamples: [
        {
          problem: "I do: 'What time is lunch'. Which mark goes at the end?",
          steps: ["I read it with my voice going up at the end.", "It asks something, so it is a question."],
          answer: "? (What time is lunch?)",
        },
        {
          problem: "I do: 'That wave is huge'. Which mark goes at the end?",
          steps: ["I read it in a surprised voice.", "It shows strong feeling."],
          answer: "! (That wave is huge!)",
        },
        {
          problem: "I do: fix 'the koala is asleep'.",
          steps: ["A sentence starts with a capital letter: The.", "It tells me something, so it ends with a full stop."],
          answer: "The koala is asleep.",
        },
      ],
    },
    guided: {
      title: "We do: show the mark",
      steps: ["Read each sentence aloud together with the right voice.", "Hold up a card: full stop, question mark or exclamation mark."],
      items: [
        q("Can we go to the park", "?"),
        q("Ouch, that hurts", "!"),
        q("Fix it: my cat is called milo", "My cat is called Milo."),
        q("Where do wombats live", "?"),
      ],
    },
    independent: {
      title: "You do",
      steps: ["Write each sentence with the right mark at the end.", "Fix the capital letters too."],
      items: [
        q("Is it raining", "Is it raining?"),
        q("I like swimming", "I like swimming."),
        q("Watch out for the bike", "Watch out for the bike!"),
        q("how old are you", "How old are you?"),
        q("we went to bondi beach", "We went to Bondi Beach."),
        q("What a great goal", "What a great goal!"),
        q("Who took my hat", "Who took my hat?"),
        q("Write your own question about a kangaroo.", "any question that starts with a capital letter and ends with a question mark"),
      ],
    },
    fastFinisher: {
      title: "Three kinds",
      steps: ["Write three sentences about your weekend: one that tells, one that asks and one with strong feeling."],
    },
    support:
      "Read each sentence aloud with the right voice: flat for telling, going up for asking, loud for strong feeling. The student holds up a card (. ? !) to match the voice before writing.",
    resources: ["Punctuation cards (. ? !)", "Sentence strips", "Mini whiteboards and markers"],
    minutes: MINUTES,
  },

  "EN-VOCAB-1A": {
    version: 1,
    objective: "I can make new words by adding -s, -ed and -ing to a base word.",
    successCriteria: ["I can find the base word.", "I know -s can mean more than one.", "I know -ed means it already happened and -ing means it is happening now."],
    vocabulary: [
      { word: "base word", meaning: "the word before anything is added" },
      { word: "ending", meaning: "letters added to the end of a word, like -ed" },
      { word: "word family", meaning: "words made from the same base word" },
    ],
    warmUp: {
      title: "Clap the beats",
      steps: ["Revise breaking words into beats: clap 'jumping', 'planted' and 'flowers'.", "Ask: which part is the ending?"],
    },
    teach: {
      explain:
        "A word family is a base word with different endings. Add -s to mean more than one. Add -ed when it already happened. Add -ing when it is happening now. To read a long word, find the base word first, then the ending.",
      workedExamples: [
        {
          problem: "I do: make the family for 'jump'.",
          steps: ["The base word is jump.", "Add -s: jumps. Add -ed: jumped (yesterday). Add -ing: jumping (now)."],
          answer: "jumps, jumped, jumping",
        },
        {
          problem: "I do, from our story: find the base word in 'opened'.",
          steps: ["I cover the ending -ed.", "I read what is left: open.", "-ed tells me the flower opened before now."],
          answer: "open + -ed",
        },
      ],
    },
    guided: {
      title: "We do: the Tess story",
      steps: ["Read the story together.", "Use the ending cards to build each word."],
      items: [
        q("What is the base word in 'smiled'?", "smile (it already ends in e, so we add only -d)"),
        q("Make 'seed' mean more than one.", "seeds"),
        q("Yesterday Tess ___ her plant. (water)", "watered"),
        q("Now Tess is ___ at her flower. (look)", "looking"),
      ],
    },
    independent: {
      title: "You do",
      steps: ["Write each answer. Find the base word first."],
      items: [
        q("What is the base word in 'helping'?", "help"),
        q("Make 'dog' mean more than one.", "dogs"),
        q("Yesterday I ___ the ball. (kick)", "kicked"),
        q("I am ___ with my friend. (play)", "playing"),
        q("Which word is in the same family as 'rain': rained, ran or rail?", "rained"),
        q("What is the base word in 'pots'?", "pot"),
        q("Write the family for 'walk'.", "walks, walked, walking"),
        q("Which word shows it already happened: cooks, cooked or cooking?", "cooked"),
      ],
    },
    fastFinisher: {
      title: "Word ladders",
      steps: ["Make a word family ladder for 'pick' and for 'fish'.", "Use one word from each ladder in a sentence."],
    },
    support:
      "Write the base word on a card and the endings on small cards (-s, -ed, -ing). Slide an ending next to the base word and read the new word together. Use a 'yesterday / now' line for -ed and -ing.",
    resources: ["The Year 1 reading passage (Tess and the seed)", "Base word and ending cards (-s, -ed, -ing)", "Mini whiteboards and markers"],
    passageStep: YEAR_1_PASSAGE,
    minutes: MINUTES,
  },

  "EN-COMP-1A": {
    version: 1,
    objective: "I can find the answer to a question in a story and guess what will happen next.",
    successCriteria: ["I can find the question word (who, what, where, when).", "I can find the sentence that tells me.", "I can use the story to say what might happen next."],
    vocabulary: [
      { word: "predict", meaning: "use what you know to guess what will happen next" },
      { word: "shoot", meaning: "the first green part of a plant that comes out of the soil" },
      { word: "soil", meaning: "the dirt that plants grow in" },
    ],
    warmUp: {
      title: "Pip the dog",
      steps: [
        "Revise the Foundation story about Pip the dog. Retell it together: who, what happened, how Pip felt.",
        "Ask: how did you know Pip was happy?",
      ],
    },
    teach: {
      explain:
        "To answer a question, find the question word first. 'Where' asks for a place, 'when' asks for a time, 'who' asks for a person. Then find the sentence in the story that tells you. To predict, think about what the character has done so far.",
      workedExamples: [
        {
          problem: "I do: where did Tess set the pot?",
          steps: ["The question word is 'where', so I look for a place.", "I find the sentence: 'She put it in a pot of soil and set the pot by the window.'"],
          answer: "by the window",
        },
        {
          problem: "I do: what came up after a week?",
          steps: ["'After a week' tells me when. I find those words in the story.", "The sentence says 'After a week, a green shoot came up.'"],
          answer: "a green shoot",
        },
        {
          problem: "I do: what do you think Tess will do with her flower?",
          steps: ["Tess cared for the seed every day.", "She smiled, so she likes her flower."],
          answer: "any sensible answer from the story, for example keep watering it or show her family",
        },
      ],
    },
    guided: {
      title: "We do: read and find",
      steps: ["Read the story together, pointing to each word.", "For each question, find and highlight the sentence that tells you."],
      items: [
        q("What did Tess have at the start?", "a tiny seed"),
        q("How long was it until the flower opened?", "a month"),
        q("What colour was the flower?", "yellow"),
        q("How did Tess feel at the end? How do you know?", "happy, because she smiled at her flower"),
      ],
    },
    independent: {
      title: "You do",
      steps: ["Read the story again on your own.", "Answer each question. Highlight the sentence that tells you."],
      items: [
        q("What did Tess put the seed in?", "a pot of soil"),
        q("What did Tess give the seed every day?", "water"),
        q("What came first, the shoot or the flower?", "the shoot"),
        q("Find the word that tells how small the seed was.", "tiny"),
        q("Why did Tess set the pot by the window?", "so the plant gets sunlight"),
        q("What might happen if Tess forgot to water her plant?", "it might dry out or die"),
        q("Draw the flower and write one word about it.", "for example yellow"),
        q("Write a new question about the story for a friend.", "any question the story answers"),
      ],
    },
    fastFinisher: {
      title: "What happens next?",
      steps: ["Write two sentences that tell what happens after the flower opens."],
    },
    support:
      "Read the story aloud together first, pointing to each word. Give the student a highlighter: before answering, they highlight the sentence that tells them. Ask one question word at a time.",
    resources: ["The Year 1 reading passage (Tess and the seed), one copy each", "Highlighters", "Mini whiteboards and markers"],
    passageStep: YEAR_1_PASSAGE,
    minutes: MINUTES,
  },
};
