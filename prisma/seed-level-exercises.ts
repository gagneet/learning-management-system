// @featuretrace:tutoring-plan — Seeded level curriculum content: exercises for English/Maths; Science, Reading, Writing and STEM lessons and exercises.
// Layer: seed
// Data flow: prisma/seed.ts → AgeAssessmentLesson (centreId NULL) + Exercise → planner lesson library (global)
// Related: prisma/seed.ts
//          app/dashboard/tutor/planner/page.tsx
// Tests: tests/api/seed-level-exercises.test.ts
// Demo exercises for the seeded level curriculum (6 lessons × ENGLISH/MATHEMATICS/SCIENCE/READING/WRITING, 4 STEM projects per level).
// Deterministic so reseeding gives the same items.
import type { ExerciseType } from "@prisma/client";

export interface LevelExercise {
  sequenceOrder: number;
  exerciseType: ExerciseType;
  title: string;
  instructions: string;
  questions: { question: string; options?: string[] }[];
  expectedAnswers: { questionIndex: number; answer: number | string }[];
  maxScore: number;
  timeLimit: number;
  isAutoGradable: true;
  difficulty: "EASY" | "MEDIUM" | "HARD";
}

/** Small deterministic generator: same (age, lesson, item) → same number. */
function pick(seed: number, lo: number, hi: number): number {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return lo + Math.floor((x - Math.floor(x)) * (hi - lo + 1));
}

const difficulty = (age: number): LevelExercise["difficulty"] => (age <= 7 ? "EASY" : age <= 10 ? "MEDIUM" : "HARD");
const range = (age: number): number => (age <= 6 ? 10 : age <= 8 ? 100 : age <= 10 ? 1000 : 10000);

function maths(age: number, lesson: number): LevelExercise {
  const top = range(age);
  const q = (n: number): number => pick(age * 100 + lesson * 10 + n, 2, Math.max(9, Math.floor(top / 2)));
  const items: [string, number][] = [];
  for (let n = 0; n < 4; n++) {
    const a = q(n);
    const b = q(n + 5);
    const small = pick(age * 7 + lesson + n, 2, age <= 7 ? 5 : 12);
    switch (lesson) {
      case 0:
        items.push([`What is ${a} + ${top}?`, a + top]);
        break;
      case 1:
        items.push(n % 2 ? [`${Math.max(a, b)} − ${Math.min(a, b)} = ?`, Math.max(a, b) - Math.min(a, b)] : [`${a} + ${b} = ?`, a + b]);
        break;
      case 2:
        items.push(n % 2 ? [`${small * (n + 3)} ÷ ${small} = ?`, n + 3] : [`${small} × ${n + 3} = ?`, small * (n + 3)]);
        break;
      case 3:
        items.push(age <= 8 ? [`What is half of ${small * 2}?`, small] : [`What is 1/${small} of ${small * (n + 4)}?`, n + 4]);
        break;
      case 4:
        items.push(age <= 8 ? [`How many centimetres are in ${n + 1} metre(s)?`, (n + 1) * 100] : [`A rope is ${a} cm. Cut off ${Math.min(a - 1, small)} cm. How many cm are left?`, a - Math.min(a - 1, small)]);
        break;
      default:
        items.push([`What comes next? ${small}, ${small * 2}, ${small * 3}, …`, small * 4]);
    }
  }
  return {
    sequenceOrder: 1,
    exerciseType: "NUMERICAL",
    title: "Quick practice",
    instructions: "Work out each answer. Type the number only.",
    questions: items.map(([question]) => ({ question })),
    expectedAnswers: items.map(([, answer], questionIndex) => ({ questionIndex, answer })),
    maxScore: 10,
    timeLimit: age <= 7 ? 10 : 15,
    isAutoGradable: true,
    difficulty: difficulty(age),
  };
}

type Mc = [question: string, options: string[], correct: number];
const ENGLISH: Record<"young" | "middle" | "older", Mc[][]> = {
  young: [
    [["Which word starts with the same sound as 'sun'?", ["moon", "sock", "tap"], 1], ["Which word rhymes with 'cat'?", ["hat", "cup", "dog"], 0]],
    [["Which word is spelt correctly?", ["teh", "the", "hte"], 1], ["Which word is spelt correctly?", ["said", "sed", "siad"], 0]],
    [["Sam has a red ball. What colour is the ball?", ["blue", "green", "red"], 2], ["The dog ran to the park. Where did the dog go?", ["the park", "the shop", "home"], 0]],
    [["Mia put on her coat and hat. What is the weather like?", ["hot", "cold", "sunny and warm"], 1], ["Tom yawned and rubbed his eyes. How does Tom feel?", ["tired", "hungry", "angry"], 0]],
    [["A 'tiny' bug is…", ["very big", "very small", "very fast"], 1], ["To 'shout' is to…", ["whisper", "sleep", "call loudly"], 2]],
    [["Choose the right word: I ___ a cat.", ["has", "have", "haves"], 1], ["Which is a full sentence?", ["The big dog.", "Ran fast.", "The dog ran."], 2]],
  ],
  middle: [
    [["Which word has the same vowel sound as 'boat'?", ["snow", "cot", "bat"], 0], ["Which word has a silent letter?", ["knee", "neat", "nest"], 0]],
    [["Which word is spelt correctly?", ["becuase", "because", "becaus"], 1], ["Which word is spelt correctly?", ["friend", "freind", "frend"], 0]],
    [["The library opens at 9 am and closes at 5 pm. When does it close?", ["9 am", "12 pm", "5 pm"], 2], ["Ava planted beans in spring and picked them in summer. When did she plant them?", ["spring", "summer", "winter"], 0]],
    [["Leo's hands shook as he walked on stage. How did Leo feel?", ["bored", "nervous", "sleepy"], 1], ["The streets were wet and people held umbrellas. What happened?", ["it rained", "it snowed", "it was windy"], 0]],
    [["'The ancient castle' — ancient means…", ["very old", "very large", "very dark"], 0], ["'She was exhausted' — exhausted means…", ["excited", "very tired", "lost"], 1]],
    [["Choose the right word: They ___ to school yesterday.", ["walk", "walked", "walking"], 1], ["Which word is a noun?", ["quickly", "jump", "teacher"], 2]],
  ],
  older: [
    [["Which word contains a prefix meaning 'not'?", ["unhappy", "happily", "happiness"], 0], ["Which word has three syllables?", ["garden", "elephant", "train"], 1]],
    [["Which word is spelt correctly?", ["necessary", "neccessary", "necesary"], 0], ["Which word is spelt correctly?", ["seperate", "separate", "separete"], 1]],
    [["The report says rainfall fell by 20% over ten years. What changed?", ["temperature", "rainfall", "population"], 1], ["The bridge, built in 1932, is still in use. When was it built?", ["1932", "1923", "2032"], 0]],
    [["Despite the crowd's cheers, Priya frowned at her score. What does this suggest?", ["she is pleased", "she expected better", "she did not compete"], 1], ["The author calls the forest 'a cathedral of trees'. This suggests the forest is…", ["noisy", "grand and peaceful", "dangerous"], 1]],
    [["'A meticulous plan' — meticulous means…", ["careless", "very careful and detailed", "secret"], 1], ["'The evidence was ambiguous' — ambiguous means…", ["unclear", "false", "strong"], 0]],
    [["Choose the correct word: Neither of the boys ___ ready.", ["were", "was", "are"], 1], ["Which sentence uses the apostrophe correctly?", ["The dog's bowl is empty.", "The dogs' bowl's empty.", "The dog's are barking."], 0]],
  ],
};

