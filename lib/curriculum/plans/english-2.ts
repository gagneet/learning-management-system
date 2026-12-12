// @featuretrace:lesson-plans — Year 2 English lesson plans (LP-7), one per Skill Map step, written for AetherLearn.
// Layer: domain
// Data flow: ENGLISH_2_PLANS → PLATFORM_PLANS → lessonPlanOf (platform lessons), seed contentData (global)
// Related: lib/curriculum/plans/index.ts
//          lib/curriculum/english.ts
// Tests: tests/api/lesson-plan-content.test.ts
//
// I do, we do, you do: the tutor models in "teach", the group practises together in "guided", each student works alone in
// "independent". Three plans read the Year 2 passage ("Jai and the puddles", EN-COMP-2A). Prompts never repeat a Quick
// Check question. Not yet reviewed by a teacher (see tasks/archive/lessons/LP-7-content-year-2.md).
import type { LessonPlan, PracticeItem } from "../lesson-plan";

const q = (prompt: string, answer: string): PracticeItem => ({ prompt, answer });
/** 30-minute Year 2 lesson. */
const MINUTES = { warmUp: 5, teach: 8, guided: 6, independent: 8, check: 3 };
/** The Year 2 reading passage lives on this step (lib/curriculum/english.ts). */
const YEAR_2_PASSAGE = "EN-COMP-2A";

