// @featuretrace:tutoring-plan — Seeded level curriculum content: exercises for English/Maths; Science, Reading, Writing and STEM lessons and exercises.
// @featuretrace:skill-map — CUR-12: bandStepRows / seedBandSteps give each band lesson its Skill Map step (titles from here, codes from lib/curriculum/bands.ts).
// Layer: seed
// Data flow: prisma/seed.ts → AgeAssessmentLesson (centreId NULL, skillStepId) + Exercise → planner lesson library; BAND_STEPS + lessons here → SkillNode, SkillStep (global)
// Related: prisma/seed.ts
//          lib/curriculum/bands.ts
//          prisma/seed-curriculum.ts
//          app/dashboard/tutor/planner/page.tsx
// Tests: tests/api/seed-level-exercises.test.ts
// Exercises for the seeded level curriculum: English and Mathematics from the Skill Map (prisma/seed-curriculum.ts);
// Science, Reading and Writing (6 lessons per band) and STEM (5 projects per band) from this module.
// Deterministic so reseeding gives the same items.
import type { ExerciseType } from "@prisma/client";
import { BAND_MAP, BAND_STEPS, BAND_SUBJECTS, bandStepCode } from "../lib/curriculum/bands";
import { ageForYear } from "../lib/curriculum/terms";
import { seedTree, skillExercise, type Db, type TreeStep } from "./seed-curriculum";

export interface LevelExercise {
  sequenceOrder: number;
  exerciseType: ExerciseType;
  title: string;
  instructions: string;
  questions: { question: string; options?: string[]; hint?: string; explanation?: string }[];
  expectedAnswers: { questionIndex: number; answer: number | string }[];
  maxScore: number;
  timeLimit: number;
  isAutoGradable: true;
  difficulty: "EASY" | "MEDIUM" | "HARD";
}

const difficulty = (age: number): LevelExercise["difficulty"] => (age <= 7 ? "EASY" : age <= 10 ? "MEDIUM" : "HARD");
type Mc = [question: string, options: string[], answer: number];
/** Content bands by assessment age: 5–7 (Foundation–Year 2), 8–10 (Years 3–5), 11–13 (Years 6–8), 14–15 (Years 9–10). */
type Band = "young" | "middle" | "older" | "senior";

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

// Bands follow the Australian Curriculum (Science) year levels: Foundation–Year 2, Years 3–5, Years 6–8, Years 9–10.
const SCIENCE: Record<Band, ScienceLesson[]> = {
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
  // Years 9–10
  senior: [
    {
      title: "Body systems working together",
      strand: "Biological sciences",
      objectives: ["Explain how body systems respond to change", "Describe how the nervous and endocrine systems coordinate the body"],
      questions: [
        ["Keeping the body's internal conditions steady is called…", ["homeostasis", "photosynthesis", "evaporation"]],
        ["Which system carries fast electrical signals around the body?", ["the nervous system", "the digestive system", "the skeletal system"]],
        ["Hormones are carried around the body in the…", ["blood", "bones", "lungs"]],
      ],
    },
    {
      title: "Inheritance and DNA",
      strand: "Biological sciences",
      objectives: ["Describe how DNA carries inherited information", "Predict simple patterns of inheritance"],
      questions: [
        ["A section of DNA that codes for a characteristic is called…", ["a gene", "a cell wall", "an organ"]],
        ["Different versions of the same gene are called…", ["alleles", "atoms", "enzymes"]],
        ["An organism with two different alleles for a gene is…", ["heterozygous", "homozygous", "identical"]],
      ],
    },
    {
      title: "Atoms and the periodic table",
      strand: "Chemical sciences",
      objectives: ["Describe the structure of an atom", "Use the periodic table to predict properties"],
      questions: [
        ["Which particles are found in the nucleus of an atom?", ["protons and neutrons", "electrons only", "protons and electrons"]],
        ["Elements in the same group of the periodic table have…", ["similar chemical properties", "the same mass", "the same number of neutrons"]],
        ["The atomic number of an element is its number of…", ["protons", "neutrons", "shells"]],
      ],
    },
    {
      title: "Chemical reactions and their rates",
      strand: "Chemical sciences",
      objectives: ["Write word equations and explain conservation of mass", "Describe what changes the rate of a reaction"],
      questions: [
        ["In a chemical reaction in a sealed container, the total mass…", ["stays the same", "always increases", "always decreases"]],
        ["Which change usually speeds up a reaction?", ["raising the temperature", "cooling the mixture", "using larger lumps of solid"]],
        ["A substance that speeds up a reaction without being used up is…", ["a catalyst", "a product", "a solvent"]],
      ],
    },
    {
      title: "Motion, forces and energy",
      strand: "Physical sciences",
      objectives: ["Use Newton's laws to explain motion", "Describe energy transfers and transformations"],
      questions: [
        ["An object keeps moving at a steady speed in a straight line unless…", ["an unbalanced force acts on it", "it runs out of speed", "gravity is switched off"]],
        ["If the same force acts on a smaller mass, the acceleration is…", ["greater", "smaller", "zero"]],
        ["A falling ball changes gravitational potential energy mainly into…", ["kinetic energy", "chemical energy", "nuclear energy"]],
      ],
    },
    {
      title: "Earth's systems and the universe",
      strand: "Earth and space sciences",
      objectives: ["Explain how carbon moves between Earth's spheres", "Describe evidence for the origin of the universe"],
      questions: [
        ["Which process removes carbon dioxide from the atmosphere?", ["photosynthesis", "burning fuels", "respiration"]],
        ["The theory that the universe began from a hot, dense state and has expanded since is…", ["the Big Bang theory", "plate tectonics", "natural selection"]],
        ["Light from distant galaxies is shifted towards red because they are…", ["moving away from us", "moving towards us", "getting hotter"]],
      ],
    },
  ],
};