function english(age: number, lesson: number): LevelExercise {
  const items = ENGLISH[band(age)][lesson];
  return {
    sequenceOrder: 1,
    exerciseType: "MULTIPLE_CHOICE",
    title: "Check your understanding",
    instructions: "Choose the best answer for each question.",
    questions: items.map(([question, options]) => ({ question, options })),
    expectedAnswers: items.map(([, , answer], questionIndex) => ({ questionIndex, answer })),
    maxScore: 10,
    timeLimit: age <= 7 ? 10 : 15,
    isAutoGradable: true,
    difficulty: difficulty(age),
  };
}

/**
 * WF-7b/WF-7c: a level lesson for Science, Reading, Writing or STEM. Each question lists its correct answer first;
 * `check()` moves it to a varying position. `task` is the written piece (Writing) or project brief (STEM).
 */
export interface ContentLesson {
  title: string;
  strand: string;
  objectives: string[];
  questions: [question: string, options: [correct: string, ...wrong: string[]]][];
  task?: string;
}

export interface ScienceLesson extends ContentLesson {
  strand: "Biological sciences" | "Chemical sciences" | "Earth and space sciences" | "Physical sciences" | "Science inquiry";
}

// Bands follow the Australian Curriculum (Science) year levels: Foundation–Year 2, Years 3–5, Years 6–8.
const SCIENCE: Record<"young" | "middle" | "older", ScienceLesson[]> = {
  young: [
    {
      title: "Living things and their needs",
      strand: "Biological sciences",
      objectives: ["Tell living things from non-living things", "Name what plants and animals need to live"],
      questions: [
        ["Which of these is a living thing?", ["a tree", "a rock", "a chair"]],
        ["What do plants need to grow?", ["water and sunlight", "sand only", "darkness"]],
        ["Which animal has feathers?", ["a bird", "a fish", "a dog"]],
      ],
    },
    {
      title: "Everyday materials",
      strand: "Chemical sciences",
      objectives: ["Describe materials by what they look and feel like", "Choose a material for a job"],
      questions: [
        ["Which material can you see through?", ["glass", "wood", "brick"]],
        ["Which material would keep you dry in the rain?", ["plastic", "paper", "cardboard"]],
        ["What happens to ice when it is left in the sun?", ["it melts", "it gets bigger", "it turns into wood"]],
      ],
    },
    {
      title: "Pushes and pulls",
      strand: "Physical sciences",
      objectives: ["Describe a push and a pull", "Explain how shape changes the way things move"],
      questions: [
        ["Kicking a ball is a…", ["push", "pull", "sound"]],
        ["Opening a drawer towards you is a…", ["pull", "push", "light"]],
        ["Which will roll most easily down a ramp?", ["a ball", "a block", "a book"]],
      ],
    },
    {
      title: "The sky and the seasons",
      strand: "Earth and space sciences",
      objectives: ["Describe what we see in the day and night sky", "Name the seasons and their weather"],
      questions: [
        ["What gives us light during the day?", ["the Sun", "the Moon", "the clouds"]],
        ["What can we often see in the sky at night?", ["the Moon and stars", "a rainbow", "the Sun"]],
        ["Which season is usually the coldest?", ["winter", "summer", "spring"]],
      ],
    },
    {
      title: "Light and sound",
      strand: "Physical sciences",
      objectives: ["Name sources of light", "Explain that sounds are made by things that vibrate"],
      questions: [
        ["Which of these makes its own light?", ["a torch", "a mirror", "a book"]],
        ["What do we hear sounds with?", ["our ears", "our eyes", "our nose"]],
        ["A shadow forms when an object blocks…", ["light", "sound", "water"]],
      ],
    },
    {
      title: "Observing and asking questions",
      strand: "Science inquiry",
      objectives: ["Use the senses to observe", "Compare things in a simple test"],
      questions: [
        ["Which sense do you use to see colours?", ["sight", "hearing", "smell"]],
        ["Mia wants to find out which ball bounces highest. What should she do?", ["drop each ball from the same height", "guess", "throw the balls away"]],
        ["A tally chart helps us to…", ["record what we count", "paint a picture", "read a story"]],
      ],
    },
  ],
  middle: [
    {
      title: "Life cycles",
      strand: "Biological sciences",
      objectives: ["Describe the stages of an animal life cycle", "List features shared by all living things"],
      questions: [
        ["Which is the order of a butterfly's life cycle?", ["egg, caterpillar, pupa, butterfly", "caterpillar, egg, butterfly, pupa", "pupa, egg, caterpillar, butterfly"]],
        ["Which is true of all living things?", ["they grow", "they are green", "they can fly"]],
        ["A young frog that lives in water and has a tail is a…", ["tadpole", "caterpillar", "chick"]],
      ],
    },
    {
      title: "Solids, liquids and gases",
      strand: "Chemical sciences",
      objectives: ["Sort materials into solids, liquids and gases", "Describe how heating and cooling change state"],
      questions: [
        ["Liquid water turning into ice is called…", ["freezing", "melting", "evaporating"]],
        ["Which of these is a gas?", ["steam", "ice", "milk"]],
        ["Which takes the shape of its container but keeps the same volume?", ["a liquid", "a solid", "a gas"]],
      ],
    },
    {
      title: "Day, night and Earth's rotation",
      strand: "Earth and space sciences",
      objectives: ["Explain day and night with Earth's rotation", "Describe the Sun's apparent path across the sky"],
      questions: [
        ["What causes day and night?", ["Earth spinning on its axis", "the Sun moving around Earth", "clouds covering the Sun"]],
        ["About how long does Earth take to spin around once?", ["24 hours", "1 hour", "365 days"]],
        ["The Sun appears to rise in the…", ["east", "west", "south"]],
      ],
    },
    {
      title: "Forces, friction and magnets",
      strand: "Physical sciences",
      objectives: ["Identify contact and non-contact forces", "Predict how surfaces affect friction"],
      questions: [
        ["On which surface will a toy car slow down fastest?", ["carpet", "ice", "a polished floor"]],
        ["Which force pulls objects down towards Earth?", ["gravity", "friction", "magnetism"]],
        ["Which object will a magnet attract?", ["a steel paperclip", "a plastic spoon", "a wooden pencil"]],
      ],
    },
    {
      title: "Food chains and adaptations",
      strand: "Biological sciences",
      objectives: ["Describe producers and consumers in a food chain", "Explain how adaptations help living things survive"],
      questions: [
        ["Plants are called producers because they…", ["make their own food using sunlight", "eat other animals", "only live in water"]],
        ["In the food chain grass → grasshopper → bird, what does the grasshopper eat?", ["grass", "the bird", "nothing"]],
        ["Why do many desert animals come out at night?", ["it is cooler", "it is brighter", "there is more rain"]],
      ],
    },
    {
      title: "Fair tests",
      strand: "Science inquiry",
      objectives: ["Plan a fair test that changes one variable", "Choose equipment to measure results"],
      questions: [
        ["In a fair test you change…", ["only one thing", "everything", "nothing"]],
        ["Why do scientists repeat an experiment?", ["to check the results are reliable", "to make it take longer", "to get a different answer"]],
        ["Which instrument measures temperature?", ["a thermometer", "a ruler", "a stopwatch"]],
      ],
    },
  ],
  older: [
    {
      title: "Cells and classification",
      strand: "Biological sciences",
      objectives: ["Describe cells as the basic units of living things", "Classify animals using features such as a backbone"],
      questions: [
        ["What is the basic unit of all living things?", ["the cell", "the organ", "the tissue"]],
        ["Animals with a backbone are called…", ["vertebrates", "invertebrates", "insects"]],
        ["Which part of a plant cell carries out photosynthesis?", ["the chloroplast", "the nucleus", "the cell wall"]],
      ],
    },
    {
      title: "Mixtures and changes",
      strand: "Chemical sciences",
      objectives: ["Tell reversible from irreversible changes", "Choose a method to separate a mixture"],
      questions: [
        ["Which is an irreversible change?", ["burning paper", "melting ice", "freezing water"]],
        ["Which method separates sand from water?", ["filtering", "using a magnet", "stirring"]],
        ["Salt dissolved in water is a…", ["solution", "pure element", "gas"]],
      ],
    },
    {
      title: "Electrical circuits and energy",
      strand: "Physical sciences",
      objectives: ["Build and describe a complete circuit", "Identify conductors, insulators and energy transfers"],
      questions: [
        ["Which material is a good electrical conductor?", ["copper", "rubber", "plastic"]],
        ["A bulb in a simple circuit lights up only when the circuit is…", ["complete (closed)", "open", "broken"]],
        ["Solar panels change light energy into…", ["electrical energy", "sound energy", "nuclear energy"]],
      ],
    },
    {
      title: "Earth, Sun and Moon",
      strand: "Earth and space sciences",
      objectives: ["Explain the seasons with the tilt of Earth's axis", "Describe renewable and non-renewable resources"],
      questions: [
        ["What causes the seasons on Earth?", ["the tilt of Earth's axis", "Earth's distance from the Sun", "the phases of the Moon"]],
        ["Which is a renewable energy resource?", ["wind", "coal", "natural gas"]],
        ["The Moon shines because it…", ["reflects light from the Sun", "makes its own light", "is very hot"]],
      ],
    },
    {
      title: "Forces and motion",
      strand: "Physical sciences",
      objectives: ["Describe balanced and unbalanced forces", "Compare gravity on Earth and the Moon"],
      questions: [
        ["Which unit measures force?", ["the newton", "the kilogram", "the metre"]],
        ["When the forces on an object are balanced, its motion…", ["does not change", "always speeds up", "always reverses"]],
        ["Compared with Earth, gravity on the Moon is…", ["weaker", "stronger", "the same"]],
      ],
    },
    {
      title: "Rocks and the water cycle",
      strand: "Earth and space sciences",
      objectives: ["Describe the processes of the water cycle", "Name how igneous and sedimentary rocks form"],
      questions: [
        ["Which process in the water cycle turns liquid water into water vapour?", ["evaporation", "condensation", "precipitation"]],
        ["Rock formed when lava or magma cools is called…", ["igneous", "sedimentary", "metamorphic"]],
        ["Fossils are most often found in which type of rock?", ["sedimentary", "igneous", "metamorphic"]],
      ],
    },
  ],
};

