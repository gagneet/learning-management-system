// @featuretrace:lesson-plans — Year 6 English lesson plans (LP-11), one per Skill Map step, written for AetherLearn.
// Layer: domain
// Data flow: ENGLISH_6_PLANS → PLATFORM_PLANS → lessonPlanOf (platform lessons), seed contentData (global)
// Related: lib/curriculum/plans/index.ts
//          lib/curriculum/english.ts
// Tests: tests/api/lesson-plan-content.test.ts
//
// I do, we do, you do: the tutor models in "teach", the group practises together in "guided", each student works alone in
// "independent". Three plans read the Year 6 passage (the Market Street council plan, EN-COMP-6A). Prompts never repeat a
// Quick Check question. Not yet reviewed by a teacher (see tasks/archive/lessons/LP-11-content-year-6.md).
import type { LessonPlan, PracticeItem } from "../lesson-plan";

const q = (prompt: string, answer: string): PracticeItem => ({ prompt, answer });
/** 45-minute Year 6 lesson. */
const MINUTES = { warmUp: 5, teach: 12, guided: 10, independent: 13, check: 5 };
/** The Year 6 reading passage lives on this step (lib/curriculum/english.ts). */
const YEAR_6_PASSAGE = "EN-COMP-6A";

export const ENGLISH_6_PLANS: Record<string, LessonPlan> = {
  "EN-SPELL-6A": {
    version: 1,
    objective: "I can use Greek and Latin roots to spell a word and work out what it means.",
    successCriteria: [
      "I can find the root in a long word.",
      "I can use the meaning of a root to work out a new word.",
      "I can spell a word by building it from its root and its prefix or suffix.",
    ],
    vocabulary: [
      { word: "root", meaning: "the main part of a word that carries its meaning, often from Greek or Latin" },
      { word: "prefix", meaning: "a part added to the start of a word, like 'sub' or 'tele'" },
      { word: "suffix", meaning: "a part added to the end of a word, like 'ology' or 'able'" },
      { word: "word family", meaning: "a group of words that share a root" },
    ],
    warmUp: {
      title: "Build a word",
      steps: [
        "Revise the step below (Year 5): base words, prefixes and suffixes.",
        "Write 'happy' on the board. Students build as many words as they can in two minutes: unhappy, happiness, happily.",
      ],
      items: [q("Add a prefix and a suffix to 'kind'.", "unkindness or unkindly"), q("Write the plural of 'cactus'.", "cacti (cactuses is also used)")],
    },
    teach: {
      explain:
        "Many English words are built from Greek and Latin parts. If you know what a root means, you can often work out a word you have never seen, and you can spell it in chunks. 'Bio' means life, 'geo' means earth, 'micro' means small, 'scope' means look at, 'dict' means say, 'rupt' means break and 'spect' means look. Find the root first, then the prefix and suffix, then put the meanings together.",
      workedExamples: [
        {
          problem: "I do: work out what 'biology' means.",
          steps: ["I split it: bio + logy.", "'Bio' means life. 'Logy' means the study of.", "So biology is the study of living things."],
          answer: "the study of living things (bio = life, logy = study of)",
        },
        {
          problem: "I do: spell 'interrupt'.",
          steps: ["I find the root: 'rupt' means break.", "The prefix is 'inter', meaning between. To interrupt is to break in between.", "inter + rupt: the double r comes from inter ending in r and rupt starting with r."],
          answer: "i-n-t-e-r-r-u-p-t",
        },
        {
          problem: "I do: find words in the 'spect' family.",
          steps: ["'Spect' means look.", "inspect: look into. spectator: someone who looks on. respect: look again, think well of.", "All three are spelt with s-p-e-c-t."],
          answer: "inspect, spectator, respect",
        },
      ],
    },
    guided: {
      title: "We do: root detectives",
      steps: ["Show each word on the board.", "The group finds the root, says what it means and builds the meaning together.", "Everyone writes the word in chunks on a whiteboard."],
      items: [
        q("What does 'geology' mean?", "the study of the earth (geo = earth, logy = study of)"),
        q("'Micro' means small and 'scope' means look at. What is a microscope for?", "looking at very small things"),
        q("What do 'dictionary', 'predict' and 'contradict' share?", "the root 'dict', meaning say"),
        q("Spell 'erupt' and say how the root fits its meaning.", "e-r-u-p-t: rupt means break; a volcano breaks out"),
      ],
    },
    independent: {
      title: "You do: word families",
      steps: ["Use the root list on your sheet.", "Answer each one, then write the word in chunks."],
      items: [
        q("What does 'biography' mean? (graph = write)", "a written story of someone's life"),
        q("'Aud' means hear. Write two words with this root.", "audience and audio (also audible, auditorium)"),
        q("'Struct' means build. What does a construction worker do?", "builds things"),
        q("'Vis' means see. What does 'invisible' mean?", "not able to be seen"),
        q("Spell the word that means 'able to be seen': visib__", "visible"),
        q("'Therm' means heat. What does a thermos do?", "keeps drinks hot (or cold)"),
        q("Which word does not belong: 'transport', 'import', 'portion'? Why?", "portion: it does not have the root 'port' meaning carry"),
        q("Split 'telephone' into parts and give the meaning of each.", "tele (far) + phone (sound): sound from far away"),
      ],
    },
    fastFinisher: {
      title: "Invent a word",
      steps: ["Join two roots from the list to invent a new word, like 'aquascope'.", "Write its meaning and use it in a sentence."],
    },
    support:
      "Give the student a root card list with a picture for each meaning. Have them cover the prefix and suffix with a finger to find the root, then say its meaning before reading the whole word. Keep to three roots in one session.",
    resources: ["A Greek and Latin root card list", "Dictionaries (print or online)", "Mini whiteboards and markers"],
    minutes: MINUTES,
  },

  "EN-GRAM-6A": {
    version: 1,
    objective: "I can add an embedded clause to a sentence and choose exact verbs and adverbs.",
    successCriteria: [
      "I can find an embedded clause inside a sentence.",
      "I can add one with commas or with 'who', 'which' or 'that'.",
      "I can swap a plain verb for one that shows exactly how something happens.",
    ],
    vocabulary: [
      { word: "clause", meaning: "a group of words with a verb" },
      { word: "embedded clause", meaning: "a clause tucked inside another sentence to add information" },
      { word: "relative pronoun", meaning: "who, which or that: words that often start an embedded clause" },
      { word: "adverb", meaning: "a word that tells how, when or where something happens" },
    ],
    warmUp: {
      title: "Main or subordinate?",
      steps: ["Revise the step below (Year 5): main and subordinate clauses.", "Read each sentence. Students point to the part that can stand alone."],
      items: [
        q("Find the main clause: 'Although it rained, we finished the game.'", "we finished the game"),
        q("Find the subordinate clause: 'The dog barked when the postie came.'", "when the postie came"),
      ],
    },
    teach: {
      explain:
        "An embedded clause sits inside a sentence and adds information about a noun. It often starts with who, which or that, and it can be marked off with commas. If you take it out, the sentence still makes sense. Writers also choose verbs and adverbs with care: 'walked' tells us little, but 'trudged' or 'strolled' shows how. An adverb like 'reluctantly' or 'abruptly' sharpens a verb further.",
      workedExamples: [
        {
          problem: "I do: add an embedded clause to 'The koala slept in the fork of the tree.'",
          steps: ["I choose the noun to describe: the koala.", "I write a clause about it: which had eaten all morning.", "I tuck it in after the noun, with a comma on each side."],
          answer: "The koala, which had eaten all morning, slept in the fork of the tree.",
        },
        {
          problem: "I do, from the Market Street text: 'Some shop owners are worried that customers who drive will shop elsewhere.'",
          steps: ["I look for who, which or that after a noun: customers who drive.", "'who drive' tells us which customers.", "Take it out: 'customers will shop elsewhere' still makes sense, but it changes the meaning."],
          answer: "embedded clause: who drive",
        },
        {
          problem: "I do: make 'The boy went down the hall' more exact.",
          steps: ["'Went' does not show how. Was he sneaky, tired or in a hurry?", "I choose tired: 'trudged'.", "I add an adverb that fits: 'slowly' adds little, so I use 'wearily'."],
          answer: "The boy trudged wearily down the hall.",
        },
      ],
    },
    guided: {
      title: "We do: tuck it in",
      steps: ["Read each sentence together.", "Agree where the embedded clause goes, then write the sentence on whiteboards with the commas."],
      items: [
        q("Add 'who had trained for months' to: 'The swimmer won the race.'", "The swimmer, who had trained for months, won the race."),
        q("Find the embedded clause: 'The ute that was parked outside belongs to my uncle.'", "that was parked outside"),
        q("Choose a better verb: 'The wave ___ against the rocks.' (hit, smashed, went)", "smashed"),
        q("Read the Market Street text. Rewrite 'The council will decide next month' with an embedded clause about the council.", "One answer: The council, which meets on Tuesdays, will decide next month."),
      ],
    },
    independent: {
      title: "You do: sharpen the sentence",
      steps: ["Answer each one in full sentences.", "Check your commas: one before and one after the embedded clause."],
      items: [
        q("Find the embedded clause: 'My aunt, who lives in Darwin, sent me a postcard.'", "who lives in Darwin"),
        q("Add an embedded clause to: 'The cyclone hit the coast.'", "One answer: The cyclone, which had grown stronger overnight, hit the coast."),
        q("Add an embedded clause beginning with 'who' to: 'The girl scored the winning goal.'", "One answer: The girl who joined the team last week scored the winning goal."),
        q("Choose the most exact verb: 'The kookaburra ___ from the branch.' (laughed, cackled, made a noise)", "cackled"),
        q("Replace 'said' with a more exact verb: 'Stop that!' she said.", "One answer: shouted, snapped or ordered"),
        q("Add an adverb that sharpens the verb: 'The old man climbed the stairs.'", "One answer: The old man climbed the stairs slowly and painfully."),
        q("Take out the embedded clause. Does it still make sense? 'The book, which I borrowed yesterday, is overdue.'", "The book is overdue. Yes, it still makes sense."),
        q("Write one sentence about a school excursion with an embedded clause and an exact verb.", "Answers vary: check for an embedded clause with commas or who/which/that, and a precise verb."),
      ],
    },
    fastFinisher: {
      title: "Stretch it",
      steps: ["Start with 'The dog ran.'", "Improve it three times: an exact verb, then an adverb, then an embedded clause. Read each version aloud."],
    },
    support:
      "Write the main sentence on a strip of card, cut it after the noun, and let the student slide in a second strip with the embedded clause. Commas go on the cuts. For verbs, give a short list of three to choose from rather than an open choice.",
    resources: ["Sentence strips and scissors", "The Year 6 reading passage (Market Street)", "A verb thesaurus or word bank", "Mini whiteboards and markers"],
    passageStep: YEAR_6_PASSAGE,
    minutes: MINUTES,
  },

  "EN-VOCAB-6A": {
    version: 1,
    objective: "I can recognise words chosen to make a reader feel something, and explain how they work.",
    successCriteria: [
      "I can pick the most emotive word from a group with a similar meaning.",
      "I can say what feeling a word creates.",
      "I can explain what an idiom means and why a writer used it.",
    ],
    vocabulary: [
      { word: "emotive language", meaning: "words chosen to make the reader feel something strongly" },
      { word: "connotation", meaning: "the feeling a word carries, beyond its plain meaning" },
      { word: "idiom", meaning: "a saying whose meaning is not the meaning of its words, like 'under the weather'" },
      { word: "figurative", meaning: "not meant word for word; it paints a picture" },
    ],
    warmUp: {
      title: "Exact words",
      steps: ["Revise the step below (Year 5): choosing precise words.", "Write 'big' on the board. Students suggest more precise words for a big wave, a big meal and a big mistake."],
      items: [q("A more precise word for a big wave", "One answer: towering or enormous"), q("A more precise word for a big mistake", "One answer: serious or costly")],
    },
    teach: {
      explain:
        "Words with a similar meaning can carry very different feelings. 'Slim' and 'skinny' both mean thin, but 'slim' sounds kind and 'skinny' can sound unkind. That feeling is the word's connotation. Writers choose emotive words to make us feel pity, anger, fear or admiration. Idioms and other figurative phrases also carry feeling: 'it cost an arm and a leg' sounds more dramatic than 'it was expensive'. Ask: what does the word mean, and how does it make me feel?",
      workedExamples: [
        {
          problem: "I do: compare 'The dog was hungry' with 'The dog was starving and abandoned.'",
          steps: ["'Hungry' is plain: it just tells us a fact.", "'Starving' is much stronger, and 'abandoned' makes us think someone left it.", "Together they make the reader feel pity and want to help."],
          answer: "'starving' and 'abandoned' are emotive; they create pity",
        },
        {
          problem: "I do: explain the idiom in 'Our team was over the moon after the grand final.'",
          steps: ["Nobody jumped over the moon, so it is not literal.", "It means very happy.", "The writer used it because it sounds joyful and lively."],
          answer: "it means extremely happy; it makes the joy sound big",
        },
        {
          problem: "I do: choose between 'crowd', 'swarm' and 'throng' for shoppers at a sale, if I want readers to feel uneasy.",
          steps: ["'Crowd' is neutral.", "'Throng' sounds busy but cheerful.", "'Swarm' makes people sound like insects, out of control."],
          answer: "swarm",
        },
      ],
    },
    guided: {
      title: "We do: feeling scale",
      steps: ["Draw a line on the board from 'mild' to 'strong'.", "The group places each word on the line, then says what feeling it creates."],
      items: [
        q("Order from mild to strong: furious, annoyed, cross", "annoyed, cross, furious"),
        q("What feeling does 'heroic' create about a firefighter?", "admiration"),
        q("What does the idiom 'break the ice' mean?", "to start talking and make people feel relaxed"),
        q("Which sounds kinder: 'curious' or 'nosy'?", "curious"),
      ],
    },
    independent: {
      title: "You do: word choices",
      steps: ["Answer each question.", "For 'why' questions, write one full sentence."],
      items: [
        q("Which word is most emotive: 'The bushfire ___ the town.' (reached, ravaged, entered)", "ravaged"),
        q("What feeling does 'heartless' create about a person?", "anger or disapproval"),
        q("What does 'under the weather' mean?", "feeling a little unwell"),
        q("Rewrite with emotive language: 'The beach had some rubbish on it.'", "One answer: The beach was buried under filthy, choking rubbish."),
        q("Which word makes a decision sound wise: 'careful' or 'timid'?", "careful"),
        q("A writer calls a footy team 'gallant'. What does the writer think of them?", "the writer admires them for being brave"),
        q("What does 'let the cat out of the bag' mean?", "to tell a secret by mistake"),
        q("Why might a charity advertisement use the word 'desperate' instead of 'in need'?", "it is stronger, so readers feel more pity and are more likely to give"),
      ],
    },
    fastFinisher: {
      title: "Two reports",
      steps: ["Write two sentences about the same storm: one plain, one with emotive language.", "Underline the emotive words and label the feeling each one creates."],
    },
    support:
      "Use a set of word cards with similar meanings and a simple feeling scale (calm to strong). Let the student sort the cards before explaining them. For idioms, draw the literal picture together first, then talk about what it really means.",
    resources: ["Word cards in groups of similar meaning", "A feeling scale strip", "A list of common Australian idioms", "Mini whiteboards and markers"],
    minutes: MINUTES,
  },

  "EN-COMP-6A": {
    version: 1,
    objective: "I can compare viewpoints in a text and decide which ideas are backed by evidence.",
    successCriteria: [
      "I can name the different viewpoints in a text.",
      "I can find the evidence a writer gives for a view.",
      "I can say whether a claim is supported or only an opinion.",
    ],
    vocabulary: [
      { word: "viewpoint", meaning: "what a person or group thinks about an issue" },
      { word: "evidence", meaning: "facts or results that show something is true" },
      { word: "claim", meaning: "something a person says is true" },
      { word: "balanced", meaning: "giving more than one side fairly" },
    ],
    warmUp: {
      title: "What does it suggest?",
      steps: [
        "Revise the step below (Year 5): inferring and summarising.",
        "Read aloud: 'Sam slammed the door and threw his bag on the floor.' Ask: how is Sam feeling? How do you know?",
      ],
      items: [q("How is Sam feeling, and what clue tells you?", "angry or upset: he slammed the door and threw his bag")],
    },
    teach: {
      explain:
        "Many texts show more than one viewpoint. A strong reader asks: who thinks what, and why? Then the reader checks the evidence. Evidence is something that can be counted, measured or checked, like a survey or a result from another place. A worry or a feeling is not evidence on its own, even if it is reasonable. A balanced text gives more than one view and lets the reader decide.",
      workedExamples: [
        {
          problem: "I do: read the Market Street text and list the viewpoints.",
          steps: ["I read it once through.", "The council thinks closing the street will make it safer for people on foot.", "Some shop owners worry customers who drive will go elsewhere."],
          answer: "two viewpoints: the council (safety) and some shop owners (fewer customers)",
        },
        {
          problem: "I do: which viewpoint has evidence behind it?",
          steps: ["I look for something counted or measured.", "A nearby town closed a similar street, and a count showed weekend visitors rose by a third.", "That is evidence. It supports the council, and it answers the shop owners' worry."],
          answer: "the count from the nearby town; it supports closing the street",
        },
        {
          problem: "I do: is the shop owners' worry wrong?",
          steps: ["A worry is not evidence, but it can still be fair.", "The other town is only one example; Market Street might be different.", "So the evidence makes the worry less likely, but does not prove it wrong."],
          answer: "not proven wrong; the evidence only makes it less likely",
        },
      ],
    },
    guided: {
      title: "We do: claim or evidence?",
      steps: ["Read the text together, one sentence at a time.", "For each sentence, the group holds up a card: claim, evidence or fact about the plan."],
      items: [
        q("'It says the change will make the street safer for people on foot.' Claim or evidence?", "claim: the council says it, but no proof is given"),
        q("'A count showed that weekend visitors rose by a third.' Claim or evidence?", "evidence: it was counted"),
        q("Whose view does the writer give last?", "the council's: it will decide next month"),
        q("What more evidence would help the shop owners' side?", "One answer: sales figures from shops in the other town before and after"),
      ],
    },
    independent: {
      title: "You do: weigh it up",
      steps: ["Reread the Market Street text.", "Answer in full sentences and quote the text where you can."],
      items: [
        q("In your own words, what is the council's plan?", "to stop cars using Market Street on weekends"),
        q("Who might be pleased with the plan? Give a reason.", "people who walk or shop on foot, because the street would be safer"),
        q("Quote the words that show a worry.", "'Some shop owners are worried that customers who drive will shop elsewhere.'"),
        q("Does the writer say which side is right? How can you tell?", "no: the writer gives both views and says the council will decide"),
        q("Why does the writer say 'a nearby town' and 'a similar street'?", "to show the example is close enough to compare with Market Street"),
        q("What does 'rose by a third' tell us?", "there were about a third more weekend visitors than before"),
        q("Write one question you would ask the council before it decides.", "One answer: How will people who cannot walk far get to the shops?"),
        q("Which side do you agree with? Give one reason from the text.", "Answers vary: a view with a reason taken from the text"),
      ],
    },
    fastFinisher: {
      title: "Write a letter",
      steps: ["Write a short letter to the council from a shop owner or a parent.", "Use one piece of evidence from the text and one reason of your own."],
    },
    support:
      "Give the student two highlighters: one colour for the council's view and one for the shop owners'. Then underline anything that was counted or measured. Read the text aloud with them and stop after each sentence to ask: who is saying this?",
    resources: ["The Year 6 reading passage (Market Street), printed", "Two highlighters per student", "Claim and evidence cards"],
    passageStep: YEAR_6_PASSAGE,
    minutes: MINUTES,
  },

  "EN-TEXT-6A": {
    version: 1,
    objective: "I can tell objective from subjective language and spot bias in how a text is written.",
    successCriteria: [
      "I can tell objective language (facts, measured words) from subjective language (feelings, judgements).",
      "I can spot words a writer chose to push the reader one way.",
      "I can rewrite a biased sentence so it is objective.",
    ],
    vocabulary: [
      { word: "objective", meaning: "based on facts, not on feelings" },
      { word: "subjective", meaning: "based on someone's feelings or opinions" },
      { word: "bias", meaning: "leaning towards one side and not treating the others fairly" },
      { word: "modal word", meaning: "a word like must, should, might or perhaps that shows how sure or forceful a statement is" },
    ],
    warmUp: {
      title: "Fact or opinion?",
      steps: ["Revise the step below (Year 4): fact and opinion.", "Read each sentence aloud. Students show F or O on a card."],
      items: [
        q("'Uluru is in the Northern Territory.' Fact or opinion?", "fact"),
        q("'Uluru is the most beautiful place in Australia.' Fact or opinion?", "opinion"),
      ],
    },
    teach: {
      explain:
        "Objective language sticks to facts that can be checked: numbers, dates, what happened. Subjective language shows the writer's feelings and judgements, through words like 'disgraceful', 'brilliant' or 'sadly'. A text is biased when it uses subjective words to push us to one side and leaves out the other side. Modal words change how forceful a sentence is: 'must' pushes hard, 'might' and 'perhaps' are softer. Ask: could this be checked? Who gains if I believe it?",
      workedExamples: [
        {
          problem: "I do: is the Market Street text objective or subjective?",
          steps: ["I look for feeling words or judgements. 'Worried' is there, but it reports what shop owners feel.", "Most sentences can be checked: the plan, the count, the date of the decision.", "It gives both sides."],
          answer: "mostly objective and balanced",
        },
        {
          problem: "I do: rewrite the Market Street news to be biased against the plan.",
          steps: ["I add judgement words: 'The council's reckless plan …'.", "I leave out the count from the nearby town.", "I use a forceful modal: 'Shops will surely close.'"],
          answer: "The council's reckless plan to shut Market Street will surely drive customers away and close local shops.",
        },
        {
          problem: "I do: make this sentence objective: 'The ridiculous new skate park wastes far too much money.'",
          steps: ["I find the judgement words: ridiculous, wastes, far too much.", "I keep only what can be checked: there is a new skate park, and it cost a certain amount.", "I write the fact plainly."],
          answer: "The new skate park cost $350 000.",
        },
      ],
    },
    guided: {
      title: "We do: spot the push",
      steps: ["Read each sentence together.", "Circle any judgement words, then vote: objective or subjective?"],
      items: [
        q("'The library opens at 9 am on Saturdays.' Objective or subjective?", "objective"),
        q("'Our pathetic library hardly ever opens.' Which words show bias?", "pathetic, hardly ever"),
        q("Which is softer: 'Students must wear hats' or 'Students should perhaps wear hats'?", "Students should perhaps wear hats"),
        q("Why might a toothpaste advertisement say 'recommended by dentists'?", "to make us trust the product because experts seem to approve"),
      ],
    },
    independent: {
      title: "You do: rewrite it fairly",
      steps: ["Answer each question.", "For rewrites, keep the facts and remove the judgement."],
      items: [
        q("Objective or subjective: 'The bridge is 503 metres long.'", "objective"),
        q("Objective or subjective: 'The bridge is an ugly eyesore.'", "subjective"),
        q("Find the biased words: 'Greedy developers want to destroy our beloved park.'", "greedy, destroy, beloved"),
        q("Rewrite objectively: 'The useless bus is always disgracefully late.'", "One answer: The bus arrived after its timetabled time on four days last week."),
        q("Put in order, softest to most forceful: must, might, should", "might, should, must"),
        q("An article quotes only people who like a new road. What is missing?", "the views of people who do not like it, so it is biased"),
        q("Why might a writer say 'everybody knows' before an opinion?", "to make the opinion sound like a fact that cannot be argued with"),
        q("Write one objective and one subjective sentence about your school.", "Answers vary: one checkable fact, one sentence with a judgement"),
      ],
    },
    fastFinisher: {
      title: "Two headlines",
      steps: ["Write two headlines about the Market Street plan: one for the plan, one against it.", "Underline the words that show the bias."],
    },
    support:
      "Ask one question of each sentence: could I check this with a ruler, a clock, a count or a record? If yes, it is objective. Give the student a short list of common judgement words to look for, and work with two sentences at a time.",
    resources: ["The Year 6 reading passage (Market Street)", "Objective and subjective sorting cards", "Short newspaper or advertisement extracts", "Mini whiteboards and markers"],
    passageStep: YEAR_6_PASSAGE,
    minutes: MINUTES,
  },

  "EN-DEVICE-6A": {
    version: 1,
    objective: "I can explain how sound devices and imagery create an effect in a poem or story.",
    successCriteria: [
      "I can find alliteration, onomatopoeia, rhyme and repetition.",
      "I can say which sense an image appeals to.",
      "I can explain the effect a device has on the reader.",
    ],
    vocabulary: [
      { word: "alliteration", meaning: "words close together that start with the same sound" },
      { word: "onomatopoeia", meaning: "a word that sounds like the noise it names, like 'buzz'" },
      { word: "imagery", meaning: "words that help the reader see, hear, smell, taste or feel something" },
      { word: "rhythm", meaning: "the beat of the words when we read them aloud" },
    ],
    warmUp: {
      title: "Like or is?",
      steps: ["Revise the step below (Year 5): similes, metaphors and personification.", "Read each phrase. Students show S, M or P."],
      items: [
        q("'The wind howled through the gum trees.'", "personification"),
        q("'Her eyes were as bright as stars.'", "simile"),
      ],
    },
    teach: {
      explain:
        "Poets and storytellers choose words for their sound as well as their meaning. Alliteration repeats a starting sound to make a line memorable or to copy a movement. Onomatopoeia uses words that sound like the noise. Repetition stresses an idea and builds a beat. Imagery appeals to the senses so the reader can picture the scene. To explain a device, name it, quote it and say its effect: it makes the reader hear, feel or notice something.",
      workedExamples: [
        {
          problem: "I do: explain the sound in 'Rain rattled and rapped on the rusty roof.'",
          steps: ["I hear the r sound again and again: alliteration.", "'Rattled' and 'rapped' are short, sharp words, like raindrops hitting tin.", "The effect: we hear the rain as well as picture it."],
          answer: "alliteration of r; it copies the sound of rain on a tin roof",
        },
        {
          problem: "I do: find the senses in 'The smoky smell of the campfire and the crackle of burning bark.'",
          steps: ["'Smoky smell' appeals to smell.", "'Crackle' is onomatopoeia and appeals to hearing.", "Together they put the reader beside the fire."],
          answer: "smell and hearing; onomatopoeia: crackle",
        },
        {
          problem: "I do: say why a poem about the sea repeats 'and the waves roll in, and the waves roll in'.",
          steps: ["The same words come back, like waves.", "The rhythm is slow and steady.", "The effect: the reader feels the endless, calm movement of the sea."],
          answer: "repetition builds a rolling rhythm like the waves",
        },
      ],
    },
    guided: {
      title: "We do: name, quote, explain",
      steps: ["Read each line aloud together, listening to the sounds.", "Name the device, then build the explanation together on the board."],
      items: [
        q("Name the device: 'The magpie warbled, whistled and warned.'", "alliteration (w)"),
        q("Find the onomatopoeia: 'The screen door slammed with a bang.'", "bang (slammed also works)"),
        q("Which sense does 'the sour tang of a lemon' appeal to?", "taste"),
        q("What is the effect of 'Hush, hush, hush' at the start of a lullaby?", "repetition makes it soft and calming, like rocking a baby to sleep"),
      ],
    },
    independent: {
      title: "You do: device detective",
      steps: ["Read each line aloud quietly.", "Name the device and explain its effect in one sentence."],
      items: [
        q("Name the device: 'Fizz, pop, whoosh went the fireworks.'", "onomatopoeia"),
        q("Write a line of alliteration about a kangaroo.", "One answer: Kangaroos kick and cartwheel across the creek."),
        q("Which sense does 'the icy sting of the surf on my skin' appeal to?", "touch"),
        q("Find the alliteration: 'The dusty dirt road disappeared into the distance.'", "dusty, dirt, disappeared, distance (d)"),
        q("Why might a poet repeat 'Run, run, run!'?", "to build speed and urgency"),
        q("Explain the effect of 'The thunder grumbled over the hills.'", "personification and a low, rumbling sound: the storm sounds cross and threatening"),
        q("Find two senses in 'Hot chips, salty and crisp, crunched between my teeth.'", "taste and hearing (touch also works)"),
        q("Write a sentence about a storm that uses onomatopoeia and appeals to sight.", "Answers vary: a sound word (crash, boom) and a visual image"),
      ],
    },
    fastFinisher: {
      title: "Four-line poem",
      steps: ["Write a four-line poem about a beach, the bush or a city street.", "Use alliteration, one sound word and one image for a sense other than sight. Label each device."],
    },
    support:
      "Read every line aloud, more than once, so the student hears the device. Give a checklist card: same first sound? sound word? repeated words? which sense? For explanations, use the frame: 'The device is … The words … make the reader …'.",
    resources: ["Printed short poems by Australian poets", "A device checklist card", "Highlighters", "Mini whiteboards and markers"],
    minutes: MINUTES,
  },
};