// WF-7c: Reading — decoding and phonics (F–2) → fluency, vocabulary, comprehension (3–5) → inference, author's purpose,
// evaluating sources (6–8). Australian Curriculum English (literacy) in spirit.
const READING: Record<Band, ContentLesson[]> = {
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
  // Years 9–10
  senior: [
    {
      title: "Reading closely for implied meaning",
      strand: "Comprehension",
      objectives: ["Infer meaning that is not stated", "Support an inference with evidence from the text"],
      questions: [
        ["An inference is best supported by…", ["evidence from the text", "a guess", "the reader's mood"]],
        ["'She checked her watch for the third time.' What does this most likely suggest?", ["She is anxious or impatient", "She has a new watch", "She cannot tell the time"]],
        ["Meaning that is suggested but not stated is called…", ["implicit", "explicit", "literal"]],
      ],
    },
    {
      title: "Evaluating arguments and evidence",
      strand: "Critical reading",
      objectives: ["Judge whether evidence supports a claim", "Recognise weak reasoning"],
      questions: [
        ["Which is the strongest evidence for a claim?", ["results from a large, well-run study", "one person's story", "a slogan"]],
        ["Judging everyone in a group from one example is…", ["a generalisation", "a statistic", "a citation"]],
        ["Attacking the person instead of their argument is…", ["a personal attack, not a reason", "strong evidence", "a fair summary"]],
      ],
    },
    {
      title: "Perspective, context and representation",
      strand: "Critical reading",
      objectives: ["Explain how context shapes a text", "Identify whose perspective is shown or left out"],
      questions: [
        ["The time and place in which a text was written is its…", ["context", "plot", "rhyme scheme"]],
        ["A text that shows only one group's view of an event is…", ["limited in perspective", "completely objective", "a summary"]],
        ["How a text portrays a person or group is called…", ["representation", "punctuation", "pagination"]],
      ],
    },
    {
      title: "Analysing an author's style",
      strand: "Literature",
      objectives: ["Describe how language choices create style", "Compare the styles of two texts"],
      questions: [
        ["Short, clipped sentences in a chase scene mostly create…", ["pace and tension", "calm", "humour"]],
        ["An author's distinctive way of using language is their…", ["style", "setting", "genre"]],
        ["Repeating an image through a novel so it gathers meaning creates…", ["a motif", "a footnote", "a glossary"]],
      ],
    },
    {
      title: "Reading across texts",
      strand: "Comparing texts",
      objectives: ["Compare how two texts treat one theme", "Synthesise ideas from several sources"],
      questions: [
        ["Combining ideas from several texts into a new understanding is…", ["synthesising", "skimming", "quoting"]],
        ["When two texts treat the same theme differently, a reader should…", ["compare the choices each author makes", "decide one is wrong", "read only the shorter one"]],
        ["A reference in one text to another text is…", ["intertextuality", "alliteration", "a caption"]],
      ],
    },
    {
      title: "Reading media and persuasive texts",
      strand: "Media literacy",
      objectives: ["Identify persuasive techniques in media", "Check the reliability of a source"],
      questions: [
        ["Which is a sign that an online source may be unreliable?", ["no author or sources are given", "it lists its references", "it is published by a university"]],
        ["A headline written to shock so that people click is…", ["sensationalised", "balanced", "peer reviewed"]],
        ["Checking a claim against other trusted sources is called…", ["corroborating", "paraphrasing", "skimming"]],
      ],
    },
  ],
};