// WF-7c: Reading — decoding and phonics (F–2) → fluency, vocabulary, comprehension (3–5) → inference, author's purpose,
// evaluating sources (6–8). Australian Curriculum English (literacy) in spirit.
const READING: Record<"young" | "middle" | "older", ContentLesson[]> = {
  young: [
    {
      title: "Letter sounds and blending",
      strand: "Phonics and word knowledge",
      objectives: ["Match letters to their sounds", "Blend sounds to read short words"],
      questions: [
        ["Which word do the sounds c-a-t make?", ["cat", "cot", "cut"]],
        ["Which letter makes the first sound in 'fish'?", ["f", "s", "h"]],
        ["Which word starts with the same sound as 'ball'?", ["bed", "doll", "pen"]],
      ],
    },
    {
      title: "Digraphs and word families",
      strand: "Phonics and word knowledge",
      objectives: ["Read words with sh, ch, th and ng", "Use word families to read new words"],
      questions: [
        ["Which word starts with 'sh'?", ["ship", "chip", "sip"]],
        ["Which word is in the same word family as 'cake'?", ["lake", "cook", "kite"]],
        ["Which word ends with the same sound as 'ring'?", ["sing", "rain", "rim"]],
      ],
    },
    {
      title: "Sight words and reading smoothly",
      strand: "Fluency",
      objectives: ["Read common sight words quickly", "Pause at full stops when reading aloud"],
      questions: [
        ["Which word finishes the sentence? 'I can ___ the dog.'", ["see", "sea", "say"]],
        ["What does a full stop tell a reader to do?", ["pause before the next sentence", "read faster", "shout the next word"]],
        ["Which word is spelt the right way?", ["was", "wuz", "whas"]],
      ],
    },
    {
      title: "Who, what, where: finding facts",
      strand: "Comprehension",
      objectives: ["Find who, what, where and when in a short text", "Answer questions using the words in the text"],
      questions: [
        ["Read: 'Ben has a little brown dog called Spot.' What is the dog's name?", ["Spot", "Ben", "Brown"]],
        ["Read: 'Spot sleeps in a basket by the door.' Where does Spot sleep?", ["in a basket by the door", "on Ben's bed", "in the garden"]],
        ["Read: 'In the morning, Ben gives Spot his breakfast.' When does Spot get breakfast?", ["in the morning", "at night", "at lunchtime"]],
      ],
    },
    {
      title: "Predicting and working things out",
      strand: "Comprehension",
      objectives: ["Predict what will happen next from clues", "Work out how a character feels"],
      questions: [
        ["Read: 'Dark clouds filled the sky and Kim grabbed her umbrella.' What will probably happen next?", ["it will rain", "Kim will go swimming", "it will be hot and sunny"]],
        ["Read: 'Leo smiled and jumped up and down when he opened his present.' How does Leo feel?", ["happy", "sad", "scared"]],
        ["Read: 'Mum put candles on the cake and everyone sang.' What is happening?", ["a birthday party", "a school test", "a trip to the dentist"]],
      ],
    },
    {
      title: "Story parts: characters and setting",
      strand: "Literature",
      objectives: ["Name the characters and setting of a story", "Know what an author does"],
      questions: [
        ["The people or animals in a story are called the…", ["characters", "setting", "title"]],
        ["Where and when a story happens is called the…", ["setting", "characters", "author"]],
        ["The person who writes a book is the…", ["author", "illustrator", "reader"]],
      ],
    },
  ],
  middle: [
    {
      title: "Prefixes, suffixes and syllables",
      strand: "Phonics and word knowledge",
      objectives: ["Use prefixes and suffixes to work out word meanings", "Break long words into syllables"],
      questions: [
        ["What does the prefix 're-' mean in 'reread'?", ["again", "not", "before"]],
        ["How many syllables are in 'butterfly'?", ["3", "2", "4"]],
        ["Which suffix turns 'care' into a word meaning 'without care'?", ["-less", "-ful", "-ing"]],
      ],
    },
    {
      title: "Reading fluently with expression",
      strand: "Fluency",
      objectives: ["Use punctuation to guide pausing and expression", "Read aloud smoothly and accurately"],
      questions: [
        ["A comma in a sentence tells the reader to…", ["pause briefly", "stop reading", "read the next word louder"]],
        ["Words inside speech marks are…", ["what a character says", "the title of the book", "a list of facts"]],
        ["Reading fluently means reading…", ["smoothly, accurately and with expression", "as fast as possible", "one word at a time"]],
      ],
    },
    {
      title: "Vocabulary in context",
      strand: "Vocabulary",
      objectives: ["Use clues in the sentence to work out new words", "Find synonyms for common words"],
      questions: [
        ["Read: 'The hikers were famished after walking all day, so they ate everything in their bags.' Famished means…", ["very hungry", "very cold", "very lost"]],
        ["Read: 'The tiny kitten was fragile, so we held it gently.' Fragile means…", ["easily hurt or broken", "very loud", "full of energy"]],
        ["Which word is a synonym of 'begin'?", ["start", "finish", "wait"]],
      ],
    },
    {
      title: "Main idea and supporting details",
      strand: "Comprehension",
      objectives: ["Identify the main idea of a paragraph", "Find details that support the main idea"],
      questions: [
        ["Read: 'Koalas live in eucalyptus forests in eastern Australia. They eat eucalyptus leaves and sleep for up to 20 hours a day.' What is the main idea?", ["how koalas live", "how to grow eucalyptus trees", "why people visit forests"]],
        ["Read: 'Koalas can sleep for up to 20 hours a day.' Up to how many hours a day can koalas sleep?", ["20", "12", "2"]],
        ["Which detail supports the main idea 'Bikes are good for the environment'?", ["bikes do not burn petrol", "bikes come in many colours", "some bikes have bells"]],
      ],
    },
    {
      title: "Inference: reading between the lines",
      strand: "Comprehension",
      objectives: ["Infer feelings and events from clues", "Explain an inference using the text"],
      questions: [
        ["Read: 'Ella checked the clock again, tapped her foot and sighed. The bus was twenty minutes late.' How does Ella feel?", ["impatient", "relaxed", "sleepy"]],
        ["Read: 'The floor was covered in muddy paw prints and the cushion was torn apart.' What most likely happened?", ["a dog made a mess", "it rained inside", "a visitor tidied up"]],
        ["Read: 'Sam put on his helmet, checked his tyres and waved goodbye.' What is Sam about to do?", ["ride his bike", "go to sleep", "eat dinner"]],
      ],
    },
    {
      title: "Fact, opinion and text features",
      strand: "Text structure",
      objectives: ["Tell facts from opinions", "Use text features to find information"],
      questions: [
        ["Which sentence is an opinion?", ["Chocolate is the best ice-cream flavour.", "Ice-cream is kept in a freezer.", "Ice-cream melts in the sun."]],
        ["Which sentence is a fact?", ["Sydney is a city in New South Wales.", "Sydney is the most beautiful city.", "Everyone loves visiting Sydney."]],
        ["In an information book, where would you look to find which page is about sharks?", ["the index", "the front cover", "the blurb"]],
      ],
    },
  ],
  older: [
    {
      title: "Word roots and origins",
      strand: "Word knowledge",
      objectives: ["Use Greek and Latin roots to work out meanings", "Explain how prefixes change a word"],
      questions: [
        ["The Greek root 'bio' (as in biology) means…", ["life", "water", "earth"]],
        ["The Latin root 'port' (as in transport, portable) means…", ["carry", "break", "see"]],
        ["What does the prefix 'sub-' mean in 'submarine'?", ["under", "over", "across"]],
      ],
    },
    {
      title: "Skimming, scanning and summarising",
      strand: "Reading strategies",
      objectives: ["Choose a reading strategy for the purpose", "Summarise a text in your own words"],
      questions: [
        ["Reading quickly to get the general idea of a text is called…", ["skimming", "scanning", "summarising"]],
        ["Searching a text quickly for one date or name is called…", ["scanning", "skimming", "predicting"]],
        ["A good summary of a text…", ["gives the main points in your own words", "copies every sentence", "adds your own opinions"]],
      ],
    },
    {
      title: "Figurative language and connotation",
      strand: "Vocabulary",
      objectives: ["Identify metaphor, simile and personification", "Explain how word choice changes meaning"],
      questions: [
        ["'The classroom was a zoo.' This is an example of…", ["a metaphor", "a simile", "alliteration"]],
        ["Which word has the most positive connotation?", ["slim", "skinny", "scrawny"]],
        ["'The wind howled through the trees.' This is an example of…", ["personification", "a simile", "rhyme"]],
      ],
    },
    {
      title: "Inference with evidence",
      strand: "Comprehension",
      objectives: ["Draw conclusions from implied information", "Support an inference with evidence from the text"],
      questions: [
        ["Read: 'Marcus left his lunch untouched and stared at the empty seat where Jo used to sit.' What can you infer?", ["Marcus misses Jo", "Marcus is very hungry", "Jo is sitting next to Marcus"]],
        ["Read: 'By the time the firefighters arrived, only the chimney was still standing.' What does this tell you?", ["the house was mostly destroyed", "the fire was small", "the firefighters arrived early"]],
        ["An inference should be supported by…", ["evidence from the text", "a lucky guess", "the price of the book"]],
      ],
    },
    {
      title: "Author's purpose and point of view",
      strand: "Analysing texts",
      objectives: ["Identify whether a text informs, persuades or entertains", "Recognise first, second and third person"],
      questions: [
        ["A brochure that says 'Visit sunny Cairns — the holiday of a lifetime!' is mainly written to…", ["persuade", "inform", "entertain"]],
        ["Read: 'I couldn't believe my eyes when I first saw the reef.' This is written in…", ["first person", "second person", "third person"]],
        ["A textbook chapter about the water cycle is mainly written to…", ["inform", "persuade", "entertain"]],
      ],
    },
    {
      title: "Reliable sources and bias",
      strand: "Analysing texts",
      objectives: ["Judge how reliable a source is", "Recognise bias and compare texts"],
      questions: [
        ["A report praising a new sports drink, written by the company that sells it, is likely to be…", ["biased", "neutral", "fiction"]],
        ["Which source is most reliable for facts about Australian native birds?", ["a government environment website", "an anonymous social media comment", "an advertisement for bird seed"]],
        ["Two texts give different facts on the same topic. What should you do?", ["check a third, reliable source", "believe the longer text", "believe the one with more pictures"]],
      ],
    },
  ],
};

