// @featuretrace:lesson-plans — Year 4 English lesson plans (LP-9), one per Skill Map step, written for AetherLearn.
// Layer: domain
// Data flow: ENGLISH_4_PLANS → PLATFORM_PLANS → lessonPlanOf (platform lessons), seed contentData (global)
// Related: lib/curriculum/plans/index.ts
//          lib/curriculum/english.ts
// Tests: tests/api/lesson-plan-content.test.ts
//
// I do, we do, you do: the tutor models in "teach", the group practises together in "guided", each student works alone in
// "independent". Three plans read the Year 4 passage (the frogs and the dry creek, EN-COMP-4A). Prompts never repeat a
// Quick Check question. Not yet reviewed by a teacher (see tasks/archive/lessons/LP-9-content-year-4.md).
import type { LessonPlan, PracticeItem } from "../lesson-plan";

const q = (prompt: string, answer: string): PracticeItem => ({ prompt, answer });
/** 45-minute Year 4 lesson. */
const MINUTES = { warmUp: 5, teach: 12, guided: 10, independent: 13, check: 5 };
/** The Year 4 reading passage lives on this step (lib/curriculum/english.ts). */
const YEAR_4_PASSAGE = "EN-COMP-4A";

export const ENGLISH_4_PLANS: Record<string, LessonPlan> = {
  "EN-SPELL-4A": {
    version: 1,
    objective: "I can choose the right homophone, and know when to double a letter before an ending.",
    successCriteria: [
      "I can use the meaning of a sentence to pick there, their or they're, and other homophones.",
      "I can double the last consonant of a short word before -ing, -ed or -er.",
      "I can check my spelling by finding the base word.",
    ],
    vocabulary: [
      { word: "homophone", meaning: "a word that sounds the same as another but has a different spelling and meaning" },
      { word: "base word", meaning: "the word we add a prefix or suffix to" },
      { word: "suffix", meaning: "letters added to the end of a word, like -ing or -ed" },
      { word: "short vowel", meaning: "a vowel sound like the a in cat or the i in sit" },
    ],
    warmUp: {
      title: "Build the word",
      steps: [
        "Revise base words and suffixes from Year 3: say a base word and a suffix; students write the new word.",
        "Remind them of the y to i rule.",
      ],
      items: [q("hope + ful", "hopeful"), q("carry + ed", "carried (change y to i)")],
    },
    teach: {
      explain:
        "Homophones sound the same but mean different things, so the meaning of the sentence decides the spelling. 'There' is a place, 'their' means belonging to them, and 'they're' is short for 'they are'. For doubling: when a short word ends in one short vowel and one consonant, double the consonant before adding -ing, -ed or -er. That keeps the vowel short: hop becomes hopping, but hope becomes hoping.",
      workedExamples: [
        {
          problem: "I do: choose 'there', 'their' or 'they're'. ___ going to the beach after school.",
          steps: ["I read the sentence with 'they are' in the gap: 'They are going to the beach.'", "It makes sense, so I need the short form.", "The apostrophe takes the place of the a."],
          answer: "They're going to the beach after school.",
        },
        {
          problem: "I do: add -ing to 'swim' and to 'smile'.",
          steps: ["'Swim' has one short vowel, i, then one consonant, m. I double the m: swimming.", "'Smile' ends in e. I drop the e and add -ing: smiling.", "I say both words to check the vowel sound."],
          answer: "swimming, smiling",
        },
        {
          problem: "I do: which spelling fits? The wind ___ the leaves off the gum tree. (blew / blue)",
          steps: ["'Blue' is a colour.", "'Blew' is the past of 'blow', which is what the wind did.", "The meaning decides: blew."],
          answer: "blew",
        },
      ],
    },
    guided: {
      title: "We do: homophones and doubling",
      steps: ["Read each sentence aloud together.", "Everyone writes the word on a whiteboard, then explains the choice."],
      items: [
        q("We had ___ sausages each at the sausage sizzle. (to / too / two)", "two"),
        q("Add -ed to 'stop'.", "stopped (one short vowel, one consonant: double the p)"),
        q("The possum ate the ___ apple. (hole / whole)", "whole (all of it)"),
        q("Add -er to 'big'.", "bigger"),
      ],
    },
    independent: {
      title: "You do",
      steps: ["Write the correct word for each one.", "Underline the base word when you add an ending."],
      items: [
        q("I ___ a letter to my grandmother in Darwin. (wrote / rote)", "wrote"),
        q("The dog wagged ___ tail. (its / it's)", "its"),
        q("Put the box over ___ by the door. (there / their / they're)", "there"),
        q("We drove ___ Ballarat for the weekend. (to / too / two)", "to"),
        q("Add -ing to 'shop'.", "shopping"),
        q("Add -ed to 'plan'.", "planned"),
        q("Add -ing to 'make'.", "making (drop the e)"),
        q("Add -er to 'run'.", "runner"),
      ],
    },
    fastFinisher: {
      title: "Homophone sentences",
      steps: ["Write one sentence that uses 'their', 'there' and 'they're' correctly.", "Write a sentence with 'right' and 'write'."],
    },
    support:
      "Give the student a card for each homophone with a picture clue (their: a person holding a bag; there: an arrow pointing). For doubling, sort word cards into 'one short vowel + one consonant' and 'other words' before adding the ending.",
    resources: ["Homophone picture cards", "Word cards for sorting", "Mini whiteboards and markers"],
    minutes: MINUTES,
  },

  "EN-GRAM-4A": {
    version: 1,
    objective: "I can find the main clause and the dependent clause in a complex sentence.",
    successCriteria: [
      "I can find the main clause: it makes sense on its own.",
      "I can find the dependent clause and the word that starts it, like because, when or although.",
      "I can join two ideas into one complex sentence.",
    ],
    vocabulary: [
      { word: "clause", meaning: "a group of words with a verb" },
      { word: "main clause", meaning: "a clause that makes sense on its own" },
      { word: "dependent clause", meaning: "a clause that needs the main clause to make sense" },
      { word: "conjunction", meaning: "a joining word, like because, when, until, although" },
    ],
    warmUp: {
      title: "Past, present, future",
      steps: ["Revise verbs and tense from Year 3.", "Say a sentence; students change it to the past and to the future."],
      items: [q("Change to the past: 'The frogs call loudly.'", "The frogs called loudly."), q("Change to the future: 'We read the story.'", "We will read the story.")],
    },
    teach: {
      explain:
        "A clause is a group of words with a verb. A main clause makes sense by itself. A dependent clause starts with a joining word such as because, when, after, until, if or although, and it cannot stand alone. Together they make a complex sentence. The dependent clause tells us why, when or how. When the dependent clause comes first, we put a comma after it.",
      workedExamples: [
        {
          problem: "I do, from our passage: 'Because there was no water, the frogs dug down into the cool mud.'",
          steps: ["I find the verbs: was, dug. So there are two clauses.", "'The frogs dug down into the cool mud' makes sense alone: it is the main clause.", "'Because there was no water' needs more: it is the dependent clause. It tells why."],
          answer: "Main: the frogs dug down into the cool mud. Dependent: because there was no water.",
        },
        {
          problem: "I do: join 'We stayed inside.' and 'It was raining.' with a conjunction.",
          steps: ["Which idea explains the other? The rain explains why we stayed inside.", "I use 'because' to start the dependent clause.", "I can also put it first, with a comma."],
          answer: "We stayed inside because it was raining. / Because it was raining, we stayed inside.",
        },
      ],
    },
    guided: {
      title: "We do: clauses in the frog passage",
      steps: ["Read the passage together.", "For each sentence, underline the main clause and circle the conjunction."],
      items: [
        q("In 'The creek filled again, and by morning the frogs had climbed out', is there a dependent clause?", "No: both parts can stand alone, joined by 'and'"),
        q("Write a complex sentence about the frogs that starts with 'When'.", "For example: When the storm came, the creek filled again."),
        q("Find the main clause: 'The frogs waited until the rain came.'", "The frogs waited"),
        q("What does the clause 'until the rain came' tell us: why or when?", "when"),
      ],
    },
    independent: {
      title: "You do",
      steps: ["Underline the main clause in each sentence.", "Then write your own complex sentences."],
      items: [
        q("Main clause: 'After we ate lunch, we walked to the oval.'", "we walked to the oval"),
        q("Main clause: 'The puppy slept because it was tired.'", "The puppy slept"),
        q("Main clause: 'If you finish early, you can read quietly.'", "you can read quietly"),
        q("Which word starts the dependent clause? 'I wore a jumper although it was sunny.'", "although"),
        q("Join with 'when': 'The bell rings.' 'We line up.'", "When the bell rings, we line up."),
        q("Join with 'because': 'The road was closed.' 'There was a flood.'", "The road was closed because there was a flood."),
        q("Finish the sentence: 'Although the water was cold, …'", "Any main clause, for example: we still went swimming."),
        q("Where does the comma go? 'While Dad cooked dinner we set the table.'", "After 'dinner': While Dad cooked dinner, we set the table."),
      ],
    },
    fastFinisher: {
      title: "Sentence builder",
      steps: ["Write three complex sentences about your weekend.", "Use a different conjunction each time and start one with the dependent clause."],
    },
    support:
      "Write the main clause and the dependent clause on two separate strips. The student reads each strip alone and asks 'Does this make sense by itself?'. Then they join the strips and add the comma when the dependent clause comes first.",
    resources: ["The Year 4 passage, one copy each", "Sentence strips", "A list of conjunctions", "Highlighters"],
    passageStep: YEAR_4_PASSAGE,
    minutes: MINUTES,
  },

  "EN-PUNC-4A": {
    version: 1,
    objective: "I can punctuate what a character says, with quotation marks, commas and capital letters.",
    successCriteria: [
      "I can put quotation marks around the exact words someone says.",
      "I can put the comma, question mark or exclamation mark inside the quotation marks.",
      "I can tell quoted speech from reported speech.",
    ],
    vocabulary: [
      { word: "quotation marks", meaning: "the marks “ ” around the exact words someone says" },
      { word: "dialogue", meaning: "the words characters say to each other" },
      { word: "quoted speech", meaning: "the exact words, in quotation marks" },
      { word: "reported speech", meaning: "telling what someone said, without their exact words" },
    ],
    warmUp: {
      title: "Apostrophes",
      steps: ["Revise apostrophes from Year 3: missing letters and belonging.", "Students fix each one on their whiteboards."],
      items: [q("Write the short form of 'they will'.", "they'll"), q("Show that the bike belongs to Sam.", "Sam's bike")],
    },
    teach: {
      explain:
        "Quotation marks go around the exact words someone says. The spoken words start with a capital letter. The punctuation that belongs to the spoken words, such as a comma, question mark or exclamation mark, goes inside the closing quotation mark. If the speaker comes first, put a comma before the opening quotation mark. Start a new line each time a new person speaks. Reported speech tells what was said without the exact words, so it has no quotation marks.",
      workedExamples: [
        {
          problem: "I do: punctuate this. can we go to the beach asked Lily",
          steps: ["The exact words are: can we go to the beach.", "They start with a capital C and are a question, so the question mark goes inside.", "'asked Lily' stays outside, with a small a."],
          answer: "\"Can we go to the beach?\" asked Lily.",
        },
        {
          problem: "I do: punctuate this, with the speaker first. Grandpa said the kettle is boiling",
          steps: ["The speaker comes first, so I put a comma after 'said'.", "I open the quotation marks and start the spoken words with a capital.", "The full stop goes inside the closing mark."],
          answer: "Grandpa said, \"The kettle is boiling.\"",
        },
        {
          problem: "I do: change \"I lost my hat,\" said Ben, into reported speech.",
          steps: ["I take away the quotation marks.", "I add 'that' and change 'I' to 'he' and 'my' to 'his'.", "'Lost' becomes 'had lost'."],
          answer: "Ben said that he had lost his hat.",
        },
      ],
    },
    guided: {
      title: "We do: fix the dialogue",
      steps: ["Read each line aloud in the character's voice.", "Decide together where the marks go, then write it."],
      items: [
        q("Punctuate: watch out yelled the lifeguard", "\"Watch out!\" yelled the lifeguard."),
        q("Punctuate: Mum asked where are your shoes", "Mum asked, \"Where are your shoes?\""),
        q("Quoted or reported? Priya said that she liked the film.", "reported"),
        q("Punctuate: I will be home at five said Dad", "\"I will be home at five,\" said Dad."),
      ],
    },
    independent: {
      title: "You do",
      steps: ["Write each sentence with the correct punctuation.", "Check: are the speaker's own marks inside the quotation marks?"],
      items: [
        q("Punctuate: it's my turn said Kai", "\"It's my turn,\" said Kai."),
        q("Punctuate: who took my pencil asked Zara", "\"Who took my pencil?\" asked Zara."),
        q("Punctuate: the coach shouted run faster", "The coach shouted, \"Run faster!\""),
        q("Punctuate: we're nearly there said Aunty Rose", "\"We're nearly there,\" said Aunty Rose."),
        q("Change to reported speech: \"I am tired,\" said Leo.", "Leo said that he was tired."),
        q("Change to quoted speech: Mia said that she wanted a drink.", "\"I want a drink,\" said Mia."),
        q("Find the mistake: \"Look at the kookaburra\", said Noah.", "The comma goes inside: \"Look at the kookaburra,\" said Noah."),
        q("Write two lines of dialogue between two friends at the park. Start a new line for each speaker.", "Any two lines, each with quotation marks, a capital to start and its own punctuation inside"),
      ],
    },
    fastFinisher: {
      title: "Comic to dialogue",
      steps: ["Draw a three-box comic with speech bubbles.", "Rewrite the speech bubbles as dialogue in sentences."],
    },
    support:
      "Give the student a speech bubble to write the spoken words in first. Then show that the quotation marks are the speech bubble: everything inside the bubble, including its question mark or comma, goes inside the marks. Use 66 and 99 to remember the shape of opening and closing marks.",
    resources: ["Speech bubble cut-outs", "A short picture book with dialogue", "Mini whiteboards and markers"],
    minutes: MINUTES,
  },

  "EN-VOCAB-4A": {
    version: 1,
    objective: "I can use synonyms and antonyms to choose better words.",
    successCriteria: [
      "I can find a synonym that means nearly the same as a word.",
      "I can find an antonym that means the opposite.",
      "I can choose the synonym that fits best in a sentence.",
    ],
    vocabulary: [
      { word: "synonym", meaning: "a word that means nearly the same as another word" },
      { word: "antonym", meaning: "a word that means the opposite of another word" },
      { word: "shade of meaning", meaning: "a small difference between words that mean nearly the same" },
    ],
    warmUp: {
      title: "Two meanings",
      steps: ["Revise words with two meanings from Year 3.", "Say a sentence; students say which meaning fits."],
      items: [
        q("What does 'spring' mean here? Water bubbled up from the spring.", "a place where water comes out of the ground"),
        q("What does 'light' mean here? The bag was light enough to carry.", "not heavy"),
      ],
    },
    teach: {
      explain:
        "Synonyms are words that mean nearly the same, like big, large and enormous. They are not exactly the same: 'enormous' is much bigger than 'big'. We call that a shade of meaning. Choosing the best synonym makes writing clearer and more interesting. Antonyms mean the opposite, like wet and dry. Writers use antonyms to show a change or a contrast, as our passage does: the creek goes from dry to full.",
      workedExamples: [
        {
          problem: "I do, from our passage: 'Then one night a heavy storm rolled in.' Find a synonym and an antonym for 'heavy'.",
          steps: ["'Heavy' here means strong, with a lot of rain.", "A synonym that fits: fierce, or wild.", "An antonym: light, as in a light shower."],
          answer: "Synonym: fierce (or wild); antonym: light",
        },
        {
          problem: "I do: put these in order from least to most: warm, hot, boiling.",
          steps: ["They are synonyms with different shades of meaning.", "Warm is a little heat; hot is more; boiling is the most.", "I draw a line and place each word on it."],
          answer: "warm, hot, boiling",
        },
      ],
    },
    guided: {
      title: "We do: words from the frog passage",
      steps: ["Read the passage together.", "Find each word and talk about which synonym or antonym fits best."],
      items: [
        q("Give a synonym for 'slowly' in 'the creek slowly stopped flowing'.", "gradually"),
        q("Give an antonym for 'cool' in 'the cool mud'.", "warm"),
        q("Give a synonym for 'calling loudly'.", "croaking, or calling noisily"),
        q("Which antonym pair tells how the creek changed?", "dry and full (or stopped and flowing)"),
      ],
    },
    independent: {
      title: "You do",
      steps: ["Write a synonym or an antonym for each one.", "Use a thesaurus if you need it."],
      items: [
        q("A synonym for 'tiny'", "small, little or minute"),
        q("An antonym for 'arrive'", "leave or depart"),
        q("A synonym for 'happy'", "glad, cheerful or joyful"),
        q("An antonym for 'early'", "late"),
        q("A better word for 'said' in: \"Get out of the water!\" said the lifeguard.", "shouted, yelled or called"),
        q("A better word for 'went' in: The lizard went quickly under the rock.", "darted, raced or scurried"),
        q("Order from least to most: damp, soaked, wet", "damp, wet, soaked"),
        q("Write a sentence with a pair of antonyms in it.", "Any sentence with an antonym pair, for example: The day was hot but the night was cold."),
      ],
    },
    fastFinisher: {
      title: "Word ladder",
      steps: ["Make a ladder of five synonyms for 'walk', from slowest to fastest.", "Use three of them in sentences about a bushwalk."],
    },
    support:
      "Use word cards the student can move. Put a word in the middle; place synonyms close to it and antonyms on the other side of the table. For shades of meaning, lay the cards along a line from 'a little' to 'a lot'.",
    resources: ["The Year 4 passage, one copy each", "A children's thesaurus", "Word cards", "Mini whiteboards and markers"],
    passageStep: YEAR_4_PASSAGE,
    minutes: MINUTES,
  },

  "EN-COMP-4A": {
    version: 1,
    objective: "I can explain why things happen in a text, using cause and effect.",
    successCriteria: [
      "I can find a cause (why it happened) and its effect (what happened).",
      "I can spot signal words like because, so and as a result.",
      "I can find a cause the writer does not state, using clues.",
    ],
    vocabulary: [
      { word: "cause", meaning: "the reason something happens" },
      { word: "effect", meaning: "what happens because of the cause" },
      { word: "signal word", meaning: "a word that shows cause and effect, like because, so or as a result" },
      { word: "infer", meaning: "work something out from clues in the text" },
    ],
    warmUp: {
      title: "What is it mostly about?",
      steps: ["Revise main idea from Year 3.", "Read a short paragraph aloud. Students write the main idea in a few words."],
      items: [
        q("'Magpies build nests high in trees. They line them with soft grass. In spring they guard them closely.' Main idea?", "how magpies make and look after their nests"),
      ],
    },
    teach: {
      explain:
        "A cause is why something happens. An effect is what happens as a result. Writers often use signal words: because, so, as a result, since, then. To find a cause, ask 'Why did this happen?' To find an effect, ask 'What happened because of this?' Sometimes the writer does not use a signal word, and we infer the link from clues. One effect can become the cause of the next thing, like a chain.",
      workedExamples: [
        {
          problem: "I do: read the first sentence of our passage. What is the cause and what is the effect?",
          steps: ["'For months, the rain did not come, and the creek slowly stopped flowing.'", "Why did the creek stop? Because the rain did not come. That is the cause.", "The creek stopping is the effect."],
          answer: "Cause: no rain for months. Effect: the creek stopped flowing.",
        },
        {
          problem: "I do: make a cause-and-effect chain for the whole passage.",
          steps: ["No rain → the creek dried up.", "The creek dried up → the frogs buried themselves in the mud.", "A storm came → the creek filled → the frogs climbed out."],
          answer: "No rain → dry creek → frogs bury themselves; storm → creek fills → frogs come out",
        },
      ],
    },
    guided: {
      title: "We do: signal words in the passage",
      steps: ["Read the passage aloud together.", "Highlight each signal word, then fill in a cause-and-effect chart."],
      items: [
        q("Which signal word in the passage starts a cause?", "Because ('Because there was no water…')"),
        q("Why did the frogs choose the mud, not the dry creek bed?", "The mud was cool and damp, so they could wait there safely"),
        q("What was the effect of the creek filling again?", "The frogs climbed out and called loudly"),
        q("Why do you think the frogs were calling loudly at the end?", "Inferred: they were active again now there was water, perhaps calling to other frogs"),
      ],
    },
    independent: {
      title: "You do",
      steps: ["Read the passage again on your own.", "Answer each question in a full sentence."],
      items: [
        q("What caused the frogs to dig down into the mud?", "There was no water in the creek."),
        q("Write a sentence about the passage using 'so'.", "For example: The creek dried up, so the frogs dug into the mud."),
        q("Write a sentence about the passage using 'as a result'.", "For example: A storm filled the creek. As a result, the frogs climbed out."),
        q("Find a word that tells us the frogs did not move much while they waited.", "hardly ('hardly moving at all')"),
        q("What might have happened to the frogs if the storm had not come?", "Any answer from the text, for example: they would have stayed in the mud longer"),
        q("Cause or effect? 'the creek filled again'", "Both: an effect of the storm, and a cause of the frogs coming out"),
        q("In your own words, why is the passage told in time order?", "Each event causes the next one, so the order shows the chain"),
      ],
    },
    fastFinisher: {
      title: "Your own chain",
      steps: ["Write a short cause-and-effect chain of three links about a heatwave in your town.", "Use a different signal word for each link."],
    },
    support:
      "Read the passage to the student first. Give them two piles of cards, 'causes' and 'effects', each with one event from the passage, and ask them to match them with arrows. Then ask 'Why did this happen?' aloud for each effect before they write anything.",
    resources: ["The Year 4 passage, one copy each", "Cause-and-effect chart", "Highlighters", "Event cards"],
    passageStep: YEAR_4_PASSAGE,
    minutes: MINUTES,
  },

  "EN-TEXT-4A": {
    version: 1,
    objective: "I can tell a fact from an opinion.",
    successCriteria: [
      "I know a fact can be checked and an opinion is what someone thinks or feels.",
      "I can spot opinion words like best, worst, beautiful and should.",
      "I can rewrite an opinion as a fact.",
    ],
    vocabulary: [
      { word: "fact", meaning: "something that can be checked and shown to be true" },
      { word: "opinion", meaning: "what someone thinks or feels; others may disagree" },
      { word: "objective", meaning: "based on facts, not feelings" },
      { word: "subjective", meaning: "based on someone's feelings or views" },
    ],
    warmUp: {
      title: "Why was it written?",
      steps: ["Revise text purpose from Year 3: to entertain, to inform or to persuade.", "Show three short texts; students name the purpose."],
      items: [
        q("A sign says: 'Buy tickets now for the best show in town!' Purpose?", "to persuade"),
        q("A page explains how echidnas find food. Purpose?", "to inform"),
      ],
    },
    teach: {
      explain:
        "A fact can be checked: we can measure it, look it up or see it. An opinion is what someone thinks or feels, and other people might disagree. Opinions often use judging words: best, worst, beautiful, boring, should, I think. Factual reports use objective language; persuasive texts mix facts with subjective opinions to change our minds. Ask: 'Could I check it?'",
      workedExamples: [
        {
          problem: "I do: 'Uluru is 348 metres high, and it is the most amazing place in Australia.' Which part is fact and which is opinion?",
          steps: ["'Uluru is 348 metres high' can be checked in a book or online. Fact.", "'The most amazing place' is what the writer feels. Opinion.", "The judging word is 'amazing'."],
          answer: "Fact: Uluru is 348 metres high. Opinion: it is the most amazing place in Australia.",
        },
        {
          problem: "I do: turn the opinion 'Our school fete was the best day ever' into a fact.",
          steps: ["I take out the judging words 'the best day ever'.", "I write something that can be checked.", "For example, when it was and what happened."],
          answer: "Our school fete was held on Saturday and raised money for the library.",
        },
      ],
    },
    guided: {
      title: "We do: fact or opinion sort",
      steps: ["Read each sentence aloud together.", "Hold up a 'fact' or 'opinion' card, then explain how you know."],
      items: [
        q("'Koalas eat gum leaves.'", "fact"),
        q("'Koalas are the cutest animals in the world.'", "opinion ('cutest')"),
        q("'Everyone should eat more vegetables.'", "opinion ('should')"),
        q("'The Murray River is in south-eastern Australia.'", "fact"),
      ],
    },
    independent: {
      title: "You do",
      steps: ["Write F for fact or O for opinion.", "Circle the judging word in each opinion."],
      items: [
        q("'A week has seven days.'", "F"),
        q("'Mondays are boring.'", "O ('boring')"),
        q("'The Sydney Harbour Bridge opened in 1932.'", "F"),
        q("'Pizza is the tastiest dinner.'", "O ('tastiest')"),
        q("'Emus cannot fly.'", "F"),
        q("'I think winter holidays are too short.'", "O ('I think', 'too short')"),
        q("Rewrite as a fact: 'Our library is the most wonderful room in the school.'", "For example: Our library has two computers and about 3000 books."),
        q("Write one fact and one opinion about your favourite sport.", "One sentence that can be checked and one that shows a feeling or judgement"),
      ],
    },
    fastFinisher: {
      title: "Advertisement detective",
      steps: ["Write a short advertisement for a new ice block.", "Underline the facts in one colour and the opinions in another."],
    },
    support:
      "Give the student two cards: 'I can check it' and 'Someone thinks it'. Read each sentence and ask 'How could we check this?'. If there is no way to check, it is an opinion. Start with sentences about things in the room that the student can see.",
    resources: ["Fact and opinion cards", "Short newspaper or magazine extracts for children", "Coloured pencils or highlighters"],
    minutes: MINUTES,
  },
};