export const ENGLISH_2_PLANS: Record<string, LessonPlan> = {
  "EN-PHON-2A": {
    version: 1,
    objective: "I can read and spell words where two vowels work as a team, and words with a silent letter.",
    successCriteria: ["I can find the vowel team in a word and say its sound.", "I know some sounds have more than one spelling, like ai and ay.", "I can spot a silent letter in kn, wr and mb."],
    vocabulary: [
      { word: "vowel team", meaning: "two letters that make one vowel sound, like ee or oa" },
      { word: "long vowel", meaning: "a vowel that says its name, like the a in 'cake'" },
      { word: "silent letter", meaning: "a letter we write but do not say, like the k in 'knot'" },
    ],
    warmUp: {
      title: "Digraph dash",
      steps: [
        "Revise two letters, one sound from Year 1: show cards sh, ch, th and ck. Students say the sound and a word for each.",
        "Say a word; students write the digraph they hear: thick, chop, wish.",
      ],
      items: [q("Which two letters make one sound in 'shell'?", "sh"), q("Which two letters make one sound in 'sock'?", "ck")],
    },
    teach: {
      explain:
        "Some vowel sounds are spelt with two letters working as a team. The long a sound can be ai (in the middle of a word) or ay (at the end). The long e sound can be ee or ea. The long o sound can be oa or ow, and igh says the long i sound. Some words also have a silent letter: we write it but do not say it. The k in kn, the w in wr and the b in mb are silent.",
      workedExamples: [
        {
          problem: "I do: read the word 'train'.",
          steps: ["I see a and i together. They are a vowel team.", "ai says the long a sound.", "I say the sounds: t – r – ai – n. I push them together: train."],
          answer: "train: 4 sounds, t – r – ai – n",
        },
        {
          problem: "I do: spell the word 'play'.",
          steps: ["I tap the sounds: p – l – ay.", "The long a sound is at the end of the word.", "At the end of a word, long a is usually spelt ay."],
          answer: "p-l-a-y",
        },
        {
          problem: "I do: read the word 'lamb'.",
          steps: ["I see m and b at the end.", "In mb, the b is silent.", "I say l – a – m: lamb."],
          answer: "lamb: the b is silent",
        },
      ],
    },
    guided: {
      title: "We do: sort the vowel teams",
      steps: ["Read each word card together.", "Sort it under the right vowel team on the board: ai, ay, ee, ea, oa, ow, igh."],
      items: [
        q("Read 'night'. Which letters make the long i sound?", "igh"),
        q("Spell 'snow'.", "s-n-o-w (ow says the long o sound)"),
        q("Which letter is silent in 'knock'?", "k"),
        q("Read 'beach'. Which two letters make the long e sound?", "ea"),
      ],
    },
    independent: {
      title: "You do",
      steps: ["Read each word quietly.", "Answer each one on your sheet."],
      items: [
        q("Circle the vowel team in 'sheep'.", "ee"),
        q("Circle the vowel team in 'toast'.", "oa"),
        q("Which word has the long a sound: 'snail' or 'snack'?", "snail"),
        q("Which spelling is right: 'tray' or 'trai'?", "tray (ay at the end of a word)"),
        q("Which letter is silent in 'wrap'?", "w"),
        q("Which letter is silent in 'thumb'?", "b"),
        q("Write a word that rhymes with 'light' and uses igh.", "for example night, bright, fight, might"),
        q("Read 'seat' and 'meet'. What is the same about them?", "both have the long e sound, spelt two ways (ea and ee)"),
      ],
    },
    fastFinisher: {
      title: "Same sound, different spelling",
      steps: ["Make a list of words with the long a sound: one column for ai, one for ay.", "Write a sentence using one word from each column."],
    },
    support:
      "Use letter cards with each vowel team printed on one card, so the student sees one sound. Tap one finger for each sound, with the vowel team on one finger. For silent letters, write the word and lightly cross out the silent letter in pencil while reading it aloud.",
    resources: ["Vowel team cards (ai, ay, ee, ea, oa, ow, igh)", "Word cards for sorting", "Mini whiteboards and markers"],
    minutes: MINUTES,
  },

  "EN-SPELL-2A": {
    version: 1,
    objective: "I can add a prefix or a suffix to a base word to read and spell new words.",
    successCriteria: ["I can find the base word in a longer word.", "I know un- means not and re- means again.", "I can add -ful, -less, -ing and -ed, and know when to double the last letter."],
    vocabulary: [
      { word: "prefix", meaning: "letters added to the start of a word, like un- or re-" },
      { word: "suffix", meaning: "letters added to the end of a word, like -ful or -ing" },
      { word: "base word", meaning: "the word before anything is added" },
    ],
    warmUp: {
      title: "Endings we know",
      steps: [
        "Revise word families from Year 1: write 'jump'. Students add -s, -ed and -ing and read each word.",
        "Do the same with 'look' and 'play'.",
      ],
      items: [q("Add -ed to 'kick'.", "kicked"), q("Add -ing to 'read'.", "reading")],
    },
    teach: {
      explain:
        "A prefix goes at the start of a base word and changes its meaning: un- means not, and re- means again. A suffix goes at the end: -ful means full of, and -less means without. When we add -ing or -ed to a short word with one short vowel and one last consonant, like 'run', we double the last letter: running. To read a long word, cover the prefix and the suffix, read the base word, then put it all back together.",
      workedExamples: [
        {
          problem: "I do: read and explain 'unlock'.",
          steps: ["I cover un- and read the base word: lock.", "un- means not, so unlock means to make it not locked.", "I read it all: un – lock."],
          answer: "unlock: to open a lock",
        },
        {
          problem: "I do: spell 'helpless'.",
          steps: ["The base word is help.", "The suffix is -less, which means without.", "I write help, then add less."],
          answer: "h-e-l-p-l-e-s-s, meaning without help",
        },
        {
          problem: "I do: add -ing to 'swim'.",
          steps: ["swim has one short vowel, i, and ends in one consonant, m.", "So I double the m before adding -ing.", "swim + m + ing."],
          answer: "swimming",
        },
      ],
    },
    guided: {
      title: "We do: build the word",
      steps: ["Use the prefix, base word and suffix cards to build each word together.", "Read the new word and say what it means."],
      items: [
        q("Add re- to 'fill'. What does it mean?", "refill: fill again"),
        q("Add -ful to 'play'.", "playful"),
        q("Add -ed to 'stop'.", "stopped (double the p)"),
        q("What is the base word in 'untied'?", "tie"),
      ],
    },
    independent: {
      title: "You do",
      steps: ["Write each answer.", "Find the base word first."],
      items: [
        q("Add un- to 'kind'. What does it mean?", "unkind: not kind"),
        q("Add re- to 'build'. What does it mean?", "rebuild: build again"),
        q("Which word means 'without fear'?", "fearless"),
        q("Add -ful to 'help'.", "helpful"),
        q("Add -ing to 'sit'.", "sitting (double the t)"),
        q("Add -ing to 'rain'.", "raining (no doubling: two vowels before the n)"),
        q("Add -ed to 'clap'.", "clapped"),
        q("Make two new words from 'pack' with a prefix or a suffix.", "for example unpack, repack, packing, packed"),
      ],
    },
    fastFinisher: {
      title: "Word builder",
      steps: ["Use the base word 'use'. Make as many words as you can with un-, re-, -ful, -less, -ing and -ed.", "Write a sentence with two of your words."],
    },
    support:
      "Write prefixes on blue cards, base words on white cards and suffixes on yellow cards. Build the word by sliding the cards together and read it part by part. For doubling, check with the student: one short vowel and one last consonant? Then add one more of that letter.",
    resources: ["Prefix, base word and suffix cards", "Coloured pencils", "Mini whiteboards and markers"],
    minutes: MINUTES,
  },

  "EN-GRAM-2A": {
    version: 1,
    objective: "I can join two ideas with and, but, so or or, and make a noun group that tells more.",
    successCriteria: ["I can join two sentences with a joining word.", "I can choose and, but, so or or to suit the meaning.", "I can add describing words to a noun to make a noun group."],
    vocabulary: [
      { word: "conjunction", meaning: "a joining word, like and, but, so or or" },
      { word: "idea", meaning: "one thing we want to say; a sentence can hold one idea or more" },
      { word: "noun group", meaning: "a noun with words that tell more about it, like 'the red boots'" },
    ],
    warmUp: {
      title: "Noun, verb, adjective",
      steps: [
        "Revise naming, doing and describing words from Year 1: say a sentence; students point up for a noun, out for a verb and down for an adjective.",
        "Use: 'The tall girl kicked the round ball.'",
      ],
      items: [q("Find the describing word: The fluffy cat slept.", "fluffy"), q("Find the doing word: Ben ran home.", "ran")],
    },
    teach: {
      explain:
        "A conjunction joins two ideas into one longer sentence. Use 'and' to add another idea, 'but' to show something different or surprising, 'so' to show what happened because of the first idea, and 'or' to give a choice. A noun group is a noun with words in front that tell us more: 'boots' becomes 'his red boots'. Writers use noun groups to help the reader picture things.",
      workedExamples: [
        {
          problem: "I do, from our story: how does the writer join the two ideas in the last sentence?",
          steps: ["I read: 'his socks were wet, but he did not mind at all.'", "The two ideas are: his socks were wet. He did not mind.", "'but' shows a surprise: wet socks, yet he is happy."],
          answer: "with 'but'",
        },
        {
          problem: "I do: join 'The bell rang.' and 'We lined up.'",
          steps: ["The second idea happened because of the first.", "So I use 'so'.", "I take out the first full stop and add a comma before 'so'."],
          answer: "The bell rang, so we lined up.",
        },
        {
          problem: "I do: make the noun 'clouds' into a noun group, using the story.",
          steps: ["The story says the clouds were grey.", "I add 'the' and the describing word in front of the noun."],
          answer: "the grey clouds",
        },
      ],
    },
    guided: {
      title: "We do: the Jai story",
      steps: ["Read the story together.", "Find the joining words and the noun groups, then join new ideas together on whiteboards."],
      items: [
        q("Find a noun group in the story that tells about Jai's boots.", "his red boots"),
        q("Join with 'and': Jai picked up his umbrella. He pulled on his boots.", "Jai picked up his umbrella and he pulled on his boots."),
        q("Choose the joining word: Do you want to walk ___ do you want to take the bus?", "or"),
        q("Make 'puddle' into a noun group.", "for example a big muddy puddle"),
      ],
    },
    independent: {
      title: "You do",
      steps: ["Join each pair of ideas with and, but, so or or.", "Write noun groups with at least one describing word."],
      items: [
        q("Join: The sun came out. We went to the beach.", "The sun came out, so we went to the beach."),
        q("Join: I wanted a pie. The canteen had sold out.", "I wanted a pie, but the canteen had sold out."),
        q("Join: We can play cricket. We can play footy.", "We can play cricket or we can play footy."),
        q("Join: Mum packed the car. Dad fed the dog.", "Mum packed the car and Dad fed the dog."),
        q("Which joining word shows a surprise: and, but or so?", "but"),
        q("Make 'kangaroo' into a noun group.", "for example the tall grey kangaroo"),
        q("Make 'hat' into a noun group.", "for example my floppy green hat"),
        q("Write your own sentence that joins two ideas with 'so'.", "any sentence where the second idea happens because of the first"),
      ],
    },
    fastFinisher: {
      title: "Story stretch",
      steps: ["Write two more sentences about Jai's walk home.", "Use a different joining word in each and at least one noun group."],
    },
    support:
      "Write each idea on a sentence strip. Lay them side by side and put a conjunction card (and, but, so, or) between them. Read the joined sentence aloud and ask: does it make sense? For noun groups, start with one describing word before adding a second.",
    resources: ["The Year 2 reading passage (Jai and the puddles)", "Sentence strips", "Conjunction cards (and, but, so, or)", "Mini whiteboards and markers"],
    passageStep: YEAR_2_PASSAGE,
    minutes: MINUTES,
  },

  "EN-PUNC-2A": {
    version: 1,
    objective: "I can use commas in a list, and capital letters for names and titles.",
    successCriteria: ["I can put a comma between items in a list, with 'and' before the last one.", "I can use a capital letter for names of people, places, days and months.", "I can use capital letters for the important words in a title."],
    vocabulary: [
      { word: "comma", meaning: "a mark (,) that separates things in a list" },
      { word: "list", meaning: "three or more things written one after the other" },
      { word: "proper noun", meaning: "the name of a particular person, place, day or month; it starts with a capital letter" },
      { word: "title", meaning: "the name of a book, story or film" },
    ],
    warmUp: {
      title: "How does it end?",
      steps: [
        "Revise sentence endings from Year 1: read three sentences aloud. Students hold up a card with a full stop, a question mark or an exclamation mark.",
        "Use: 'Where is my hat', 'Watch out', 'The bus is late'.",
      ],
      items: [q("Which mark ends this? What time is lunch", "a question mark"), q("Which mark ends this? Look out for the snake", "an exclamation mark")],
    },
    teach: {
      explain:
        "When we write a list of three or more things, we put a comma between the items, and use 'and' before the last item instead of a comma. Proper nouns are the names of particular people, places, days and months, and they always start with a capital letter. In a title, the first word and the important words start with capital letters; small words like 'the', 'and' and 'of' do not, unless they come first.",
      workedExamples: [
        {
          problem: "I do: write this list with commas: In my lunch box I have a sandwich an apple cheese and a muesli bar.",
          steps: ["I find the items: a sandwich, an apple, cheese, a muesli bar.", "I put a comma after each item except the last two.", "'and' joins the last two items, so no comma there."],
          answer: "In my lunch box I have a sandwich, an apple, cheese and a muesli bar.",
        },
        {
          problem: "I do: fix the capitals: on tuesday ella visited uluru with her cousin sam.",
          steps: ["A sentence starts with a capital: On.", "Tuesday is a day. Ella and Sam are names. Uluru is a place.", "'cousin' is not a name, so it stays small."],
          answer: "On Tuesday Ella visited Uluru with her cousin Sam.",
        },
        {
          problem: "I do: write the title 'the bunyip of the billabong' correctly.",
          steps: ["The first word gets a capital: The.", "The important words get capitals: Bunyip, Billabong.", "The small words 'of' and 'the' in the middle stay small."],
          answer: "The Bunyip of the Billabong",
        },
      ],
    },
    guided: {
      title: "We do: fix it together",
      steps: ["Read each sentence aloud together.", "Students fix it on their whiteboard, then show the group."],
      items: [
        q("Add commas: We saw emus koalas wombats and possums.", "We saw emus, koalas, wombats and possums."),
        q("Fix the capitals: my friend lily lives in darwin.", "My friend Lily lives in Darwin."),
        q("Fix the title: a day at the zoo", "A Day at the Zoo"),
        q("Which words need capitals? school starts again in february.", "School (start of the sentence) and February (a month)"),
      ],
    },
    independent: {
      title: "You do",
      steps: ["Copy and fix each one.", "Check: commas between list items, capitals for names, places, days, months and titles."],
      items: [
        q("Add commas: I packed a towel a hat sunscreen and goggles.", "I packed a towel, a hat, sunscreen and goggles."),
        q("Add commas: Red yellow and blue are the colours in my painting.", "Red, yellow and blue are the colours in my painting."),
        q("Fix the capitals: on saturday we drove to hobart.", "On Saturday we drove to Hobart."),
        q("Fix the capitals: noah and his dog max went to the park.", "Noah and his dog Max went to the park."),
        q("Fix the title: the lost little wombat", "The Lost Little Wombat"),
        q("Which word does not need a capital? Monday, April, Brisbane, river", "river"),
        q("Write a list of three fruits in a sentence, using commas.", "for example I like mangoes, grapes and bananas."),
        q("Write the name of your school and your town with capital letters.", "any answer with capitals for both proper nouns"),
      ],
    },
    fastFinisher: {
      title: "My weekend",
      steps: ["Write two sentences about your weekend.", "Use one list with commas and at least two proper nouns."],
    },
    support:
      "Give the student cut-up word cards for a list sentence and small comma cards. Lay out the items, put a comma card after each item, then swap the last comma for 'and'. For capitals, ask: is it the name of one particular person, place, day or month? If yes, it needs a capital.",
    resources: ["Word cards and comma cards", "A list of days and months to copy from", "Picture books to look at titles", "Mini whiteboards and markers"],
    minutes: MINUTES,
  },

  "EN-VOCAB-2A": {
    version: 1,
    objective: "I can choose an exact word that tells the reader more than a plain word.",
    successCriteria: ["I can find a plain word, like 'went' or 'nice', and think of a better one.", "I can choose a word that fits the meaning of the sentence.", "I can say why I like a word a writer chose."],
    vocabulary: [
      { word: "exact", meaning: "saying just what you mean" },
      { word: "synonym", meaning: "a word that means nearly the same, like 'small' and 'tiny'" },
      { word: "opposite", meaning: "a word that means the other way, like 'wet' and 'dry'" },
    ],
    warmUp: {
      title: "Word families quick quiz",
      steps: [
        "Revise adding endings from Year 1: write 'laugh', 'splash' and 'jump'. Students add -ed and -ing.",
        "Ask: which ending tells us it already happened?",
      ],
      items: [q("Add -ed to 'splash'.", "splashed"), q("Add -ing to 'laugh'.", "laughing")],
    },
    teach: {
      explain:
        "Writers choose words carefully so the reader can see, hear and feel what happens. A plain word like 'went' or 'nice' does not tell us much. An exact word tells us more: 'raced', 'tiptoed' and 'wandered' all mean went, but each one paints a different picture. When we choose a word, we think about what is happening and pick the one that fits best.",
      workedExamples: [
        {
          problem: "I do, from our story: why did the writer say Jai 'splashed' and not just 'walked'?",
          steps: ["'Walked' only tells me he moved.", "'Splashed' tells me there was water and he made it fly up.", "I can hear and see it, and I know he was having fun."],
          answer: "'splashed' shows the water and the fun",
        },
        {
          problem: "I do: choose a better word for 'said' in: 'Help!' said Mia.",
          steps: ["Mia needs help, so she is loud and worried.", "'Whispered' is too quiet. 'Shouted' or 'cried' fits."],
          answer: "'Help!' shouted Mia.",
        },
        {
          problem: "I do: think of a synonym and an opposite for 'wet' from our story.",
          steps: ["A synonym means nearly the same: soaked, damp.", "An opposite means the other way: dry."],
          answer: "synonym: soaked; opposite: dry",
        },
      ],
    },
    guided: {
      title: "We do: word swap",
      steps: ["Read the Jai story together.", "Find the plain word in each sentence below and swap it for a more exact one together."],
      items: [
        q("Swap 'went' for a better word: Jai went to the gate.", "for example raced, skipped, hurried"),
        q("Swap 'big' for a better word: He jumped in a big puddle.", "for example huge, giant, enormous"),
        q("Which word in the story tells us Jai was happy?", "laughed"),
        q("Give a word that means nearly the same as 'picked up'.", "for example grabbed, took, lifted"),
      ],
    },
    independent: {
      title: "You do",
      steps: ["Choose the most exact word for each sentence.", "Use a word from the word wall or one of your own."],
      items: [
        q("Swap 'nice' for a better word: We had a nice day at the beach.", "for example sunny, fun, wonderful"),
        q("Which fits best? The mouse ___ across the floor. (crept, stomped, marched)", "crept"),
        q("Which fits best? The thunder ___ in the sky. (whispered, rumbled, squeaked)", "rumbled"),
        q("Give a synonym for 'tired'.", "for example sleepy, worn out, weary"),
        q("Give the opposite of 'empty'.", "full"),
        q("Swap 'good' for a better word: That was a good story.", "for example exciting, funny, gripping"),
        q("Swap 'said' for a better word: 'I won!' said Tom.", "for example cheered, yelled, shouted"),
        q("Pick one word from the Jai story you like. Why do you like it?", "any word with a reason, for example 'splashed' because I can hear it"),
      ],
    },
    fastFinisher: {
      title: "Paint a picture",
      steps: ["Write a sentence about a storm.", "Then rewrite it with two more exact words. Read both and say which is better and why."],
    },
    support:
      "Make a word ladder on a strip: put a plain word at the bottom, like 'walked', and two or three exact words above it, like 'strolled', 'stomped', 'raced'. Act each one out together, then choose the word that matches the sentence.",
    resources: ["The Year 2 reading passage (Jai and the puddles)", "A class word wall of exact verbs and adjectives", "Paper strips for word ladders", "Mini whiteboards and markers"],
    passageStep: YEAR_2_PASSAGE,
    minutes: MINUTES,
  },

  "EN-COMP-2A": {
    version: 1,
    objective: "I can use clues in a story to work out what the writer does not tell me.",
    successCriteria: ["I can find the clue words in the text.", "I can put a clue with what I already know to work something out.", "I can say why a text was written and who it is for."],
    vocabulary: [
      { word: "clue", meaning: "a word or detail that helps us work something out" },
      { word: "infer", meaning: "work out what the writer does not say, using clues and what we know" },
      { word: "purpose", meaning: "the reason a text was written: to entertain, to inform or to persuade" },
    ],
    warmUp: {
      title: "Find it in the text",
      steps: [
        "Revise finding answers from Year 1: read a short sentence aloud: 'Ben put his lunch in his bag and ran to the bus stop.'",
        "Ask: where did Ben put his lunch? Which words told you?",
      ],
      items: [q("Where did Ben put his lunch?", "in his bag"), q("Where did Ben run to?", "the bus stop")],
    },
    teach: {
      explain:
        "Writers do not tell us everything. They leave clues, and good readers put the clues together with what they already know to work out the rest. This is called inferring. To infer, find the clue words, think about what they usually mean, then say what you worked out and the clue that told you. We can also work out why a text was written: a story is usually written to entertain us.",
      workedExamples: [
        {
          problem: "I do: read 'Mia put on her hat, filled her water bottle and rubbed on sunscreen.' What is the weather like?",
          steps: ["The clues are hat, water bottle and sunscreen.", "I know people use these when it is hot and sunny.", "The text does not say 'hot', but I can work it out."],
          answer: "hot and sunny: the clues are hat, water and sunscreen",
        },
        {
          problem: "I do, from our story: where was Jai going?",
          steps: ["The text says 'On the way to school'.", "It also says 'he got to the gate'.", "So he was walking to school, and the gate is the school gate."],
          answer: "to school",
        },
        {
          problem: "I do, from our story: why were Jai's socks wet?",
          steps: ["The clue: he jumped in every puddle.", "I know puddle water can go over the top of boots.", "So the water got into his boots."],
          answer: "puddle water went into his boots when he jumped",
        },
      ],
    },
    guided: {
      title: "We do: clue detectives",
      steps: ["Read the story together, pointing to each word.", "For each question, find and highlight the clue, then say what it tells us."],
      items: [
        q("What colour were Jai's boots?", "red"),
        q("Did it rain before Jai walked to school? What is the clue?", "yes: there were puddles"),
        q("Which word tells us Jai thought splashing was funny?", "laughed"),
        q("Is this story true facts or made up to entertain us?", "made up to entertain us"),
      ],
    },
    independent: {
      title: "You do",
      steps: ["Read the story again on your own.", "Answer each question. Write the clue that told you."],
      items: [
        q("Why did Jai wear his boots?", "to keep his feet dry in the puddles (clue: grey clouds, puddles)"),
        q("Did Jai walk or go by car? How do you know?", "walked: he jumped in puddles on the way"),
        q("How did Jai feel about his wet socks? Find the clue.", "he did not mind: 'he did not mind at all'"),
        q("What do you think the grey clouds meant?", "it might rain"),
        q("What might Jai's teacher say when she sees his socks?", "any sensible answer, for example you are wet, take off your boots"),
        q("Find two things Jai did with his feet in the story.", "jumped in puddles and splashed (also pulled on boots)"),
        q("Who might enjoy reading this story?", "for example children who like rainy days"),
        q("Would you jump in the puddles? Why or why not?", "any answer with a reason"),
      ],
    },
    fastFinisher: {
      title: "Hide a clue",
      steps: ["Write two sentences about a character who is cold, without using the word 'cold'.", "Swap with a friend: can they work it out from your clues?"],
    },
    support:
      "Read the story aloud together first. Give the student a highlighter and ask one question at a time. Model 'The clue is … I know that … so I think …' and let the student fill in each part. Start with literal questions before inferring.",
    resources: ["The Year 2 reading passage (Jai and the puddles), one copy each", "Highlighters", "Mini whiteboards and markers"],
    passageStep: YEAR_2_PASSAGE,
    minutes: MINUTES,
  },
};