// WF-7c: Writing — the main task is a written piece the tutor marks on paper; the check covers the mechanics only.
const WRITING: Record<"young" | "middle" | "older", ContentLesson[]> = {
  young: [
    {
      title: "Capital letters and sentences",
      strand: "Sentences",
      objectives: ["Start a sentence with a capital letter", "End a sentence with a full stop"],
      task: "write three sentences about your family",
      questions: [
        ["A sentence starts with a…", ["capital letter", "full stop", "comma"]],
        ["Which sentence is written correctly?", ["The cat sat on the mat.", "the cat sat on the mat.", "The cat sat on the mat"]],
        ["Which is the capital letter for 'g'?", ["G", "Q", "J"]],
      ],
    },
    {
      title: "Full stops and question marks",
      strand: "Punctuation",
      objectives: ["Use full stops and question marks", "Tell a question from a statement"],
      task: "write two questions and two answers about a pet",
      questions: [
        ["Which mark goes at the end of a question?", ["a question mark (?)", "a full stop (.)", "a comma (,)"]],
        ["Which sentence needs a question mark?", ["Where is my hat", "I like my hat", "My hat is red"]],
        ["Which sentence about the beach is written correctly?", ["We play at the beach.", "we play at the beach.", "We play at the beach"]],
      ],
    },
    {
      title: "Naming, doing and describing words",
      strand: "Grammar",
      objectives: ["Use nouns, verbs and adjectives", "Add a describing word to a sentence"],
      task: "write four sentences about a toy, using a describing word in each",
      questions: [
        ["Which word is a naming word (noun)?", ["dog", "run", "big"]],
        ["Which word is a doing word (verb)?", ["jump", "chair", "red"]],
        ["Which word is a describing word (adjective)?", ["soft", "sit", "sock"]],
      ],
    },
    {
      title: "Spelling common words",
      strand: "Spelling",
      objectives: ["Spell high-frequency words correctly", "Check spelling against a word list"],
      task: "write five sentences using words from this week's word list",
      questions: [
        ["Choose the right spelling: '___ are my friends.'", ["They", "Thay", "Tey"]],
        ["Choose the right spelling: 'Please ___ to my party.'", ["come", "cum", "kom"]],
        ["Choose the right spelling: 'We ___ to the shop.'", ["went", "whent", "wnet"]],
      ],
    },
    {
      title: "Writing a recount",
      strand: "Text types",
      objectives: ["Tell events in the order they happened", "Use time words such as first, then and last"],
      task: "write a recount of something you did on the weekend",
      questions: [
        ["A recount tells about…", ["something that already happened", "how to make a cake", "why you should buy a toy"]],
        ["Which word helps show the order of events?", ["then", "blue", "happy"]],
        ["Which is the best first sentence for a recount of a zoo trip?", ["On Saturday, I went to the zoo with my family.", "Zoos are good.", "Lions eat meat."]],
      ],
    },
    {
      title: "Joining ideas with and, but, so, because",
      strand: "Grammar",
      objectives: ["Join two ideas with a joining word", "Choose the joining word that makes sense"],
      task: "write four sentences, each joining two ideas",
      questions: [
        ["Choose the joining word: 'I was hungry, ___ I ate an apple.'", ["so", "but", "or"]],
        ["Choose the joining word: 'I like apples ___ bananas.'", ["and", "because", "so"]],
        ["Choose the joining word: 'I wore my coat ___ it was cold.'", ["because", "but", "or"]],
      ],
    },
  ],
  middle: [
    {
      title: "Paragraphs and topic sentences",
      strand: "Text structure",
      objectives: ["Write a paragraph with a topic sentence", "Start a new paragraph when the topic changes"],
      task: "write two paragraphs about your favourite place, each with a topic sentence",
      questions: [
        ["A topic sentence…", ["tells the reader what the paragraph is about", "always ends the story", "lists every detail"]],
        ["When should you start a new paragraph?", ["when the topic, time or place changes", "after every sentence", "only at the end of the story"]],
        ["Which sentence best supports the topic sentence 'Dogs make great pets.'?", ["Dogs are loyal and love to play.", "Cats like to sleep in the sun.", "My house is painted white."]],
      ],
    },
    {
      title: "Narrative structure",
      strand: "Text types",
      objectives: ["Plan a narrative with an orientation, complication and resolution", "Introduce characters and setting"],
      task: "plan and write a short narrative with a clear problem and solution",
      questions: [
        ["What is the usual order of a narrative?", ["orientation, complication, resolution", "resolution, complication, orientation", "complication, orientation, resolution"]],
        ["The part of a narrative where the problem is solved is the…", ["resolution", "orientation", "complication"]],
        ["The orientation of a narrative introduces…", ["the characters and setting", "the solution to the problem", "the moral at the end"]],
      ],
    },
    {
      title: "Persuasive writing",
      strand: "Text types",
      objectives: ["State a position and give reasons", "Use persuasive language"],
      task: "write a persuasive piece: 'Every school should have a vegetable garden'",
      questions: [
        ["The purpose of a persuasive text is to…", ["convince the reader to agree", "tell a made-up story", "give step-by-step instructions"]],
        ["Which sentence is persuasive?", ["Every school should have a vegetable garden.", "Our school has a garden.", "The garden is next to the hall."]],
        ["Which word makes the strongest persuasive statement?", ["definitely", "maybe", "perhaps"]],
      ],
    },
    {
      title: "Speech marks, commas and apostrophes",
      strand: "Punctuation",
      objectives: ["Punctuate direct speech", "Use commas in lists and apostrophes for ownership"],
      task: "write a short conversation between two characters, punctuated correctly",
      questions: [
        ["Which sentence is punctuated correctly?", ["\"Come here,\" said Mum.", "\"Come here, said Mum.\"", "Come here, \"said Mum.\""]],
        ["Which sentence uses commas correctly in a list?", ["I packed a hat, a towel and a drink.", "I packed, a hat a towel and a drink.", "I packed a hat a towel, and, a drink."]],
        ["Which sentence uses an apostrophe correctly to show ownership?", ["Mia's bag is blue.", "Mias bag is blue.", "Mias' bag is blue."]],
      ],
    },
    {
      title: "Verb tense and agreement",
      strand: "Grammar",
      objectives: ["Keep tense consistent", "Make the verb agree with its subject"],
      task: "write a recount of a school event in the past tense",
      questions: [
        ["Choose the past tense: 'Yesterday I ___ to the beach.'", ["went", "go", "going"]],
        ["Choose the correct verb: 'The dogs ___ in the yard.'", ["are", "is", "was"]],
        ["Which sentence is in the future tense?", ["I will visit Gran tomorrow.", "I visited Gran yesterday.", "I am visiting Gran now."]],
      ],
    },
    {
      title: "Editing and proofreading",
      strand: "Editing",
      objectives: ["Find and fix spelling, punctuation and grammar errors", "Reread work to improve it"],
      task: "edit and rewrite a draft from an earlier lesson",
      questions: [
        ["Which sentence has no mistakes?", ["My brother and I played cricket after school.", "me and my brother played cricket after school.", "My brother and I plays cricket after school."]],
        ["Which word should replace the mistake? 'Their going to the park.'", ["They're", "There", "Theyre"]],
        ["When you proofread, you check for…", ["spelling, punctuation and grammar mistakes", "how many pages you wrote", "the colour of your pen"]],
      ],
    },
  ],
  older: [
    {
      title: "Complex sentences and clauses",
      strand: "Grammar",
      objectives: ["Write complex sentences with subordinate clauses", "Use relative clauses to add detail"],
      task: "rewrite a paragraph of simple sentences using complex sentences",
      questions: [
        ["Which is a complex sentence?", ["Although it was raining, we played outside.", "We played outside.", "It rained. We played outside."]],
        ["In 'The boy who won the race smiled', the words 'who won the race' are…", ["a relative clause", "the main clause", "a complete sentence"]],
        ["Which connective shows contrast?", ["however", "because", "therefore"]],
      ],
    },
    {
      title: "Persuasive essays",
      strand: "Text types",
      objectives: ["Structure an essay with introduction, arguments and conclusion", "Support each argument with evidence"],
      task: "write a persuasive essay: 'Plastic bags should be banned everywhere'",
      questions: [
        ["In a persuasive essay, each body paragraph should…", ["make one argument and support it with evidence", "repeat the introduction", "tell a story with no point"]],
        ["Which is a rhetorical question?", ["Who wouldn't want cleaner beaches?", "The beach is 2 km long.", "Clean the beach on Saturday."]],
        ["A persuasive essay's conclusion should…", ["restate the position and sum up the arguments", "introduce a brand-new argument", "describe the setting"]],
      ],
    },
    {
      title: "Informative and explanatory texts",
      strand: "Text types",
      objectives: ["Write an information report with formal language", "Organise information under subheadings"],
      task: "write an information report on an Australian animal, with subheadings",
      questions: [
        ["An explanation of how volcanoes erupt is usually written in…", ["present tense, third person", "past tense, first person", "future tense, second person"]],
        ["Which language suits an information report?", ["formal and factual", "slang and jokes", "emotive and exaggerated"]],
        ["Subheadings in an informative text help the reader to…", ["find information quickly", "feel sad", "guess the ending"]],
      ],
    },
    {
      title: "Semicolons, colons and apostrophes",
      strand: "Punctuation",
      objectives: ["Use semicolons and colons correctly", "Use apostrophes for plural possession"],
      task: "write a paragraph that uses a semicolon, a colon and a plural possessive correctly",
      questions: [
        ["Which sentence uses a semicolon correctly?", ["I love swimming; my sister prefers tennis.", "I love; swimming my sister prefers tennis.", "I love swimming my; sister prefers tennis."]],
        ["Which sentence uses a colon correctly?", ["You will need three things: a pen, a ruler and paper.", "You will: need three things a pen, a ruler and paper.", "You will need three: things a pen, a ruler and paper."]],
        ["Which shows the books belonging to several students?", ["the students' books", "the student's' books", "the students books'"]],
      ],
    },
    {
      title: "Narrative craft: show, don't tell",
      strand: "Text types",
      objectives: ["Show feelings through actions and detail", "Choose precise, vivid verbs"],
      task: "write a narrative scene that shows a character's feelings without naming them",
      questions: [
        ["Which sentence shows, rather than tells, that Ana was nervous?", ["Ana's hands trembled as she gripped the microphone.", "Ana was nervous.", "Ana felt very nervous."]],
        ["A story told by a narrator who says 'I' uses…", ["first-person narration", "third-person narration", "second-person narration"]],
        ["Which verb is most vivid in 'The cheetah ___ across the plain'?", ["sprinted", "moved", "went"]],
      ],
    },
    {
      title: "Editing for cohesion and style",
      strand: "Editing",
      objectives: ["Link ideas with cohesive devices", "Adjust tone and voice for the audience"],
      task: "revise an earlier essay for linking words, active voice and formal tone",
      questions: [
        ["Which word best links these sentences? 'The plan was expensive. ___, it was approved.'", ["Nevertheless", "Therefore", "Similarly"]],
        ["Which sentence is in the active voice?", ["The dog chased the ball.", "The ball was chased by the dog.", "The ball was being chased."]],
        ["Which change makes writing more formal?", ["replacing 'kids' with 'children'", "adding 'heaps' and 'stuff'", "using lots of exclamation marks"]],
      ],
    },
  ],
};

