// @featuretrace:skill-map — English F–10 Skill Map: strands, topics and steps with authored questions and explanations.
// Layer: domain
// Data flow: ENGLISH_STEPS → stepsFor / stepExercise → seed (level lessons, exercises), papers, tutor Skill Map page (global)
// Related: lib/curriculum/skill-map.ts
//          lib/curriculum/ac9.ts
//          prisma/seed-curriculum.ts
// Tests: tests/api/skill-map.test.ts
//
// Every question and reading passage here was written for AetherLearn. Each step names the Australian Curriculum
// v9.0 content descriptions it works towards. Extended writing and speaking are tutor-marked and live in the
// Writing and Reading subjects; these steps cover what can be checked on screen.
import { ENGLISH_PRACTICE } from "./english-practice";
import { choice, codeOf, questionKey, type Item, type StepDef, type StrandDef, type TopicDef } from "./skill-map";

export const ENGLISH_STRANDS: StrandDef[] = [
  { code: "LANG", title: "Language" },
  { code: "LIT", title: "Literature" },
  { code: "LCY", title: "Literacy" },
];

export const ENGLISH_TOPICS: TopicDef[] = [
  { code: "PHON", strand: "LCY", title: "Sounds and letters" },
  { code: "SPELL", strand: "LCY", title: "Spelling and word building" },
  { code: "GRAM", strand: "LANG", title: "Sentences and grammar" },
  { code: "PUNC", strand: "LANG", title: "Punctuation" },
  { code: "VOCAB", strand: "LANG", title: "Vocabulary" },
  { code: "COMP", strand: "LCY", title: "Reading for meaning" },
  { code: "TEXT", strand: "LCY", title: "How texts work" },
  { code: "DEVICE", strand: "LIT", title: "Literary devices" },
];

/** [question, correct answer, wrong answers, why the answer is right] */
export type Q = [string, string, string[], string];

/** Which question leads for a variant: 0 and 1 start at the first, 2 at the third, others at the second. */
const START = [0, 0, 2, 1];

function step(topic: string, year: number, title: string, goal: string, codes: string[], hint: string, qs: Q[], passage?: string): StepDef {
  return {
    subject: "ENGLISH", topic, year, letter: "A", title, goal, codes, passage,
    items: (v): Item[] => {
      const start = START[v] ?? 1;
      return qs.map((_, i) => {
        const [question, correct, wrong, why] = qs[(start + i) % qs.length];
        return choice(v + start + i, question, correct, wrong, hint, why);
      });
    },
  };
}

