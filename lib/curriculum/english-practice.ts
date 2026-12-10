// @featuretrace:lesson-plans — LP-14: each English step's practice bank, kept apart from its Quick Check (pack Stretch tier, Practice Sheet).
// Layer: domain
// Data flow: ENGLISH_PRACTICE → english.ts (StepDef.practice) → packWorksheet / practiceSheetItems (global)
// Related: lib/curriculum/english.ts
//          lib/curriculum/paper-pack.ts
// Tests: tests/api/english-practice.test.ts
//
// Written for AetherLearn. Each bank matches its step's v9.0 codes and the kind and level of its Quick Check, and never
// repeats a Quick Check question (practiceProblems() checks). Reading steps ask about the step's own passage.
import type { Q } from "./english";

/** Step code → practice questions: [question, correct answer, wrong answers, why the answer is right]. */
export const ENGLISH_PRACTICE: Readonly<Record<string, Q[]>> = {
  // ── Foundation ────────────────────────────────────────────────────────────
  "EN-PHON-FA": [
    ["Which word starts with the same sound as 'fish'?", "fan", ["dish", "wet"], "'Fish' and 'fan' both start with the sound f."],
    ["Which letter makes the first sound in 'top'?", "t", ["o", "p"], "'Top' starts with the sound t."],
    ["Which word rhymes with 'pig'?", "wig", ["pin", "bag"], "'Pig' and 'wig' both end in -ig."],
    ["Which word starts with the sound m?", "milk", ["nut", "lid"], "'Milk' starts with m; 'nut' starts with n and 'lid' with l."],
    ["Which letter makes the first sound in 'red'?", "r", ["e", "d"], "'Red' starts with the sound r."],
    ["Which word rhymes with 'hen'?", "ten", ["hat", "hug"], "'Hen' and 'ten' both end in -en."],
    ["Which word starts with the same sound as 'leg'?", "lamp", ["egg", "peg"], "'Leg' and 'lamp' both start with the sound l."],
  ],
  "EN-PHON-FB": [
    ["Blend the sounds: c – a – t. Which word is it?", "cat", ["cot", "act"], "c, a, t said together make 'cat'."],
    ["What is the first sound in 'bus'?", "b", ["u", "s"], "'Bus' starts with the sound b."],
    ["Blend the sounds: h – o – p. Which word is it?", "hop", ["hip", "pot"], "h, o, p said together make 'hop'."],
    ["How many sounds are in the word 'net'?", "3", ["2", "4"], "n – e – t is three sounds."],
    ["What is the last sound in 'bed'?", "d", ["b", "e"], "'Bed' ends with the sound d."],
    ["What is the middle sound in 'sun'?", "u", ["s", "n"], "s – u – n: the sound in the middle is u."],
    ["Blend the sounds: r – u – g. Which word is it?", "rug", ["rag", "gum"], "r, u, g said together make 'rug'."],
  ],
  "EN-SPELL-FA": [
    ["Which word is spelt correctly?", "was", ["wos", "waz"], "'Was' is a tricky word: w-a-s."],
    ["Which word fits? I can ___ a bird.", "see", ["se", "sea"], "'See' (with your eyes) is spelt s-e-e."],
    ["Which word is spelt correctly?", "my", ["mi", "mie"], "'My' is spelt m-y."],
    ["Which word fits? ___ is my mum.", "She", ["Shee", "Sh"], "'She' is spelt s-h-e."],
    ["Which word is spelt correctly?", "come", ["cum", "kom"], "'Come' is a tricky word: c-o-m-e."],
    ["Which word fits? Look at ___!", "me", ["mee", "mi"], "'Me' is spelt m-e."],
  ],
  "EN-GRAM-FA": [
    ["Which one is a whole sentence?", "The bird can sing.", ["The bird", "Sing can the"], "'The bird can sing.' says who and what it does."],
    ["How many words are in this sentence? The sun is hot.", "4", ["3", "5"], "The – sun – is – hot is four words."],
    ["Which word is missing? I ___ my teeth.", "brush", ["teeth", "my"], "'I brush my teeth' makes sense."],
    ["Which one is a whole sentence?", "Mum made a cake.", ["A big cake", "Made cake Mum"], "It says who (Mum) and what she did."],
    ["How many words are in this sentence? We play in the sand.", "5", ["4", "6"], "We – play – in – the – sand is five words."],
    ["Which word is missing? The fish ___ in the water.", "swims", ["water", "fish"], "'The fish swims in the water' makes sense."],
  ],
  "EN-PUNC-FA": [
    ["Which sentence is written correctly?", "The sun is up.", ["the sun is up.", "The sun is up"], "It starts with a capital letter and ends with a full stop."],
    ["What goes at the start of a sentence?", "a capital letter", ["a full stop", "a number"], "Every sentence starts with a capital letter."],
    ["Which name is written correctly?", "Ben", ["ben", "bEn"], "Names start with a capital letter."],
    ["Which sentence is written correctly?", "We like dogs.", ["we like dogs.", "We like dogs"], "It starts with a capital letter and ends with a full stop."],
    ["Which name is written correctly?", "Lily", ["lily", "liLy"], "A name starts with a capital letter and the rest are small letters."],
    ["Which sentence is written correctly?", "I see a bee.", ["I see a bee", "i see a bee."], "'I' is always a capital, and the sentence ends with a full stop."],
  ],
  "EN-COMP-FA": [
    ["What colour is Pip?", "brown", ["red", "black"], "The story says 'Pip is a little brown dog.'"],
    ["What kind of animal is Pip?", "a dog", ["a cat", "a bird"], "The story says Pip is a dog."],
    ["Where does Pip like to dig?", "in the sand", ["in the mud", "in the garden bed"], "The story says 'Pip likes to dig in the sand.'"],
    ["What did Pip dig one day?", "a big hole", ["a little hole", "a long path"], "The story says 'One day Pip dug a big hole.'"],
    ["Where was the ball?", "in the hole", ["in the sea", "in a box"], "The story says 'In the hole, Pip found a red ball.'"],
    ["What colour was the ball?", "red", ["brown", "blue"], "The story says Pip found a red ball."],
  ],

  // ── Year 1 ────────────────────────────────────────────────────────────────
  "EN-PHON-1A": [
    ["Which two letters make the first sound in 'chip'?", "ch", ["ci", "hp"], "c and h together make the sound ch."],
    ["Which word starts with the blend 'fl'?", "flag", ["frog", "fig"], "'Flag' starts with f and l together."],
    ["Which two letters make the last sound in 'fish'?", "sh", ["is", "fh"], "s and h together make the sound sh."],
    ["Which word has the sound 'ck' at the end?", "duck", ["dug", "dusk"], "'Duck' ends with c and k making one sound."],
    ["Which word starts with the blend 'cr'?", "crab", ["cab", "clap"], "'Crab' starts with c and r together."],
    ["Which two letters make the last sound in 'ring'?", "ng", ["ri", "in"], "n and g together make the sound ng."],
  ],
  "EN-SPELL-1A": [
    ["Which word is spelt correctly?", "were", ["wer", "whir"], "'Were' is spelt w-e-r-e."],
    ["Which word is spelt correctly?", "garden", ["gardin", "gardn"], "gar-den: the second part is spelt -den."],
    ["How many syllables (beats) are in 'elephant'?", "3", ["2", "4"], "el-e-phant has three beats."],
    ["Which word is spelt correctly?", "friend", ["frend", "freind"], "'Friend' is spelt f-r-i-e-n-d."],
    ["Which word is spelt correctly?", "little", ["littel", "litle"], "lit-tle: double t, and the end is spelt -le."],
    ["How many syllables (beats) are in 'dog'?", "1", ["2", "3"], "'Dog' is said in one beat."],
  ],
  "EN-GRAM-1A": [
    ["Which word is a doing word (verb)? The baby cries.", "cries", ["baby", "the"], "'Cries' is what the baby does."],
    ["Which word is a naming word (noun)? The fast car stopped.", "car", ["fast", "stopped"], "A car is a thing, so 'car' is a noun."],
    ["Which word describes (adjective)? We saw a huge whale.", "huge", ["whale", "saw"], "'Huge' tells you what the whale is like."],
    ["Which word is a doing word (verb)? Dad cooks dinner.", "cooks", ["Dad", "dinner"], "'Cooks' is what Dad does."],
    ["Which word is a naming word (noun)? The little bee buzzed.", "bee", ["little", "buzzed"], "A bee is a living thing, so 'bee' is a noun."],
    ["Which word describes (adjective)? She wore a soft jumper.", "soft", ["jumper", "wore"], "'Soft' tells you what the jumper is like."],
  ],
  "EN-PUNC-1A": [
    ["Which mark ends this sentence? What is your name", "?", [".", "!"], "It asks something, so it needs a question mark."],
    ["Which mark ends this sentence? Watch out for the car", "!", ["?", ","], "It is a warning said with strong feeling."],
    ["Which sentence is a question?", "Do you like cake?", ["I like cake.", "Eat your cake!"], "It asks something and ends with a question mark."],
    ["Which mark ends this sentence? My dog has a long tail", ".", ["?", "!"], "It tells you something, so it ends with a full stop."],
    ["Which mark ends this sentence? Hooray, we won", "!", ["?", "."], "It is said with strong feeling, so it ends with an exclamation mark."],
    ["Which mark ends this sentence? How old are you", "?", ["!", "."], "It asks something, so it needs a question mark."],
  ],
  "EN-VOCAB-1A": [
    ["Which word means more than one dog?", "dogs", ["dog", "dog's"], "Adding s to 'dog' makes it mean more than one."],
    ["Which word shows it already happened? Last week we ___ a tree.", "climbed", ["climb", "climbing"], "Adding -ed shows it happened in the past."],
    ["What is the base word in 'kicked'?", "kick", ["kic", "ed"], "'Kicked' is 'kick' with -ed added."],
    ["Which word belongs to the same family as 'help'?", "helping", ["yelp", "hello"], "'Helping' is 'help' with -ing added."],
    ["Which word means more than one hat?", "hats", ["hat", "hat's"], "Adding s to 'hat' makes it mean more than one."],
    ["What is the base word in 'jumping'?", "jump", ["jum", "ping"], "'Jumping' is 'jump' with -ing added."],
  ],
  "EN-COMP-1A": [
    ["What did Tess have at the start?", "a tiny seed", ["a big tree", "a red flower"], "The text begins 'Tess had a tiny seed.'"],
    ["Where did Tess put the pot?", "by the window", ["under the bed", "in the garden"], "The text says she 'set the pot by the window'."],
    ["What came up after a week?", "a green shoot", ["a yellow flower", "a red ball"], "The text says 'After a week, a green shoot came up.'"],
    ["What colour was the flower?", "yellow", ["green", "red"], "The text says 'a yellow flower opened'."],
    ["How long did it take for the flower to open?", "a month", ["a day", "a week"], "The text says 'After a month, a yellow flower opened.'"],
    ["How did Tess feel about her flower?", "pleased", ["angry", "scared"], "She smiled at it, so she was pleased."],
  ],

  // ── Year 2 ────────────────────────────────────────────────────────────────
  "EN-PHON-2A": [
    ["Which letters make the long e sound in 'sheep'?", "ee", ["sh", "ep"], "In 'sheep', the two e's together say the long e sound."],
    ["Which letter is silent in 'lamb'?", "b", ["l", "m"], "We say 'lam'; the b makes no sound."],
    ["Which word has the same vowel sound as 'night'?", "kite", ["knit", "nest"], "'Night' and 'kite' both have the long i sound."],
    ["Which letter is silent in 'knock'?", "k", ["n", "c"], "We say 'nock'; the k makes no sound."],
    ["Which letters make the long o sound in 'snow'?", "ow", ["sn", "no"], "In 'snow', o and w together say the long o sound."],
    ["Which word has the same vowel sound as 'play'?", "cake", ["cat", "pole"], "'Play' and 'cake' both have the long a sound."],
  ],
  "EN-SPELL-2A": [
    ["What does 'unlock' mean?", "open the lock", ["lock again", "lock tightly"], "The prefix un- undoes the action, so 'unlock' means to open what was locked."],
    ["Which is the correct spelling of 'run' + 'ing'?", "running", ["runing", "runeing"], "After a short vowel, double the last letter before adding -ing."],
    ["What does 'replay' mean?", "play again", ["not play", "play before"], "The prefix re- means 'again'."],
    ["Which word means 'without help'?", "helpless", ["helpful", "helper"], "The suffix -less means 'without'."],
    ["Which is the correct spelling of 'make' + 'ing'?", "making", ["makeing", "makking"], "Drop the silent e before adding -ing."],
    ["What does 'unkind' mean?", "not kind", ["very kind", "kind again"], "The prefix un- means 'not'."],
  ],
  "EN-GRAM-2A": [
    ["Which word best joins these? It was late, ___ we went to bed.", "so", ["but", "or"], "'So' shows that going to bed was the result of it being late."],
    ["Which word best joins these? The sun was out, ___ it was still cold.", "but", ["so", "or"], "'But' joins two ideas that are different."],
    ["Which group of words tells most about the cat?", "the old, sleepy cat", ["the cat", "a cat"], "The adjectives 'old' and 'sleepy' add detail to the noun."],
    ["Which word best joins these? Would you like milk ___ juice?", "or", ["but", "so"], "'Or' gives a choice between two things."],
    ["Which word best joins these? I fed the dog ___ I fed the cat.", "and", ["but", "or"], "'And' adds one idea to another."],
    ["Which group of words tells most about the tree?", "a tall, shady gum tree", ["a tree", "the tree"], "'Tall', 'shady' and 'gum' all add detail to the noun 'tree'."],
  ],
  "EN-PUNC-2A": [
    ["Which sentence uses commas correctly?", "I like red, blue and green.", ["I like, red blue and green.", "I like red blue, and green"], "Commas separate the items in the list."],
    ["Which words need capital letters? my friend lives in darwin.", "My, Darwin", ["My, friend", "Darwin, lives"], "The first word and the place name start with capitals."],
    ["Which title is written correctly?", "The Big Storm", ["the big storm", "The big storm"], "The main words in a title start with capital letters."],
    ["Which sentence uses commas correctly?", "We ate pies, chips and fruit.", ["We ate pies chips, and fruit.", "We ate, pies chips and fruit."], "A comma separates the first two items in the list."],
    ["Which words need capital letters? on monday, zoe went swimming.", "On, Monday, Zoe", ["On, went", "Monday, swimming"], "The first word, days and people's names start with capitals."],
    ["Which name is written correctly?", "Uluru", ["uluru", "ULuru"], "The name of a place is a proper noun, so it starts with a capital letter."],
  ],
  "EN-VOCAB-2A": [
    ["Which word is the strongest way to say 'small'?", "tiny", ["little", "short"], "'Tiny' means very, very small."],
    ["Which word best fits? The excited children ___ across the playground.", "raced", ["crept", "dawdled"], "'Raced' means ran very fast, which suits excited children."],
    ["Which word means nearly the same as 'sad'?", "unhappy", ["glad", "silly"], "'Unhappy' and 'sad' have nearly the same meaning."],
    ["Which word is the opposite of 'empty'?", "full", ["bare", "open"], "'Full' means holding as much as it can."],
    ["Which word is the strongest way to say 'cold'?", "freezing", ["cool", "chilly"], "'Freezing' means very, very cold."],
    ["Which word means nearly the same as 'shout'?", "yell", ["whisper", "smile"], "'Yell' and 'shout' have nearly the same meaning."],
  ],
  "EN-COMP-2A": [
    ["What did Jai look at before he left?", "the grey clouds", ["the clock", "his red boots"], "The text begins 'Jai looked out at the grey clouds'."],
    ["Where was Jai going?", "to school", ["to the shops", "to the beach"], "The text says 'On the way to school'."],
    ["What colour were Jai's boots?", "red", ["grey", "yellow"], "The text says 'He pulled on his red boots too.'"],
    ["Why were Jai's socks wet?", "He jumped in puddles", ["He fell in a pool", "He spilt his drink"], "He jumped in every puddle on the way."],
    ["How did Jai feel about his wet socks?", "He did not mind", ["He was upset", "He was scared"], "The text says 'he did not mind at all.'"],
    ["What did Jai do at every puddle?", "jumped in it", ["walked around it", "stopped to look"], "The text says 'he jumped in every puddle.'"],
  ],
};