// WF-7c: STEM is project work with no level sequence (WF-7b), so 4 projects per band, each mixing science, maths and design.
const STEM: Record<"young" | "middle" | "older", ContentLesson[]> = {
  young: [
    {
      title: "Cup tower challenge",
      strand: "Engineering design",
      objectives: ["Build a tower that stands on its own", "Measure and compare heights"],
      task: "build the tallest tower that stands on its own from 20 paper cups, measure it in blocks and draw it",
      questions: [
        ["Which kind of base makes a tower most stable?", ["a wide base", "a narrow base", "a pointed base"]],
        ["Tower A is 8 blocks tall and Tower B is 5 blocks tall. Which is taller?", ["Tower A", "Tower B", "they are the same"]],
        ["To compare two towers fairly, measure each one…", ["from the table to the top", "from the middle to the top", "by guessing"]],
      ],
    },
    {
      title: "Foil boats: sink or float",
      strand: "Materials and design",
      objectives: ["Predict and test which objects float", "Improve a design and count the results"],
      task: "make a boat from a square of foil and count how many marbles it holds before it sinks",
      questions: [
        ["Which of these usually floats in water?", ["a cork", "a coin", "a stone"]],
        ["Your boat held 6 marbles and your friend's held 9. Whose boat held more?", ["your friend's", "yours", "they held the same"]],
        ["How could you change your boat so it holds more?", ["make it wider with higher sides", "poke a hole in the bottom", "squash it into a ball"]],
      ],
    },
    {
      title: "Grow a bean and measure it",
      strand: "Living things and data",
      objectives: ["Describe what a seed needs to sprout", "Measure growth and record it in a picture graph"],
      task: "plant a bean in a clear cup, measure it each session and record it in a picture graph",
      questions: [
        ["What does a bean seed need to start growing?", ["water and warmth", "salt", "no water at all"]],
        ["Your bean was 2 cm tall on Monday and 5 cm tall on Friday. How much did it grow?", ["3 cm", "7 cm", "2 cm"]],
        ["Which tool is best for measuring how tall your plant is?", ["a ruler", "a clock", "kitchen scales"]],
      ],
    },
    {
      title: "Ramps and rolling cars",
      strand: "Forces and measurement",
      objectives: ["Test how ramp height changes how far a car rolls", "Measure distance and keep a test fair"],
      task: "roll a toy car down a ramp at three heights and measure how far it goes each time",
      questions: [
        ["If you make the ramp higher, the car will usually roll…", ["further", "less far", "backwards"]],
        ["To make the test fair, you should use…", ["the same car each time", "a different car each time", "your hand to push it"]],
        ["Which unit could measure how far the car rolled?", ["centimetres", "kilograms", "litres"]],
      ],
    },
  ],
  middle: [
    {
      title: "Paper bridge challenge",
      strand: "Engineering design",
      objectives: ["Design and test a bridge made of paper", "Record loads and compare designs"],
      task: "build a bridge from two sheets of paper and tape across a 20 cm gap, then add coins until it fails and record the load",
      questions: [
        ["Folding the paper into a zigzag (concertina) usually makes the bridge…", ["stronger", "weaker", "exactly the same"]],
        ["Bridge A held 24 coins and Bridge B held 15 coins. How many more coins did Bridge A hold?", ["9", "39", "11"]],
        ["Why should every team test across the same size gap?", ["so the test is fair", "so it looks nicer", "so it takes longer"]],
      ],
    },
    {
      title: "Design a water filter",
      strand: "Environmental design",
      objectives: ["Separate a mixture by filtering", "Compare designs by how clear the water is"],
      task: "layer gravel, sand and cotton wool in a cut plastic bottle, filter muddy water and compare how clear it is",
      questions: [
        ["In your filter, which layer traps the smallest bits of dirt?", ["fine sand", "large gravel", "big rocks"]],
        ["Water from your model filter should…", ["not be drunk, because germs can still pass through", "be drunk straight away", "be frozen and eaten"]],
        ["Separating solid bits from a liquid by passing it through layers is called…", ["filtration", "evaporation", "melting"]],
      ],
    },
    {
      title: "Keep the ice cube frozen",
      strand: "Materials and data",
      objectives: ["Choose materials that insulate", "Time results and present them in a column graph"],
      task: "design an insulated box, time how long an ice cube takes to melt and graph the class results",
      questions: [
        ["Which material is the best insulator for keeping ice from melting?", ["polystyrene foam", "a metal tin", "a thin glass jar"]],
        ["Ice in box A melted in 45 minutes and in box B in 1 hour 10 minutes. How much longer did box B last?", ["25 minutes", "35 minutes", "1 hour 55 minutes"]],
        ["Which graph best compares the melting times of four boxes?", ["a column graph", "a map", "a family tree"]],
      ],
    },
    {
      title: "Balloon-powered car",
      strand: "Forces and motion",
      objectives: ["Explain how a balloon pushes a car", "Run three trials and find the average"],
      task: "build a car from a bottle, straws, skewers and lids, power it with a balloon and measure three runs",
      questions: [
        ["Air rushing backwards out of the balloon pushes the car…", ["forwards", "backwards", "straight up"]],
        ["Your car travelled 120 cm, 90 cm and 150 cm. What is the average (mean) distance?", ["120 cm", "360 cm", "90 cm"]],
        ["Which change would most likely reduce friction?", ["making the wheels turn smoothly on the axles", "wrapping sandpaper around the wheels", "making the car much heavier"]],
      ],
    },
  ],
  older: [
    {
      title: "Truss bridge: strength for its mass",
      strand: "Engineering design",
      objectives: ["Use triangles to make a strong structure", "Calculate load as a multiple of the bridge's mass"],
      task: "build a truss bridge from paddle-pop sticks spanning 30 cm, test it to failure and work out load ÷ mass",
      questions: [
        ["Why are triangles used in bridge trusses?", ["they keep their shape under load", "they use the most material", "they are the easiest shape to cut"]],
        ["A bridge with a mass of 50 g holds 2 kg. How many times its own mass does it hold?", ["40", "100", "25"]],
        ["In the design process, what comes after testing a prototype?", ["improve the design and test again", "stop and throw it away", "paint it a new colour"]],
      ],
    },
    {
      title: "Solar oven",
      strand: "Energy and design",
      objectives: ["Explain how reflection and absorption heat an oven", "Record temperature over time and calculate the rate"],
      task: "build a pizza-box solar oven, record its temperature every 5 minutes and graph the results",
      questions: [
        ["Why line the solar oven's flaps with foil?", ["to reflect sunlight into the box", "to keep insects out", "to make the box lighter"]],
        ["Why paint the base of the oven black?", ["black absorbs more light energy", "black reflects all light", "black keeps rain out"]],
        ["The oven warmed from 22 °C to 58 °C in 30 minutes. What was the average rise every 10 minutes?", ["12 °C", "36 °C", "18 °C"]],
      ],
    },
    {
      title: "Parachute drop",
      strand: "Forces and data",
      objectives: ["Explain air resistance", "Control variables and calculate a mean from repeated trials"],
      task: "design parachutes with different canopy sizes, drop each from the same height three times and compare the mean times",
      questions: [
        ["A larger parachute canopy falls more slowly because it…", ["creates more air resistance", "has no gravity acting on it", "is always made of plastic"]],
        ["When testing canopy size, which variable must stay the same?", ["the drop height", "the canopy size", "the fall time"]],
        ["Drop times were 2.4 s, 2.6 s and 2.5 s. What is the mean?", ["2.5 s", "7.5 s", "2.6 s"]],
      ],
    },
    {
      title: "Smart garden sensor",
      strand: "Digital technologies and design",
      objectives: ["Use design thinking to meet a user's need", "Write an algorithm with inputs, outputs and decisions"],
      task: "design a system that waters a plant when the soil is dry: draw it, label inputs and outputs and write the algorithm",
      questions: [
        ["In an algorithm, 'IF the soil is dry THEN water the plant' is an example of…", ["a decision (selection)", "a loop that never ends", "a random guess"]],
        ["In this system, a soil moisture sensor is…", ["an input", "an output", "a power supply"]],
        ["The first stage of design thinking is to…", ["understand the user's needs", "build the final product", "sell the product"]],
      ],
    },
  ],
};