const STEPS: StepDef[] = [
  // ── Foundation ────────────────────────────────────────────────────────────
  step("PHON", 0, "Letters and their sounds", "Match letters to their most common sounds", ["AC9EFLY11", "AC9EFLY09"], "Say the word slowly and listen to its first sound.", [
    ["Which word starts with the same sound as 'sun'?", "sock", ["moon", "top"], "'Sun' and 'sock' both start with the sound s."],
    ["Which letter makes the first sound in 'map'?", "m", ["p", "a"], "'Map' starts with the sound m."],
    ["Which word rhymes with 'cat'?", "hat", ["cup", "dog"], "'Cat' and 'hat' both end in -at."],
    ["Which word starts with the sound b?", "ball", ["doll", "pin"], "'Ball' starts with b; 'doll' starts with d and 'pin' with p."],
  ]),
  step("PHON", 0, "Blending sounds into words", "Blend and break up the sounds in short words", ["AC9EFLY10", "AC9EFLY12"], "Say each sound, then push them together.", [
    ["Blend the sounds: d – o – g. Which word is it?", "dog", ["dig", "god"], "d, o, g said together make 'dog'."],
    ["What is the last sound in 'pin'?", "n", ["p", "i"], "'Pin' ends with the sound n."],
    ["Blend the sounds: s – i – t. Which word is it?", "sit", ["sat", "its"], "s, i, t said together make 'sit'."],
    ["How many sounds are in the word 'cup'?", "3", ["2", "4"], "c – u – p is three sounds."],
  ]),
  step("SPELL", 0, "Words we see all the time", "Read and spell some high-frequency words", ["AC9EFLY14", "AC9EFLY13"], "Picture the word as you have seen it in books.", [
    ["Which word is spelt correctly?", "the", ["teh", "thu"], "The word is spelt t-h-e."],
    ["Which word fits? I ___ a red hat.", "have", ["hav", "haf"], "'Have' ends with a silent e."],
    ["Which word is spelt correctly?", "said", ["sed", "siad"], "'Said' is a tricky word: s-a-i-d."],
    ["Which word fits? We ___ going home.", "are", ["ar", "aer"], "'Are' is spelt a-r-e."],
  ]),
  step("GRAM", 0, "What is a sentence?", "Recognise a sentence as a complete idea made of words", ["AC9EFLA05", "AC9EFLA06"], "A sentence tells you who or what, and what happens.", [
    ["Which one is a whole sentence?", "The dog ran.", ["The dog", "Ran fast the"], "'The dog ran.' says who and what happened."],
    ["How many words are in this sentence? I like my bike.", "4", ["3", "5"], "I – like – my – bike is four words."],
    ["Which word is missing? The cat ___ on the mat.", "sat", ["mat", "the"], "'The cat sat on the mat' makes sense."],
    ["Which one is a whole sentence?", "We went to the park.", ["To the park", "Went we park"], "It says who (we) and what they did."],
  ]),
  step("PUNC", 0, "Capital letters and full stops", "Know where a sentence starts and stops", ["AC9EFLA09"], "Look at the very start and the very end.", [
    ["Which sentence is written correctly?", "My cat is black.", ["my cat is black.", "My cat is black"], "It starts with a capital letter and ends with a full stop."],
    ["What goes at the end of a telling sentence?", "a full stop", ["a capital letter", "a space"], "A full stop shows the sentence has ended."],
    ["Which name is written correctly?", "Sam", ["sam", "saM"], "Names start with a capital letter."],
    ["Which sentence is written correctly?", "I can run.", ["i can run.", "I can run"], "'I' is always a capital, and the sentence ends with a full stop."],
  ]),
  step("COMP", 0, "Understanding a short story", "Retell and answer questions about a short text", ["AC9EFLY05", "AC9EFLE02"], "Read it again and find the part that answers the question.", [
    ["Who is the story about?", "Pip", ["a cat", "Mum"], "The story says 'Pip is a little brown dog.'"],
    ["What does Pip like to do?", "dig in the sand", ["swim in the sea", "sleep all day"], "The story says 'Pip likes to dig in the sand.'"],
    ["What did Pip find?", "a red ball", ["a big bone", "a shoe"], "The story says 'Pip found a red ball.'"],
    ["How did Pip feel at the end?", "happy", ["sad", "cross"], "The story ends 'Pip was very happy.'"],
  ], "Pip is a little brown dog. Pip likes to dig in the sand. One day Pip dug a big hole. In the hole, Pip found a red ball. Pip was very happy."),

  // ── Year 1 ────────────────────────────────────────────────────────────────
  step("PHON", 1, "Blends and digraphs", "Read and spell words with blends and two-letter sounds", ["AC9E1LY09", "AC9E1LY11"], "Two letters can work together to make one sound.", [
    ["Which two letters make the first sound in 'ship'?", "sh", ["si", "hp"], "s and h together make the sound sh."],
    ["Which word starts with the blend 'st'?", "stop", ["shop", "spot"], "'Stop' starts with s and t together."],
    ["Which two letters make the last sound in 'much'?", "ch", ["uc", "mh"], "c and h together make the sound ch."],
    ["Which word has the sound 'th'?", "thin", ["tin", "fin"], "'Thin' starts with t and h making th."],
  ]),
  step("SPELL", 1, "Spelling common patterns", "Spell one- and two-syllable words with common patterns", ["AC9E1LY13", "AC9E1LY14", "AC9E1LY12"], "Break the word into parts and spell each part.", [
    ["Which word is spelt correctly?", "they", ["thay", "thei"], "'They' is spelt t-h-e-y."],
    ["Which word is spelt correctly?", "sister", ["sista", "sistur"], "sis-ter: the second part is spelt -ter."],
    ["How many syllables (beats) are in 'rabbit'?", "2", ["1", "3"], "rab-bit has two beats."],
    ["Which word is spelt correctly?", "because", ["becos", "becuase"], "'Because' is spelt b-e-c-a-u-s-e."],
  ]),
  step("GRAM", 1, "Naming, doing and describing words", "Tell nouns, verbs and adjectives apart", ["AC9E1LA07", "AC9E1LA06"], "Ask: is it a thing, an action, or a word that describes?", [
    ["Which word is a doing word (verb)? The frog jumps.", "jumps", ["frog", "the"], "'Jumps' is what the frog does."],
    ["Which word is a naming word (noun)? The tall tree fell.", "tree", ["tall", "fell"], "A tree is a thing, so 'tree' is a noun."],
    ["Which word describes (adjective)? I have a red kite.", "red", ["kite", "have"], "'Red' tells you what the kite is like."],
    ["Which word is a doing word (verb)? Mia eats an apple.", "eats", ["Mia", "apple"], "'Eats' is what Mia does."],
  ]),
  step("PUNC", 1, "Question marks and exclamation marks", "Choose the right mark to end a sentence", ["AC9E1LA10"], "Is it telling, asking, or said with strong feeling?", [
    ["Which mark ends this sentence? Where is my hat", "?", [".", "!"], "It asks something, so it needs a question mark."],
    ["Which mark ends this sentence? Look out", "!", ["?", ","], "It is a warning said with strong feeling."],
    ["Which sentence is a question?", "Can you swim?", ["I can swim.", "Swim with me!"], "It asks something and ends with a question mark."],
    ["Which mark ends this sentence? I have two brothers", ".", ["?", "!"], "It tells you something, so it ends with a full stop."],
  ]),
  step("VOCAB", 1, "Word families", "Build new words by adding endings", ["AC9E1LY15", "AC9E1LA09"], "Find the base word, then see what was added.", [
    ["Which word means more than one cat?", "cats", ["cat", "cat's"], "Adding s to 'cat' makes it mean more than one."],
    ["Which word shows it already happened? Yesterday I ___ home.", "walked", ["walk", "walking"], "Adding -ed shows it happened in the past."],
    ["What is the base word in 'playing'?", "play", ["lay", "ing"], "'Playing' is 'play' with -ing added."],
    ["Which word belongs to the same family as 'jump'?", "jumped", ["bump", "just"], "'Jumped' is 'jump' with -ed added."],
  ]),
  step("COMP", 1, "Finding answers in a text", "Find information and make a simple prediction", ["AC9E1LY05", "AC9E1LE03"], "Find the sentence that tells you.", [
    ["Where did Tess plant the seed?", "in a pot", ["in the park", "in a box"], "The text says she 'put it in a pot of soil'."],
    ["What did Tess do every day?", "gave the seed water", ["dug up the seed", "picked a flower"], "The text says 'Every day she gave it water.'"],
    ["What happened first?", "Tess planted the seed", ["A flower opened", "A green shoot came up"], "The seed was planted before anything grew."],
    ["What will Tess most likely do next?", "keep watering the plant", ["throw the plant away", "plant it in the sea"], "She has cared for it every day, so she will most likely keep doing so."],
  ], "Tess had a tiny seed. She put it in a pot of soil and set the pot by the window. Every day she gave it water. After a week, a green shoot came up. After a month, a yellow flower opened. Tess smiled at her flower."),

  // ── Year 2 ────────────────────────────────────────────────────────────────
  step("PHON", 2, "Vowel teams and silent letters", "Read and spell words with vowel digraphs and silent letters", ["AC9E2LY10", "AC9E2LY09"], "Some letters work in pairs, and some make no sound at all.", [
    ["Which letters make the long a sound in 'rain'?", "ai", ["ra", "in"], "In 'rain', a and i together say the long a sound."],
    ["Which letter is silent in 'knee'?", "k", ["n", "e"], "We say 'nee'; the k makes no sound."],
    ["Which word has the same vowel sound as 'boat'?", "home", ["hot", "book"], "'Boat' and 'home' both have the long o sound."],
    ["Which letter is silent in 'write'?", "w", ["r", "t"], "We say 'rite'; the w makes no sound."],
  ]),
  step("SPELL", 2, "Prefixes and suffixes", "Use prefixes and suffixes to read and spell words", ["AC9E2LY11", "AC9E2LY12"], "Look for a part added to the front or the end of a base word.", [
    ["What does 'unhappy' mean?", "not happy", ["very happy", "happy again"], "The prefix un- means 'not'."],
    ["Which is the correct spelling of 'hop' + 'ing'?", "hopping", ["hoping", "hopeing"], "After a short vowel, double the last letter before adding -ing."],
    ["What does 'redo' mean?", "do again", ["not do", "do before"], "The prefix re- means 'again'."],
    ["Which word means 'full of care'?", "careful", ["careless", "caring"], "The suffix -ful means 'full of'."],
  ]),
  step("GRAM", 2, "Joining ideas", "Join two ideas with a conjunction and build noun groups", ["AC9E2LA06", "AC9E2LA07"], "Read both parts and ask how they are linked.", [
    ["Which word best joins these? I was cold, ___ I put on a jumper.", "so", ["but", "or"], "'So' shows that putting on a jumper was the result of being cold."],
    ["Which word best joins these? I like apples, ___ I do not like pears.", "but", ["so", "and"], "'But' joins two ideas that are different."],
    ["Which group of words tells most about the dog?", "the small, fluffy dog", ["the dog", "a dog"], "The adjectives 'small' and 'fluffy' add detail to the noun."],
    ["Which word best joins these? We can walk, ___ we can ride our bikes.", "or", ["but", "so"], "'Or' gives a choice between two things."],
  ]),
  step("PUNC", 2, "Commas in lists and capitals for names", "Use commas in a list and capitals for proper nouns", ["AC9E2LA10"], "Commas go between the items of a list; special names get capitals.", [
    ["Which sentence uses commas correctly?", "I packed a hat, a towel and a drink.", ["I packed, a hat a towel and a drink.", "I packed a hat a towel, and a drink"], "Commas separate the items in the list."],
    ["Which words need capital letters? we went to perth on friday.", "We, Perth, Friday", ["We, went, perth", "Perth, on"], "The first word, place names and days start with capitals."],
    ["Which title is written correctly?", "The Lost Kitten", ["the lost kitten", "The lost kitten"], "The main words in a title start with capital letters."],
    ["Which sentence uses commas correctly?", "We saw emus, kangaroos and wombats.", ["We saw emus kangaroos, and wombats.", "We saw, emus kangaroos and wombats."], "A comma separates the first two items in the list."],
  ]),
  step("VOCAB", 2, "Choosing better words", "Choose more exact words to suit the purpose", ["AC9E2LA09", "AC9E2LA02"], "Which word gives the clearest picture?", [
    ["Which word is the strongest way to say 'big'?", "enormous", ["large", "okay"], "'Enormous' means very, very big."],
    ["Which word best fits? The tired puppy ___ slowly to its bed.", "plodded", ["zoomed", "leapt"], "'Plodded' means walked slowly and heavily, which suits a tired puppy."],
    ["Which word means nearly the same as 'happy'?", "cheerful", ["gloomy", "sleepy"], "'Cheerful' and 'happy' have nearly the same meaning."],
    ["Which word is the opposite of 'noisy'?", "quiet", ["loud", "busy"], "'Quiet' means making little sound."],
  ]),
  step("COMP", 2, "Reading between the lines", "Use clues in a text to work out what is not said", ["AC9E2LY05", "AC9E2LY03"], "What do the clues in the text tell you?", [
    ["What was the weather like?", "It was raining", ["It was hot and sunny", "It was snowing"], "Clues: grey clouds, an umbrella, puddles."],
    ["Why did Jai take his umbrella?", "He thought it would rain", ["He wanted to play with it", "It was a gift for his friend"], "He looked at the grey clouds before picking it up."],
    ["How do you know Jai enjoyed the walk?", "He laughed as he splashed", ["He ran home", "He lost a boot"], "Laughing shows he was having fun."],
    ["Why was this text written?", "to tell a story", ["to give instructions", "to sell umbrellas"], "It tells what happened to a character, so it is a story."],
  ], "Jai looked out at the grey clouds and picked up his umbrella. He pulled on his red boots too. On the way to school, he jumped in every puddle. He laughed as he splashed. By the time he got to the gate, his socks were wet, but he did not mind at all."),

  // ── Year 3 ────────────────────────────────────────────────────────────────
  step("SPELL", 3, "Base words, prefixes and tricky patterns", "Spell words using base words, prefixes, suffixes and less common patterns", ["AC9E3LY10", "AC9E3LY11", "AC9E3LY12"], "Find the base word and think about the rule for adding to it.", [
    ["Which is the correct spelling of 'happy' + 'ness'?", "happiness", ["happyness", "hapiness"], "Change the y to i before adding -ness."],
    ["Which word is spelt correctly?", "friend", ["freind", "frend"], "'Friend' has i before e."],
    ["Which is the correct plural of 'baby'?", "babies", ["babys", "babyes"], "Change the y to i and add -es."],
    ["Which word is spelt correctly?", "caught", ["cought", "cort"], "'Caught' uses the letter pattern -aught."],
  ]),
  step("GRAM", 3, "Verbs and tense", "Recognise verbs and keep tense consistent", ["AC9E3LA07", "AC9E3LA08", "AC9E3LA06"], "When does the action happen: before, now, or later?", [
    ["Which sentence is in the past tense?", "She painted a picture.", ["She paints a picture.", "She will paint a picture."], "'Painted' shows it has already happened."],
    ["Which verb is a thinking or feeling verb?", "wondered", ["climbed", "shouted"], "'Wondered' happens in the mind."],
    ["Which word fits? Tomorrow we ___ to the museum.", "will go", ["went", "gone"], "'Tomorrow' is in the future, so use 'will go'."],
    ["Which word is the verb? The old gate creaked loudly.", "creaked", ["gate", "loudly"], "'Creaked' is what the gate did."],
  ]),
  step("PUNC", 3, "Apostrophes", "Use apostrophes for contractions and to show ownership", ["AC9E3LA11"], "Is a letter missing, or does something belong to someone?", [
    ["Which is the short form of 'do not'?", "don't", ["dont", "do'nt"], "The apostrophe stands in for the missing o."],
    ["Which shows that the hat belongs to Ben?", "Ben's hat", ["Bens hat", "Bens' hat"], "Add 's to the owner's name."],
    ["What does 'she's' stand for in: She's at the shop.", "she is", ["she was", "she has gone"], "The apostrophe replaces the i in 'is'."],
    ["Which is the short form of 'we are'?", "we're", ["were", "we'r"], "The apostrophe stands in for the missing a."],
  ]),
  step("VOCAB", 3, "Topic words and words with two meanings", "Use topic words and choose the right meaning from the sentence", ["AC9E3LA10"], "Read the whole sentence to see which meaning fits.", [
    ["What does 'bat' mean here? A bat flew out of the cave at dusk.", "a flying animal", ["a stick for hitting a ball", "to blink"], "It flew out of a cave, so it is the animal."],
    ["Which word belongs with a text about weather?", "forecast", ["recipe", "goalkeeper"], "A forecast says what the weather will be."],
    ["What does 'bark' mean here? The bark was rough under her hand.", "the outside of a tree", ["the sound a dog makes", "a small boat"], "You can touch it and it is rough, so it is on a tree."],
    ["Which word belongs with a text about plants?", "roots", ["engine", "orbit"], "Roots are a part of a plant."],
  ]),
  step("COMP", 3, "Main idea and details", "Find the main idea and the details that support it", ["AC9E3LY05", "AC9E3LY04"], "Ask: what is most of the text about?", [
    ["What is this text mainly about?", "how wombats live", ["how to dig a tunnel", "animals of the world"], "Every sentence gives a fact about wombats."],
    ["When do wombats look for food?", "at night", ["at midday", "only in winter"], "The text says they 'come out at night to feed'."],
    ["Why does the text say a wombat's claws are useful?", "They help it dig burrows", ["They help it climb trees", "They help it swim"], "The text says its strong claws are used to dig."],
    ["Which detail shows that burrows are safe places?", "Wombats sleep there during the day", ["Wombats eat grass", "Wombats have short legs"], "They rest in their burrows, away from heat and danger."],
  ], "Wombats are strong, short-legged animals that live in Australia. They use their strong claws to dig long burrows under the ground. During the day, wombats sleep in their burrows, away from the heat. They come out at night to feed on grasses and roots. A wombat can move surprisingly fast when it needs to."),
  step("TEXT", 3, "Why a text was written", "Identify the purpose and audience of a text and how paragraphs organise it", ["AC9E3LY03", "AC9E3LA03", "AC9E3LA04"], "Is it trying to entertain, to inform or to persuade?", [
    ["A poster says: 'Everyone should ride a bike to school!' What is its purpose?", "to persuade", ["to entertain", "to explain how bikes work"], "It tries to get readers to agree and act."],
    ["A page tells how volcanoes form. What is its purpose?", "to inform", ["to persuade", "to entertain"], "It gives facts about a topic."],
    ["Why do writers start a new paragraph?", "to begin a new idea", ["to make the page longer", "to end the story"], "Each paragraph groups sentences about one idea."],
    ["Who is a picture book about a lost teddy most likely written for?", "young children", ["car mechanics", "university students"], "The topic and form suit young children."],
  ]),

  // ── Year 4 ────────────────────────────────────────────────────────────────
  step("SPELL", 4, "Homophones and doubled letters", "Spell homophones and words with double letters", ["AC9E4LY10", "AC9E4LY11", "AC9E4LY09"], "Homophones sound the same; the meaning decides the spelling.", [
    ["Which word fits? The children left ___ bags at the door.", "their", ["there", "they're"], "'Their' shows the bags belong to them."],
    ["Which word fits? It is ___ cold to swim today.", "too", ["to", "two"], "'Too' means 'more than is wanted'."],
    ["Which word is spelt correctly?", "running", ["runing", "runnning"], "Double the n after the short vowel before adding -ing."],
    ["Which word fits? I can ___ the ocean from here.", "see", ["sea", "se"], "'See' means to look; 'sea' is the ocean."],
  ]),
  step("GRAM", 4, "Complex sentences", "Recognise a main clause and a dependent clause", ["AC9E4LA06", "AC9E4LA09", "AC9E4LA08"], "Which part could stand alone as a sentence?", [
    ["Which part is the main clause? When the bell rang, the students packed up.", "the students packed up", ["When the bell rang", "the bell"], "It makes sense by itself; the other part does not."],
    ["Which word begins a dependent clause?", "because", ["and", "the"], "'Because' starts a clause that needs a main clause to finish the idea."],
    ["Which is a complex sentence?", "Although it was late, we kept reading.", ["It was late.", "It was late and we read."], "It has a main clause and a dependent clause starting with 'although'."],
    ["Which group of words tells when? We left after the game.", "after the game", ["We left", "the game"], "'After the game' is a phrase that tells when."],
  ]),
  step("PUNC", 4, "Punctuating speech", "Use quotation marks and commas for dialogue", ["AC9E4LA12", "AC9E4LA07"], "The spoken words, and their punctuation, sit inside the quotation marks.", [
    ["Which sentence is punctuated correctly?", "\"I found it,\" said Mai.", ["\"I found it\", said Mai.", "I found it, \"said Mai.\""], "The comma comes before the closing quotation mark."],
    ["Which is reported (indirect) speech?", "Tom said that he was hungry.", ["\"I am hungry,\" said Tom.", "Tom: I am hungry!"], "It tells what was said without using the exact words."],
    ["Which sentence is punctuated correctly?", "Dad asked, \"Who wants pancakes?\"", ["Dad asked \"who wants pancakes\"?", "Dad asked, \"Who wants pancakes\"?"], "The question mark belongs to the spoken words, inside the quotation marks."],
    ["What do quotation marks show?", "the exact words someone said", ["a word that is misspelt", "the end of a paragraph"], "They mark the start and end of the spoken words."],
  ]),
  step("VOCAB", 4, "Synonyms and antonyms", "Use synonyms and antonyms to widen word choice", ["AC9E4LA11"], "Synonyms mean nearly the same; antonyms mean the opposite.", [
    ["Which word is a synonym for 'brave'?", "courageous", ["fearful", "careless"], "'Courageous' means nearly the same as 'brave'."],
    ["Which word is an antonym for 'ancient'?", "modern", ["old", "historic"], "'Modern' is the opposite of 'ancient'."],
    ["Which word is a synonym for 'shouted'?", "yelled", ["whispered", "listened"], "'Yelled' means nearly the same as 'shouted'."],
    ["Which word is an antonym for 'generous'?", "selfish", ["kind", "giving"], "'Selfish' is the opposite of 'generous'."],
  ]),
  step("COMP", 4, "Cause and effect", "Explain why things happen in a text", ["AC9E4LY05", "AC9E4LY04"], "Look for words such as 'because', 'so' and 'as a result'.", [
    ["Why did the creek stop flowing?", "There had been no rain for months", ["A dam was built", "The frogs left"], "The text says the rain had not come for months."],
    ["What happened as a result of the dry creek?", "The frogs buried themselves in the mud", ["The frogs sang louder", "The birds built a nest"], "The frogs dug into the mud to wait."],
    ["What brought the frogs back out?", "a heavy storm", ["a warm day", "the sound of birds"], "After the storm filled the creek, the frogs came out."],
    ["Which word best describes the frogs?", "patient", ["careless", "noisy"], "They waited under the mud for months."],
  ], "For months, the rain did not come, and the creek slowly stopped flowing. Because there was no water, the frogs dug down into the cool mud and buried themselves. There they waited, hardly moving at all. Then one night a heavy storm rolled in. The creek filled again, and by morning the frogs had climbed out, calling loudly."),
  step("TEXT", 4, "Fact and opinion", "Tell objective facts from subjective opinions", ["AC9E4LA02", "AC9E4LY03"], "Could you check it, or is it what someone thinks or feels?", [
    ["Which sentence is a fact?", "Canberra is the capital of Australia.", ["Canberra is the best city.", "Everyone loves Canberra."], "It can be checked and shown to be true."],
    ["Which sentence is an opinion?", "Cricket is the most exciting sport.", ["A cricket team has eleven players.", "Cricket is played with a bat and ball."], "'Most exciting' is what someone thinks."],
    ["Which word signals an opinion?", "wonderful", ["wooden", "weekly"], "'Wonderful' judges something; it cannot be measured."],
    ["Which sentence is a fact?", "Water freezes at 0 degrees Celsius.", ["Winter is the worst season.", "Ice is prettier than snow."], "It can be tested and measured."],
  ]),

  // ── Year 5 ────────────────────────────────────────────────────────────────
  step("SPELL", 5, "Word building and unusual plurals", "Spell using base words, prefixes, suffixes and less common plurals", ["AC9E5LY08", "AC9E5LY09", "AC9E5LY10"], "Think about how the base word changes when something is added.", [
    ["What is the plural of 'leaf'?", "leaves", ["leafs", "leafes"], "Change the f to v and add -es."],
    ["Which word means 'able to be believed'?", "believable", ["believeable", "belivable"], "Drop the e from 'believe' before adding -able."],
    ["What is the plural of 'child'?", "children", ["childs", "childes"], "'Children' is an irregular plural."],
    ["What does the suffix -less do to 'hope'?", "makes it mean 'without hope'", ["makes it mean 'full of hope'", "makes it past tense"], "-less means 'without'."],
  ]),
  step("GRAM", 5, "Main and subordinate clauses", "Build complex sentences and expand noun groups", ["AC9E5LA05", "AC9E5LA06"], "A subordinate clause adds to the main clause and cannot stand alone.", [
    ["Which part is the subordinate clause? The match was cancelled because the oval was flooded.", "because the oval was flooded", ["The match was cancelled", "the oval"], "It starts with 'because' and cannot stand alone."],
    ["Which noun group gives the most detail?", "the rusty old bike with a bent wheel", ["the bike", "the old bike"], "Adjectives and a phrase after the noun add detail."],
    ["Which word could begin a subordinate clause?", "unless", ["but", "very"], "'Unless' is a subordinating conjunction."],
    ["Which sentence has a subordinate clause?", "If you hurry, you will catch the bus.", ["You hurried and caught the bus.", "Hurry up."], "'If you hurry' depends on the main clause."],
  ]),
  step("PUNC", 5, "Commas and possessive apostrophes", "Use commas after opening phrases and apostrophes for plural owners", ["AC9E5LA09"], "For plural owners ending in s, the apostrophe goes after the s.", [
    ["Which shows the bags belong to several girls?", "the girls' bags", ["the girl's bags", "the girls bags"], "For a plural ending in s, add the apostrophe after the s."],
    ["Which sentence uses a comma correctly?", "After the storm, the streets were flooded.", ["After, the storm the streets were flooded.", "After the storm the streets, were flooded."], "A comma follows the opening phrase."],
    ["Which shows the toys belong to the children?", "the children's toys", ["the childrens' toys", "the childrens toys"], "'Children' does not end in s, so add 's."],
    ["Which sentence uses a comma correctly?", "In the morning, we set off for the coast.", ["In the morning we, set off for the coast.", "In, the morning we set off for the coast."], "A comma follows the opening phrase 'In the morning'."],
  ]),
  step("VOCAB", 5, "Precise words", "Choose words that give exact meaning for the context", ["AC9E5LA08", "AC9E5LA02"], "Which word says exactly what is meant?", [
    ["Which word is most precise? The scientist ___ the results carefully.", "analysed", ["did", "looked"], "'Analysed' says exactly what a scientist does with results."],
    ["Which phrase shows the writer is not completely sure?", "it is likely that", ["it is certain that", "everyone knows that"], "'Likely' allows that it may not be so."],
    ["Which word is most precise? The river ___ through the narrow gorge.", "surged", ["went", "was"], "'Surged' shows fast, powerful movement."],
    ["Which word best replaces 'nice' in: We had a nice meal.", "delicious", ["okay", "big"], "'Delicious' says exactly what was good about the meal."],
  ]),
  step("COMP", 5, "Inferring and summarising", "Draw conclusions and sum up a text", ["AC9E5LY05", "AC9E5LY04"], "Put the clues together with what you already know.", [
    ["Why did Ms Okoro most likely start the garden?", "to bring the neighbours together", ["to sell vegetables", "to win a prize"], "The text says the street was quiet and people 'hardly spoke' before."],
    ["Which sentence best sums up the text?", "A shared garden turned strangers into friends.", ["Tomatoes are easy to grow.", "An empty block was sold."], "It covers the change the whole text describes."],
    ["What can you infer from 'the gate was never locked'?", "Everyone was welcome", ["The lock was broken", "The garden was unsafe"], "An unlocked gate suggests anyone may come in."],
    ["How did the street change?", "People began to talk and share", ["People moved away", "It became noisy and crowded"], "Neighbours swapped seeds and recipes."],
  ], "The empty block at the end of Wattle Street had been bare for years, and the neighbours hardly spoke to one another. Then Ms Okoro put up a sign: 'Garden here. Bring a spade.' At first only two families came. By spring there were beds of tomatoes, beans and herbs, and the gate was never locked. Soon neighbours who had never met were swapping seeds and recipes over the fence."),
  step("DEVICE", 5, "Similes, metaphors and personification", "Recognise figurative language and its effect", ["AC9E5LE04"], "Is one thing being compared with another, or given human qualities?", [
    ["Which is a simile?", "The lake was as smooth as glass.", ["The lake was glass.", "The lake was smooth."], "A simile compares using 'as' or 'like'."],
    ["Which is a metaphor?", "The classroom was a zoo.", ["The classroom was like a zoo.", "The classroom was noisy."], "A metaphor says one thing is another."],
    ["Which is personification?", "The wind whispered through the trees.", ["The wind was strong.", "The wind blew like a fan."], "Whispering is something people do."],
    ["What does 'her smile was sunshine' suggest?", "Her smile made people feel warm and happy", ["She was standing in the sun", "Her teeth were yellow"], "Sunshine is linked with warmth and happiness."],
  ]),

  // ── Year 6 ────────────────────────────────────────────────────────────────
  step("SPELL", 6, "Greek and Latin roots", "Use word origins to work out spelling and meaning", ["AC9E6LY09", "AC9E6LY08"], "Find the root and think of other words that share it.", [
    ["The root 'aqua' means water. Which word uses it?", "aquarium", ["acrobat", "acquire"], "An aquarium holds water for fish."],
    ["The root 'graph' means write. What is an autograph?", "a person's own signature", ["a drawing of a car", "a type of camera"], "auto (self) + graph (write)."],
    ["The root 'port' means carry. Which word means 'able to be carried'?", "portable", ["portrait", "portion"], "port (carry) + -able."],
    ["The prefix 'tele' means far. What does a telescope help you do?", "see things far away", ["hear quiet sounds", "write quickly"], "tele (far) + scope (look)."],
  ]),
  step("GRAM", 6, "Embedded clauses and careful verbs", "Use embedded clauses and well-chosen verbs and adverbs", ["AC9E6LA05", "AC9E6LA06"], "An embedded clause sits inside the sentence and adds detail about a noun.", [
    ["Which is the embedded clause? The bridge, which was built in 1932, spans the harbour.", "which was built in 1932", ["The bridge spans the harbour", "the harbour"], "It sits inside the sentence and tells more about the bridge."],
    ["Which verb gives the most exact meaning? The thief ___ across the roof.", "crept", ["went", "moved"], "'Crept' shows slow, quiet movement."],
    ["Which sentence has an embedded clause?", "The boy who found the wallet handed it in.", ["The boy found the wallet.", "The boy found it and handed it in."], "'who found the wallet' tells which boy."],
    ["Which adverb best sharpens the meaning? She answered ___ , without a pause.", "instantly", ["nicely", "sometimes"], "'Instantly' matches 'without a pause'."],
  ]),
  step("VOCAB", 6, "Emotive and figurative vocabulary", "Recognise words chosen to stir feeling", ["AC9E6LA08"], "Which word carries the strongest feeling?", [
    ["Which word is the most emotive? The fire ___ the forest.", "devastated", ["affected", "changed"], "'Devastated' carries a strong sense of loss."],
    ["Which phrase is an idiom meaning 'very easy'?", "a piece of cake", ["a slice of bread", "a cup of tea"], "'A piece of cake' is a common idiom for something easy."],
    ["A writer calls a plan 'reckless'. What feeling does the word create?", "disapproval", ["admiration", "boredom"], "'Reckless' suggests careless danger."],
    ["Which word makes a crowd sound threatening?", "mob", ["gathering", "audience"], "'Mob' suggests an angry, uncontrolled crowd."],
  ]),
  step("COMP", 6, "Comparing ideas and judging evidence", "Compare viewpoints and weigh the evidence in a text", ["AC9E6LY05", "AC9E6LY04", "AC9E6LY01"], "What does each side say, and what proof is given?", [
    ["What is the council's main reason for the change?", "to make the street safer for walkers", ["to raise money", "to help the shops close early"], "The council says the change will make the street safer for people on foot."],
    ["What worries the shop owners?", "fewer customers will come", ["more traffic will come", "the street will be too quiet to sleep"], "They fear customers who drive will go elsewhere."],
    ["Which statement is supported by evidence in the text?", "A similar street had more visitors after the change", ["Everyone agrees with the plan", "Cars are always dangerous"], "The text reports a count of visitors in a nearby town."],
    ["Which word best describes the tone of the text?", "balanced", ["angry", "mocking"], "It gives both views without taking a side."],
  ], "The council plans to close Market Street to cars on weekends. It says the change will make the street safer for people on foot. Some shop owners are worried that customers who drive will shop elsewhere. However, when a nearby town closed a similar street, a count showed that weekend visitors rose by a third. The council will decide next month."),
  step("TEXT", 6, "Objective and subjective language", "Identify bias and how language is chosen to persuade", ["AC9E6LA02", "AC9E6LY03", "AC9E6LA03"], "Is the writer reporting, or trying to sway you?", [
    ["Which sentence is objective?", "The park is two hectares in size.", ["The park is a disgraceful mess.", "Sadly, the park is far too small."], "It states something that can be measured."],
    ["Which sentence shows bias?", "Only a fool would oppose this brilliant plan.", ["The plan was approved by five votes to two.", "The plan will cost $2 million."], "It insults one side and praises the other without evidence."],
    ["Why might an advertisement use the phrase 'nine out of ten families'?", "to make the product seem widely trusted", ["to explain how the product is made", "to warn about the product"], "A statistic like this is used to persuade."],
    ["Which word makes a statement less forceful?", "perhaps", ["definitely", "must"], "'Perhaps' shows the writer is not certain."],
  ]),
  step("DEVICE", 6, "Sound and imagery", "Explain how sound devices and imagery create effects", ["AC9E6LE04"], "Read it aloud: what do you hear or picture?", [
    ["Which is an example of alliteration?", "slippery snakes slid silently", ["the snake moved quickly", "the snake was like a rope"], "The same starting sound is repeated."],
    ["Which word is an example of onomatopoeia?", "crash", ["quiet", "heavy"], "The word sounds like the noise it names."],
    ["'The golden wheat rippled like a slow sea.' Which sense does this image mostly appeal to?", "sight", ["taste", "smell"], "It helps the reader picture the wheat moving."],
    ["What effect does repeating a line in a poem usually have?", "It stresses an idea and builds rhythm", ["It shortens the poem", "It hides the meaning"], "Repetition draws attention and creates a beat."],
  ]),

  // ── Year 7 ────────────────────────────────────────────────────────────────
  step("SPELL", 7, "Spelling rules and word origins", "Use spelling rules and Greek and Latin roots", ["AC9E7LY08"], "Roots keep their spelling when they appear in other words.", [
    ["The root 'bio' means life. What is biology?", "the study of living things", ["the study of rocks", "the study of stars"], "bio (life) + -logy (study of)."],
    ["Which word is spelt correctly?", "necessary", ["neccessary", "necesary"], "One c and two s's."],
    ["The root 'chron' means time. What is a chronological list?", "one arranged in time order", ["one arranged by size", "one arranged by colour"], "'Chron' refers to time."],
    ["Which word is spelt correctly?", "separate", ["seperate", "separete"], "There is 'a rat' in 'separate'."],
  ]),
  step("GRAM", 7, "Sentence types and consistent tense", "Use complex and compound-complex sentences and keep tense consistent", ["AC9E7LA05", "AC9E7LA06"], "Count the independent clauses and look for any dependent ones.", [
    ["Which is a compound-complex sentence?", "When the rain stopped, we went outside and the dog chased the ball.", ["We went outside.", "We went outside and the dog chased the ball."], "It has two independent clauses and one dependent clause."],
    ["Which sentence keeps a consistent tense?", "She opened the door and stepped inside.", ["She opened the door and steps inside.", "She opens the door and stepped inside."], "Both verbs are in the past tense."],
    ["What does the dependent clause add? Although he was tired, he finished the race.", "a contrast with the main idea", ["the time of the race", "the place of the race"], "'Although' sets up a contrast."],
    ["Which sentence shifts tense incorrectly?", "The crowd cheered as the team runs on.", ["The crowd cheered as the team ran on.", "The crowd cheers as the team runs on."], "'Cheered' is past but 'runs' is present."],
  ]),
  step("PUNC", 7, "Colons and brackets", "Use colons and brackets to support meaning", ["AC9E7LA09"], "A colon introduces; brackets hold extra information.", [
    ["Which sentence uses a colon correctly?", "Bring three things: a hat, a towel and sunscreen.", ["Bring: three things a hat, a towel and sunscreen.", "Bring three things a hat: a towel and sunscreen."], "The colon introduces the list after a complete statement."],
    ["What do the brackets do here? The echidna (a monotreme) lays eggs.", "add extra information", ["show spoken words", "show ownership"], "The sentence still makes sense without the bracketed words."],
    ["Which sentence uses brackets correctly?", "Mount Kosciuszko (2228 m) is in New South Wales.", ["Mount (Kosciuszko 2228 m) is in New South Wales.", "(Mount Kosciuszko) 2228 m is in New South Wales."], "The extra detail sits in brackets after the name."],
    ["Which sentence uses a colon correctly?", "She had one goal: to finish the marathon.", ["She had: one goal to finish the marathon.", "She had one: goal to finish the marathon."], "The colon introduces an explanation of 'one goal'."],
  ]),
  step("VOCAB", 7, "Technical and everyday meanings", "Recognise words with specialist meanings in a subject", ["AC9E7LA08"], "The subject tells you which meaning is meant.", [
    ["In science, what does 'solution' mean?", "a mixture in which one substance is dissolved in another", ["the answer to a puzzle", "a decision made by a group"], "In chemistry, a solution is a dissolved mixture."],
    ["In mathematics, what does 'product' mean?", "the result of multiplying", ["something sold in a shop", "the result of adding"], "In maths, the product is the answer to a multiplication."],
    ["In geography, what does 'relief' describe?", "the height and shape of the land", ["a feeling after worry", "help given after a disaster"], "A relief map shows hills and valleys."],
    ["In science, what does 'cell' mean?", "the basic unit of living things", ["a small room in a prison", "a mobile phone"], "In biology, cells make up all living things."],
  ]),
  step("COMP", 7, "Reading for purpose and viewpoint", "Identify viewpoint and evaluate ideas in a text", ["AC9E7LY05", "AC9E7LY03", "AC9E7LY04"], "Whose view is this, and how does the writer support it?", [
    ["What is the writer's viewpoint?", "Schools should start later for teenagers", ["Teenagers should go to bed earlier", "School days should be longer"], "The writer argues for a later start."],
    ["Which evidence does the writer use?", "a study of sleep and test results", ["a personal story about being late", "a quote from a film"], "The writer refers to a study."],
    ["How is the argument organised?", "a claim, then evidence, then a response to an objection", ["a list of unrelated facts", "a story told in time order"], "It states a view, supports it, then answers the cost concern."],
    ["Which phrase shows the writer answering an opposing view?", "Some argue that buses would cost more", ["Teenagers need about nine hours", "In one study"], "It names the other side's point before replying."],
  ], "Teenagers need about nine hours of sleep, yet many schools begin before their bodies are ready to wake. In one study, schools that moved their start time to 9 am saw attendance and test results improve. Some argue that buses would cost more if timetables changed. But the cost of tired students who cannot concentrate is far greater. A later start is a simple change that would help students learn."),
  step("DEVICE", 7, "Layers of meaning", "Explain how literary devices create meaning in texts", ["AC9E7LE06", "AC9E7LE03"], "What does the device suggest beyond the literal words?", [
    ["A story opens with a storm on the day a family argues. What is the storm most likely doing?", "reflecting the mood of the characters", ["showing the season", "giving a weather report"], "Setting is often used to mirror feelings."],
    ["What is a symbol?", "an object that stands for a bigger idea", ["a word that sounds like a noise", "a comparison using 'like'"], "For example, a dove can stand for peace."],
    ["'I've told you a million times.' What device is this?", "hyperbole", ["simile", "alliteration"], "It is a deliberate exaggeration."],
    ["A narrator says 'What a lovely day' as rain floods the tent. What is this?", "irony", ["metaphor", "rhyme"], "The words mean the opposite of the situation."],
  ]),

  // ── Year 8 ────────────────────────────────────────────────────────────────
  step("SPELL", 8, "Spelling accurately", "Apply spelling knowledge to less familiar words", ["AC9E8LY08"], "Check the part of the word you are least sure of.", [
    ["Which word is spelt correctly?", "accommodate", ["acommodate", "accomodate"], "Two c's and two m's."],
    ["Which word is spelt correctly?", "rhythm", ["rythm", "rhythem"], "r-h-y-t-h-m, with no vowel letters other than y."],
    ["Which word is spelt correctly?", "definitely", ["definately", "definitly"], "It contains the word 'finite'."],
    ["Which word is spelt correctly?", "environment", ["enviroment", "environmant"], "Remember the n before -ment."],
  ]),
  step("GRAM", 8, "Nominalisation and clause structure", "Recognise nominalisation and varied clause structures", ["AC9E8LA06", "AC9E8LA05"], "Nominalisation turns a verb or adjective into a noun.", [
    ["Which is a nominalisation of 'decide'?", "decision", ["decided", "deciding"], "'Decision' is the noun formed from the verb."],
    ["Which sentence uses nominalisation?", "The destruction of the forest caused concern.", ["They destroyed the forest and people worried.", "The forest was big."], "'Destruction' turns the action into a thing."],
    ["What effect does nominalisation often have?", "It makes writing more formal and compact", ["It makes writing more chatty", "It adds rhyme"], "It packs an action into a noun, common in academic writing."],
    ["Which is a nominalisation of 'able'?", "ability", ["ably", "enable"], "'Ability' is the noun formed from the adjective."],
  ]),
  step("PUNC", 8, "Semicolons and dashes", "Use semicolons and dashes for effect and clarity", ["AC9E8LA09"], "A semicolon joins two closely related complete sentences.", [
    ["Which sentence uses a semicolon correctly?", "The tide was rising; we had to leave the beach.", ["The tide was rising; and leaving.", "The tide; was rising we had to leave."], "Each side of the semicolon could stand as a sentence."],
    ["What does the dash do here? There was only one thing left to do — run.", "adds emphasis to what follows", ["shows a missing letter", "shows spoken words"], "The dash creates a pause before the key word."],
    ["Which sentence uses a semicolon correctly?", "Some chose soccer; others chose netball.", ["Some chose; soccer others chose netball.", "Some chose soccer; and netball."], "It joins two related complete ideas."],
    ["Which punctuation can set off extra information in the middle of a sentence?", "a pair of dashes", ["a pair of full stops", "a pair of apostrophes"], "Dashes, like brackets or commas, can enclose an aside."],
  ]),
  step("VOCAB", 8, "Academic vocabulary", "Understand and use words common in academic texts", ["AC9E8LA08"], "These words tell you what kind of thinking is asked for.", [
    ["What does 'analyse' ask you to do?", "break something into parts and explain how they work", ["copy it out", "say whether you like it"], "To analyse is to examine the parts and how they relate."],
    ["What does 'evaluate' ask you to do?", "judge the worth of something using evidence", ["list its features", "retell it"], "To evaluate is to make a supported judgement."],
    ["What does 'significant' mean in a report?", "important enough to matter", ["very small", "hard to read"], "A significant result is one that matters."],
    ["Which word means 'to give reasons for a view'?", "justify", ["describe", "identify"], "To justify is to support with reasons."],
  ]),
  step("COMP", 8, "Reading critically", "Analyse how a writer organises ideas and evaluate them", ["AC9E8LY05", "AC9E8LY04", "AC9E8LY01"], "Separate what is claimed from what is shown.", [
    ["What is the central claim of the text?", "Reef damage can be slowed if action is taken", ["Reefs cannot be saved", "Tourists should be banned from reefs"], "The writer says the damage 'is not beyond repair'."],
    ["Which detail best supports the claim?", "Reefs with cleaner water recovered faster", ["Reefs are colourful", "Many people visit reefs"], "It is evidence that action makes a difference."],
    ["How does the final sentence position the reader?", "as someone who shares responsibility", ["as a bystander with no role", "as an expert"], "'The choice is ours' includes the reader."],
    ["What does the text show about its time?", "People are concerned about warming seas", ["People have no interest in the ocean", "Reefs were only just discovered"], "It was written when ocean warming was a public concern."],
  ], "When the sea grows too warm, corals turn white and may die. Scientists have recorded this more often in recent decades. Yet the damage is not beyond repair. Surveys found that reefs in areas with cleaner water recovered faster after a hot summer than reefs near polluted river mouths. What happens on land reaches the reef. The choice of what to do next is ours."),
  step("TEXT", 8, "How language positions readers", "Explain how language choices position an audience", ["AC9E8LE03", "AC9E8LY03", "AC9E8LA02"], "What does the writer want you to think or feel, and which words do the work?", [
    ["A headline reads 'Heroes brave floodwaters'. How are readers positioned?", "to admire the rescuers", ["to doubt the rescuers", "to fear the rescuers"], "'Heroes' and 'brave' invite admiration."],
    ["Which choice of words makes a group seem less trustworthy?", "so-called experts", ["leading experts", "the experts"], "'So-called' casts doubt on them."],
    ["Why might a charity letter address the reader as 'you'?", "to make the appeal feel personal", ["to seem formal", "to save space"], "Direct address involves the reader."],
    ["Which is an example of inclusive language?", "We all want safer streets.", ["They want safer streets.", "Streets are unsafe."], "'We all' places the reader on the writer's side."],
  ]),

  // ── Year 9 ────────────────────────────────────────────────────────────────
  step("GRAM", 9, "Abstract nouns and sentence variety", "Use abstract nouns and vary sentence structure for effect", ["AC9E9LA06", "AC9E9LA05"], "Short sentences hit hard; long ones build detail.", [
    ["Which is an abstract noun?", "justice", ["judge", "courtroom"], "Justice is an idea, not something you can touch."],
    ["What is the usual effect of a very short sentence after several long ones?", "It creates emphasis", ["It slows the reader down", "It adds description"], "The sudden change draws attention."],
    ["Which sentence summarises an idea with an abstract noun?", "Their generosity changed the town.", ["They gave money and the town changed.", "The town was big."], "'Generosity' names the quality as a thing."],
    ["Which sentence begins with a dependent clause for variety?", "Before the sun rose, the fishers had already left.", ["The fishers left early.", "The fishers had left and the sun rose."], "It opens with 'Before the sun rose'."],
  ]),
  step("PUNC", 9, "Quoting and citing", "Punctuate quotations and references correctly", ["AC9E9LA09"], "Show exactly which words are borrowed and where they came from.", [
    ["Which sentence quotes a source correctly?", "Lee (2021) argues that 'reading builds empathy'.", ["Lee 2021 argues that reading builds empathy'.", "'Lee (2021)' argues that reading builds empathy."], "The author, year and quotation marks are all in place."],
    ["What do three dots (…) show inside a quotation?", "words have been left out", ["the writer paused", "the quotation is wrong"], "An ellipsis marks an omission."],
    ["Why are square brackets used inside a quotation?", "to show a word the writer has added or changed", ["to show a shout", "to show a title"], "Square brackets mark changes to the original."],
    ["Where does a reference list usually appear?", "at the end of the text", ["in the title", "in the first sentence"], "Full details of sources are listed at the end."],
  ]),
  step("VOCAB", 9, "Style, mood and tone", "Analyse how vocabulary creates style, mood and tone", ["AC9E9LA08"], "Tone is the writer's attitude; mood is the feeling created.", [
    ["Which word gives a formal tone?", "commence", ["kick off", "get going"], "'Commence' is the formal choice."],
    ["'Fog crept through the silent, empty streets.' What mood is created?", "eerie", ["cheerful", "busy"], "'Crept', 'silent' and 'empty' build unease."],
    ["Which sentence has a sarcastic tone?", "Oh, wonderful, another flat tyre.", ["We have a flat tyre.", "The tyre needs changing."], "The praise is clearly not meant."],
    ["Which word choice makes a report sound more objective?", "stated", ["ranted", "whined"], "'Stated' reports without judging."],
  ]),
  step("COMP", 9, "Analysing arguments", "Analyse how ideas are organised and evaluate reasoning", ["AC9E9LY05", "AC9E9LY04", "AC9E9LY01"], "Is the conclusion actually supported by the evidence given?", [
    ["What is the weakness in the first speaker's reasoning?", "One example is used to judge everyone", ["Too many statistics are given", "No opinion is given"], "A single case is treated as proof about all young people."],
    ["Which statement in the text is best supported?", "Volunteering among under-25s has risen", ["Young people are lazy", "Older people never volunteer"], "It rests on survey figures over several years."],
    ["How does the writer organise the text?", "a common belief, then evidence against it", ["a story in time order", "a list of instructions"], "It states a claim and then tests it."],
    ["What is the writer's attitude to the stereotype?", "sceptical", ["approving", "amused"], "The writer says it 'does not survive a look at the figures'."],
  ], "'Young people today do not care about their communities,' a caller told the radio host, describing a teenager who had ignored her at a bus stop. It is a common belief, but it does not survive a look at the figures. National surveys over several years show that volunteering among people under 25 has risen, while it has fallen in some older groups. One rude teenager is an anecdote. Thousands of volunteers are a pattern."),
  step("TEXT", 9, "Perspective and evaluation", "Analyse how language represents a perspective", ["AC9E9LY03", "AC9E9LA02", "AC9E9LA03"], "Whose voice is heard, and whose is left out?", [
    ["A report quotes only mine owners about a new mine. What is missing?", "the views of local residents and others affected", ["the name of the mine", "the date"], "Only one perspective is represented."],
    ["Which sentence evaluates indirectly?", "The minister was, as ever, unavailable for comment.", ["The minister did not comment.", "The minister is bad."], "'As ever' hints at criticism without stating it."],
    ["What does it mean to subvert a text structure?", "to use a familiar form in an unexpected way", ["to copy it exactly", "to shorten it"], "For example, a fairy tale in which the dragon is the hero."],
    ["Which word reveals approval of a decision?", "bold", ["rash", "reckless"], "'Bold' praises; 'rash' and 'reckless' criticise."],
  ]),
  step("DEVICE", 9, "Devices and their effects", "Analyse how literary devices shape meaning", ["AC9E9LE05", "AC9E9LE03"], "Name the device, then say what it makes the reader think or feel.", [
    ["What is foreshadowing?", "a hint about what will happen later", ["a jump back in time", "a comparison"], "It prepares the reader for a later event."],
    ["A character who starts out selfish ends by sacrificing everything. What does this show?", "character development", ["setting", "rhyme scheme"], "The character changes across the text."],
    ["What is an extended metaphor?", "a comparison carried through several lines or a whole text", ["a very long sentence", "a repeated sound"], "The same comparison is developed at length."],
    ["What is the effect of a first-person narrator?", "The reader sees events through one character's eyes", ["The reader knows every character's thoughts", "There is no point of view"], "'I' limits the story to one viewpoint."],
  ]),

  // ── Year 10 ───────────────────────────────────────────────────────────────
  step("SPELL", 10, "Spelling for effect", "Use the spelling system accurately and recognise deliberate changes", ["AC9E10LY08"], "Is the unusual spelling a mistake or a choice?", [
    ["Why might an advertisement spell 'quick' as 'kwik'?", "to catch attention and seem playful", ["because the writer cannot spell", "to seem formal"], "Brands change spelling on purpose for effect."],
    ["Which word is spelt correctly?", "conscientious", ["consciencious", "conscientous"], "It is built on 'conscience' with -tious."],
    ["Which word is spelt correctly?", "privilege", ["priviledge", "privelege"], "There is no d in 'privilege'."],
    ["A novel writes a character's speech as 'gonna' and 'dunno'. Why?", "to show how the character speaks", ["to shorten the book", "to confuse the reader"], "Non-standard spelling can show voice."],
  ]),
  step("GRAM", 10, "Syntax and style", "Analyse how sentence structure creates meaning and style", ["AC9E10LA05", "AC9E10LA06", "AC9E10LA04"], "Where in the sentence does the key information fall?", [
    ["'Into the dark water, without a sound, slipped the seal.' What is the effect of the word order?", "It delays the subject to build suspense", ["It makes the sentence clearer", "It makes it informal"], "The subject arrives last."],
    ["What is the effect of the passive voice in 'Mistakes were made'?", "It hides who was responsible", ["It names who was responsible", "It adds excitement"], "No one is named as doing the action."],
    ["What is parallel structure?", "repeating the same grammatical pattern", ["using two languages", "writing in columns"], "For example: 'to plan, to build, to finish'."],
    ["Why might a writer use a one-sentence paragraph?", "to make an idea stand out", ["to hide an idea", "to give extra detail"], "Isolation gives the sentence weight."],
  ]),
  step("VOCAB", 10, "Precise academic and technical vocabulary", "Use technical and academic vocabulary with precision", ["AC9E10LA08", "AC9E10LA01"], "Choose the word that says exactly what the evidence allows.", [
    ["Which verb claims the least? The data ___ a link between sleep and mood.", "suggest", ["prove", "guarantee"], "'Suggest' is cautious; 'prove' claims certainty."],
    ["What does 'ambiguous' mean?", "open to more than one meaning", ["completely clear", "very large"], "An ambiguous statement can be read in different ways."],
    ["Which term avoids excluding people?", "firefighters", ["firemen", "the fire boys"], "It includes everyone who does the job."],
    ["What does 'implicit' mean?", "suggested but not stated directly", ["stated in full", "illegal"], "An implicit meaning must be inferred."],
  ]),
  step("COMP", 10, "Evaluating texts", "Compare and evaluate arguments and the evidence behind them", ["AC9E10LY05", "AC9E10LY04", "AC9E10LY01"], "Check each claim against the evidence offered for it.", [
    ["What assumption does the company's statement rely on?", "that hours worked and work done are the same thing", ["that workers dislike weekends", "that customers are unhappy"], "It treats fewer hours as less output."],
    ["Which evidence most strengthens the case for the trial?", "Output stayed level while sick days fell", ["Workers enjoyed long weekends", "Other firms were curious"], "It is measured evidence about results."],
    ["What limits the conclusions that can be drawn?", "The trial was small and lasted six months", ["The trial was popular", "The report was short"], "A small, short trial may not apply widely."],
    ["Which best describes the writer's conclusion?", "cautiously positive", ["strongly opposed", "indifferent"], "The writer calls the results 'promising' and asks for larger trials."],
  ], "A software firm of forty staff tried a four-day week for six months. Managers had warned that fewer hours must mean less work done. The firm's own figures told a different story: output stayed level, and sick days fell by a quarter. The results are promising, though a single small company over half a year cannot settle the matter. Larger and longer trials would show whether the pattern holds."),
  step("TEXT", 10, "Values and assumptions in texts", "Evaluate how language reveals values, explicitly and implicitly", ["AC9E10LY03", "AC9E10LA02", "AC9E10LA03"], "What does the text take for granted?", [
    ["An article calls a wetland 'unused land'. What value does this reveal?", "Land matters only if people use it", ["Wetlands are sacred", "Land should never be built on"], "'Unused' ignores the wetland's natural role."],
    ["Which sentence states a value explicitly?", "Honesty matters more than winning.", ["She returned the extra change.", "The match ended in a draw."], "It says outright what is valued."],
    ["A travel brochure shows only beaches and resorts. What is left out?", "the everyday life of local people", ["the weather", "the price"], "What is omitted also shapes the picture."],
    ["What does evaluating a text's effectiveness involve?", "judging how well it achieves its purpose for its audience", ["counting its words", "retelling it"], "Effectiveness depends on purpose and audience."],
  ]),
  step("DEVICE", 10, "Voice and literary style", "Compare and evaluate voice and literary devices", ["AC9E10LE06", "AC9E10LE05", "AC9E10LE03"], "Voice is the personality you hear behind the words.", [
    ["What creates a narrator's 'voice'?", "word choice, sentence rhythm and attitude", ["the size of the print", "the number of chapters"], "Voice comes from how the narrator speaks and sees."],
    ["What is an unreliable narrator?", "one whose account the reader has reason to doubt", ["one who speaks in rhyme", "one who knows everything"], "The reader must read between the lines."],
    ["What is an intertextual reference?", "a link to another text", ["a footnote", "a chapter title"], "For example, a story that echoes a well-known myth."],
    ["What is an allegory?", "a story in which characters and events stand for wider ideas", ["a list of characters", "a poem with no rhyme"], "The surface story carries a second meaning."],
  ]),
];