// WF-7c: Writing — the main task is a written piece the tutor marks on paper; the check covers the mechanics only.
const WRITING: Record<Band, ContentLesson[]> = {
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
  // Years 9–10
  senior: [
    {
      title: "Analytical essay",
      strand: "Analytical writing",
      objectives: ["Build an argument about a text with a clear thesis", "Support points with quotations and explanation"],
      task: "write a 500-word essay on how one character changes in a text you have studied",
      questions: [
        ["The sentence that states an essay's main argument is the…", ["thesis statement", "topic list", "bibliography"]],
        ["A body paragraph should usually begin with…", ["a topic sentence", "a quotation with no comment", "the conclusion"]],
        ["After quoting a text, a writer should…", ["explain how the quotation supports the point", "move on straight away", "repeat the quotation"]],
      ],
    },
    {
      title: "Persuasive writing for a real audience",
      strand: "Persuasive writing",
      objectives: ["Choose arguments and evidence for an audience", "Answer the other side's strongest point"],
      task: "write a letter to a local council arguing for or against a change in your area",
      questions: [
        ["Answering an opposing argument in your own writing is called…", ["rebuttal", "repetition", "summary"]],
        ["Which opening best suits a formal letter to a council?", ["I am writing to request", "Hey guys", "Guess what"]],
        ["Which is an appeal to evidence?", ["Surveys show that 70% of residents agree", "Everyone knows it is true", "Only a fool would disagree"]],
      ],
    },
    {
      title: "Narrative with a sustained voice",
      strand: "Imaginative writing",
      objectives: ["Keep a consistent narrative voice", "Use structure such as flashback for effect"],
      task: "write a short story of about 600 words told by a narrator with a strong, distinct voice",
      questions: [
        ["A scene that jumps back to an earlier time is…", ["a flashback", "a prologue only", "a cliffhanger"]],
        ["A narrator who says 'I' is writing in…", ["first person", "third person", "second person"]],
        ["'Show, don't tell' means…", ["reveal feelings through actions and details", "explain every feeling directly", "add more adjectives"]],
      ],
    },
    {
      title: "Feature article",
      strand: "Informative writing",
      objectives: ["Organise information with headings and an engaging lead", "Blend facts, quotations and explanation"],
      task: "write a feature article for a school magazine about an issue that affects students",
      questions: [
        ["The opening of a feature article, meant to hook the reader, is the…", ["lead", "index", "caption"]],
        ["Which belongs in a feature article?", ["quotations from people involved", "a rhyme scheme", "stage directions"]],
        ["Subheadings in an article help readers to…", ["find their way through the text", "count the words", "check the spelling"]],
      ],
    },
    {
      title: "Comparing two texts",
      strand: "Analytical writing",
      objectives: ["Structure a comparison point by point", "Use comparative language accurately"],
      task: "write a comparison of how two texts present the same theme",
      questions: [
        ["Which word signals a contrast?", ["whereas", "similarly", "likewise"]],
        ["A point-by-point comparison…", ["discusses both texts under each idea", "describes one text only", "lists quotations without comment"]],
        ["Which sentence compares?", ["Both poems use the sea as a symbol of freedom.", "The first poem is about the sea.", "I liked the poem."]],
      ],
    },
    {
      title: "Editing and referencing",
      strand: "Editing",
      objectives: ["Edit for concision and formal tone", "Acknowledge sources correctly"],
      task: "edit an earlier essay for concision and add a correct reference list",
      questions: [
        ["Presenting someone else's words as your own is…", ["plagiarism", "paraphrasing", "proofreading"]],
        ["Which sentence is the most concise?", ["The results were clear.", "The results that we got were clear in nature.", "It was the case that the results were clear."]],
        ["A list of the sources used, placed at the end of a text, is a…", ["reference list", "glossary", "contents page"]],
      ],
    },
  ],
};