export const SCIENCE_LESSONS_PER_LEVEL = 6;
const band = (age: number): "young" | "middle" | "older" => (age <= 7 ? "young" : age <= 10 ? "middle" : "older");

/** WF-7b: the Science lessons seeded at an assessment age (5–7 = F–Year 2, 8–10 = Years 3–5, 11–13 = Years 6–8). */
export function scienceLessons(age: number): ScienceLesson[] {
  return SCIENCE[band(age)];
}

const CONTENT = { SCIENCE, READING, WRITING, STEM };
export type ContentSubject = keyof typeof CONTENT;
/** WF-7c: subjects whose level lessons come from this module (English and Maths have their own titles in the seed). */
export const CONTENT_SUBJECTS = Object.keys(CONTENT) as ContentSubject[];

/** WF-7c: the lessons seeded at an assessment age for Science, Reading, Writing (6 each) or STEM (4 projects), by band. */
export function contentLessons(subject: ContentSubject, age: number): ContentLesson[] {
  return CONTENT[subject][band(age)];
}

/** WF-7c: the lesson description; Writing names the tutor-marked written piece, STEM the project brief. */
export function lessonDescription(subject: ContentSubject, yearLabel: string, index: number, l: ContentLesson): string {
  const base = `Lesson ${index + 1} of the ${subject === "STEM" ? "STEM" : subject.toLowerCase()} curriculum for ${yearLabel} (${l.strand}).`;
  if (subject === "WRITING" && l.task) return `${base} Main task: ${l.task}, a written piece marked by the tutor. The online check covers the mechanics.`;
  if (subject === "STEM" && l.task) return `${base} Project: ${l.task}. The tutor reviews the build and results; the online check covers the concepts.`;
  return base;
}

function check(subject: ContentSubject, age: number, lesson: number): LevelExercise {
  const items: Mc[] = contentLessons(subject, age)[lesson].questions.map(([question, [correct, ...wrong]], q) => {
    const at = (lesson + q) % (wrong.length + 1); // vary where the answer sits
    return [question, [...wrong.slice(0, at), correct, ...wrong.slice(at)], at];
  });
  return {
    sequenceOrder: 1,
    exerciseType: "MULTIPLE_CHOICE",
    title: "Check your understanding",
    instructions: "Choose the best answer for each question.",
    questions: items.map(([question, options]) => ({ question, options })),
    expectedAnswers: items.map(([, , answer], questionIndex) => ({ questionIndex, answer })),
    maxScore: 10,
    timeLimit: age <= 7 ? 10 : 15,
    isAutoGradable: true,
    difficulty: difficulty(age),
  };
}

export function levelExercises(subject: "ENGLISH" | "MATHEMATICS" | ContentSubject, ageYear: number, lessonIndex: number): LevelExercise[] {
  if (subject === "MATHEMATICS") return [maths(ageYear, lessonIndex)];
  if (subject === "ENGLISH") return [english(ageYear, lessonIndex)];
  return [check(subject, ageYear, lessonIndex)];
}