/** Each step's practice bank as Items, with the step's own hint; the right option moves about. */
function withPractice(s: StepDef): StepDef {
  const bank = ENGLISH_PRACTICE[codeOf(s)];
  if (!bank) return s;
  const hint = s.items(0)[0].hint;
  return { ...s, practice: bank.map(([question, correct, wrong, why], i) => choice(i * 2 + 1, question, correct, wrong, hint, why)) };
}

/** Two steps of one topic in the same year are lettered A, B… in teaching order. */
export const ENGLISH_STEPS: StepDef[] = STEPS.map((s, i) => {
  const earlier = STEPS.slice(0, i).filter((o) => o.topic === s.topic && o.year === s.year).length;
  return withPractice(earlier === 0 ? s : { ...s, letter: String.fromCharCode(65 + earlier) });
});

/** A practice bank holds at least this many questions. */
export const PRACTICE_MIN = 6;

/** What is wrong with a step's practice bank (LP-14); empty when it is sound. */
export function practiceProblems(s: StepDef): string[] {
  const bank = s.practice ?? [];
  const problems: string[] = [];
  if (bank.length < PRACTICE_MIN) problems.push(`${codeOf(s)}: needs at least ${PRACTICE_MIN} practice questions, has ${bank.length}`);
  const check = new Set(Array.from({ length: 4 }, (_, v) => s.items(v)).flat().map((i) => questionKey(i.question, i.options)));
  const seen = new Set<string>();
  for (const { question, options } of bank) {
    const k = questionKey(question, options);
    if (check.has(k)) problems.push(`${codeOf(s)}: "${question}" is a Quick Check question`);
    if (seen.has(k)) problems.push(`${codeOf(s)}: "${question}" is in the bank twice`);
    seen.add(k);
  }
  return problems;
}