// WF-7c: STEM is project work with no level sequence (WF-7b), so 5 projects per band, each mixing science, maths and design.
const STEM: Record<Band, ContentLesson[]> = {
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
    {
      title: "Shadow tracker",
      strand: "Earth and space",
      objectives: ["Observe how a shadow changes through the day", "Measure and compare lengths"],
      task: "trace a friend's shadow in chalk three times in one day and measure each one in hand spans",
      questions: [
        ["What makes a shadow?", ["an object blocking light", "the wind", "a loud sound"]],
        ["When is your shadow shortest?", ["around midday", "early in the morning", "at sunset"]],
        ["A shadow was 6 hand spans long in the morning and 2 at lunch. How much shorter was it at lunch?", ["4 hand spans", "8 hand spans", "2 hand spans"]],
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
    {
      title: "Marble run",
      strand: "Forces and design",
      objectives: ["Explain how slope and friction change speed", "Time repeated trials and find the typical result"],
      task: "build a marble run that takes as close to 10 seconds as possible, time three runs and improve it",
      questions: [
        ["What makes the marble speed up on a slope?", ["gravity", "friction", "magnetism"]],
        ["A rougher track makes the marble…", ["slow down", "speed up", "float"]],
        ["Three runs took 4, 5 and 6 seconds. What is the mean time?", ["5 seconds", "15 seconds", "6 seconds"]],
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
    {
      title: "Water filter",
      strand: "Materials and design",
      objectives: ["Compare how materials separate mixtures", "Measure and report results fairly"],
      task: "build a filter from sand, gravel and cloth, test it with muddy water and compare designs",
      questions: [
        ["Which process separates sand from water?", ["filtration", "evaporation only", "magnetism"]],
        ["Why test each filter with the same dirty water?", ["to make the test fair", "to save water", "to make it faster"]],
        ["Filter A left 12 mL of sediment and filter B left 5 mL. Which filtered better?", ["filter B", "filter A", "they were the same"]],
      ],
    },
  ],
  // Years 9–10
  senior: [
    {
      title: "Bridge under load",
      strand: "Engineering design",
      objectives: ["Test how shape affects strength", "Record loads in a table and graph the results"],
      task: "build two bridge designs from the same materials, load each until it fails and graph load against design",
      questions: [
        ["Which shape makes a truss bridge strong?", ["triangles", "circles", "long flat rectangles"]],
        ["The force that squeezes the top of a loaded beam is…", ["compression", "tension", "friction"]],
        ["A fair test changes…", ["one variable at a time", "every variable at once", "nothing"]],
      ],
    },
    {
      title: "Data logger for the local environment",
      strand: "Digital technologies and data",
      objectives: ["Collect and clean a data set", "Find and explain a trend"],
      task: "record temperature or noise at set times for a week, graph it and explain one pattern",
      questions: [
        ["A value far from the rest of a data set is…", ["an outlier", "a median", "a variable"]],
        ["Which graph best shows change over time?", ["a line graph", "a pie chart", "a tally"]],
        ["Before trusting a pattern in data, you should check…", ["how the data were collected", "the colour of the graph", "the length of the report"]],
      ],
    },
    {
      title: "Solar oven",
      strand: "Energy and design",
      objectives: ["Apply heat transfer to a design", "Calculate and compare temperature change"],
      task: "design, build and test a solar oven, then change one feature and measure the difference",
      questions: [
        ["A shiny surface inside a solar oven is used to…", ["reflect light onto the food", "absorb all the light", "cool the oven"]],
        ["A clear lid helps because it…", ["lets light in and traps warm air", "blocks the light", "makes the oven lighter"]],
        ["Oven A rose from 20°C to 62°C and oven B from 20°C to 48°C. How much warmer did A get than B?", ["14 degrees", "42 degrees", "28 degrees"]],
      ],
    },
    {
      title: "Modelling the spread of an idea",
      strand: "Mathematical modelling",
      objectives: ["Model growth with a rule", "Compare a model with real data"],
      task: "simulate how a message spreads through a class, record each round and fit a rule to it",
      questions: [
        ["If the number of people who know a rumour doubles each hour, the growth is…", ["exponential", "linear", "constant"]],
        ["Starting with 1 person and doubling each hour, how many know after 5 hours?", ["32", "10", "25"]],
        ["A model is useful when it…", ["matches the main pattern in real data", "is complicated", "uses large numbers"]],
      ],
    },
    {
      title: "App prototype for a community problem",
      strand: "Digital technologies and design",
      objectives: ["Define a problem from user research", "Prototype and test a solution with users"],
      task: "interview three people about a local problem, sketch an app that helps and test the sketch with them",
      questions: [
        ["A quick, rough version of a product made for testing is…", ["a prototype", "a patent", "a database"]],
        ["Feedback from users should be used to…", ["improve the next version", "prove the first idea was right", "choose colours only"]],
        ["A step-by-step plan that solves a problem is…", ["an algorithm", "a variable", "a pixel"]],
      ],
    },
  ],
};

export const SCIENCE_LESSONS_PER_LEVEL = 6;
const band = (age: number): Band => (age <= 7 ? "young" : age <= 10 ? "middle" : age <= 13 ? "older" : "senior");

/** WF-7b: the Science lessons seeded at an assessment age (5–7 = F–Year 2, 8–10 = Years 3–5, 11–13 = Years 6–8, 14–15 = Years 9–10). */
export function scienceLessons(age: number): ScienceLesson[] {
  return SCIENCE[band(age)];
}

const CONTENT = { SCIENCE, READING, WRITING, STEM };
export type ContentSubject = keyof typeof CONTENT;
/** WF-7c: subjects whose level lessons come from this module (English and Maths have their own titles in the seed). */
export const CONTENT_SUBJECTS = Object.keys(CONTENT) as ContentSubject[];

/** WF-7c: the lessons seeded at an assessment age for Science, Reading, Writing (6 each) or STEM (5 projects), by band. */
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

/** The exercises of a level lesson. English and Mathematics come from the Skill Map (one Quick Check per step); the rest from this module. */
export function levelExercises(subject: "ENGLISH" | "MATHEMATICS" | ContentSubject, ageYear: number, lessonIndex: number): LevelExercise[] {
  if (subject === "MATHEMATICS" || subject === "ENGLISH") {
    const e = skillExercise(subject, ageYear, lessonIndex);
    return e ? [e] : [];
  }
  return [check(subject, ageYear, lessonIndex)];
}

/** CUR-12: the SkillStep rows for every band step; title and goal come from the band's seeded lesson at that position. */
export function bandStepRows(): TreeStep[] {
  return BAND_STEPS.map((s) => {
    const l = contentLessons(s.subject, ageForYear(s.year))[s.lesson - 1];
    return { code: bandStepCode(s), subject: s.subject, topic: s.topic, year: s.year, sequenceOrder: s.lesson, title: l.title, goal: l.objectives.join("; "), codes: s.codes };
  });
}

/** CUR-12: writes the Science, Reading, Writing and STEM strands, topics and steps. Returns step code → id. Safe to run again. */
export async function seedBandSteps(db: Db): Promise<Record<string, string>> {
  const rows = bandStepRows();
  const ids: Record<string, string> = {};
  for (const subject of BAND_SUBJECTS) {
    const { strands, topics } = BAND_MAP[subject];
    Object.assign(ids, await seedTree(db, subject, strands, topics, rows.filter((r) => r.subject === subject)));
  }
  return ids;
}
