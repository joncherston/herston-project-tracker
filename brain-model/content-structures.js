/* ============================================================================
   BRAIN MODEL - TEACHING CONTENT, PART 1: STRUCTURES
   ----------------------------------------------------------------------------
   Everything students read about a brain part lives in this file (and in
   content-systems.js for circuits, networks and medications). Edit the text
   freely; no other file needs to change.

   Each entry:
     name      what the panel and labels show
     aka       other names (anatomical name, abbreviation)
     say       pronunciation, optional
     kind      division | hemisphere | lobe | gyrus | area | sulcus | deep | group
     parent    id of the entry it sits under in the "Parts" list
     color     colour on the model
     summary   one plain sentence
     does      bullet list: what it does
     damage    bullet list: what happens when it is injured or malfunctions
     remember  a memory hook
     pieces    which meshes belong to it (do not edit unless you rebuild data)
     fn        function colour group (cortex only)
     depth     surface | medial | deep : how far inside the brain it sits
     inside    parts that enclose it and must turn to glass to reveal it
   ========================================================================== */
(function () {
  "use strict";

  // Colour groups for the "Function" map of the cortex.
  var FUNCTIONS = {
    movement:    { name: "Movement",                    color: "#E4572E" },
    touch:       { name: "Touch and body sense",        color: "#F2A541" },
    vision:      { name: "Vision",                      color: "#C6465E" },
    hearing:     { name: "Hearing",                     color: "#3FA7A0" },
    language:    { name: "Language (left hemisphere)",  color: "#7BC950" },
    executive:   { name: "Planning and self-control",   color: "#4C86D9" },
    recognition: { name: "Recognising objects and faces", color: "#5FB58A" },
    spatial:     { name: "Attention and spatial sense", color: "#D9C046" },
    emotion:     { name: "Emotion and memory",          color: "#D77FB4" },
    body:        { name: "Inner body state and taste",  color: "#9B7BD4" }
  };

  var E = {};

  /* ------------------------------------------------------------------ whole */
  E["brain"] = {
    name: "The brain", kind: "division", color: "#D9B5A6",
    summary: "About 1.4 kg (3 lb) of tissue holding roughly 86 billion neurons, using about 20% of the body's energy.",
    does: [
      "Three big divisions: the cerebrum (thinking, sensing, voluntary action), the cerebellum (coordination) and the brainstem (survival functions).",
      "The wrinkled outer layer, the cerebral cortex, is only 2 to 4 mm thick but holds most of the brain's neuron cell bodies (gray matter).",
      "Underneath, white matter (bundles of myelinated axons) wires regions together."
    ],
    remember: "Start here, then use Expand and the Map control to take it apart layer by layer.",
    pieces: { cortex: "*", deep: "*" }
  };

  E["cerebrum"] = {
    name: "Cerebrum", kind: "division", parent: "brain", color: "#D9B5A6",
    say: "suh-REE-brum",
    summary: "The largest part of the brain: two hemispheres covered by the folded cerebral cortex.",
    does: [
      "Conscious thought, perception, language, memory and voluntary movement.",
      "Its surface is folded into ridges (gyri) and grooves (sulci), which packs about 2,500 square centimetres of cortex into the skull.",
      "Divided into four visible lobes on each side, plus the hidden insula and the limbic (cingulate) cortex on the inner surface."
    ],
    remember: "Gyri are the hills, sulci are the valleys. A very deep sulcus is called a fissure.",
    pieces: { cortex: "*" }
  };

  E["left-hemisphere"] = {
    name: "Left hemisphere", kind: "hemisphere", parent: "cerebrum", color: "#5B9BD5",
    summary: "The left half of the cerebrum. It controls and senses the right side of the body.",
    does: [
      "Language is mostly handled here in about 95% of right-handed people and about 70% of left-handed people.",
      "Tends to specialise in speech, grammar, reading, writing and step-by-step calculation.",
      "Controls the right hand, arm and leg, because motor pathways cross over in the brainstem."
    ],
    damage: [
      "A left-hemisphere stroke often causes weakness on the right side of the body and aphasia (loss of language)."
    ],
    remember: "\"Left-brained vs right-brained\" personalities are a myth. Both hemispheres work together on nearly every task; they differ in emphasis, not in who you are.",
    pieces: { cortex: "*", hemi: "lh" }
  };

  E["right-hemisphere"] = {
    name: "Right hemisphere", kind: "hemisphere", parent: "cerebrum", color: "#E39B4B",
    summary: "The right half of the cerebrum. It controls and senses the left side of the body.",
    does: [
      "Tends to specialise in spatial attention, recognising faces, reading emotional tone of voice and seeing the big picture.",
      "Directs attention to both sides of space, while the left hemisphere mostly attends to the right side.",
      "Controls the left hand, arm and leg."
    ],
    damage: [
      "A right-hemisphere stroke can cause left-sided weakness and hemispatial neglect: ignoring the left side of the world, even the left half of a dinner plate.",
      "People may be unaware of their own deficit (anosognosia)."
    ],
    remember: "Split-brain studies by Roger Sperry and Michael Gazzaniga showed what each hemisphere can do when the corpus callosum is cut.",
    pieces: { cortex: "*", hemi: "rh" }
  };

  /* ------------------------------------------------------------------ lobes */
  E["frontal-lobe"] = {
    name: "Frontal lobe", kind: "lobe", parent: "cerebrum", color: "#4E97D8",
    summary: "The brain's executive: planning, decisions, personality, voluntary movement and speech.",
    does: [
      "Executive functions in the prefrontal cortex: planning, judgment, working memory and impulse control.",
      "Voluntary movement, launched from the primary motor cortex along its back edge.",
      "Speech production in Broca's area, usually on the left.",
      "The last region to finish maturing, in the mid-20s."
    ],
    damage: [
      "Phineas Gage (1848) survived an iron rod through his frontal lobes but became impulsive and unreliable: \"no longer Gage.\"",
      "Weakness or paralysis on the opposite side of the body.",
      "Broca's aphasia: slow, effortful speech with good understanding."
    ],
    remember: "Frontal = front office. The CEO sits behind your forehead.",
    pieces: { cortex: ["precentral", "superiorfrontal-ant", "superiorfrontal-post", "rostralmiddlefrontal", "caudalmiddlefrontal", "parsopercularis", "parstriangularis", "parsorbitalis", "lateralorbitofrontal", "medialorbitofrontal", "paracentral", "frontalpole"] }
  };

  E["parietal-lobe"] = {
    name: "Parietal lobe", kind: "lobe", parent: "cerebrum", color: "#E2B33C",
    say: "puh-RYE-uh-tul",
    summary: "Touch, body awareness and the sense of where things are in space.",
    does: [
      "Receives touch, temperature, pain and body-position signals in the primary somatosensory cortex along its front edge.",
      "Builds a map of space around the body and guides reaching and attention.",
      "Helps with reading, writing and arithmetic, especially on the left."
    ],
    damage: [
      "Right parietal damage can cause hemispatial neglect of the left side of space.",
      "Numbness or loss of fine touch on the opposite side of the body.",
      "Trouble with calculation, writing and telling left from right (left parietal damage)."
    ],
    remember: "Parietal sits at the top, like a hat that feels: touch and \"where am I?\"",
    pieces: { cortex: ["postcentral", "superiorparietal", "inferiorparietal", "supramarginal", "precuneus"] }
  };

  E["temporal-lobe"] = {
    name: "Temporal lobe", kind: "lobe", parent: "cerebrum", color: "#56B36B",
    summary: "Hearing, understanding language, recognising objects and faces, and forming memories.",
    does: [
      "Processes sound in the primary auditory cortex.",
      "Understands speech in Wernicke's area, usually on the left.",
      "Identifies what you are looking at (the \"what\" pathway), including faces.",
      "Its inner surface wraps around the hippocampus and amygdala, which are central to memory and emotion."
    ],
    damage: [
      "Wernicke's aphasia: fluent but meaningless speech with poor understanding.",
      "Loss of the ability to form new memories when both medial temporal lobes are removed (patient H.M.).",
      "Prosopagnosia: being unable to recognise faces.",
      "Temporal lobe seizures can produce odd smells, deja vu or intense emotion."
    ],
    remember: "Temporal lobes sit by your temples, next to your ears: hearing and memory.",
    pieces: { cortex: ["superiortemporal-ant", "superiortemporal-post", "transversetemporal", "middletemporal", "inferiortemporal", "bankssts", "fusiform", "parahippocampal", "entorhinal", "temporalpole"] }
  };

  E["occipital-lobe"] = {
    name: "Occipital lobe", kind: "lobe", parent: "cerebrum", color: "#D9604C",
    say: "ok-SIP-ih-tul",
    summary: "The visual centre at the very back of the brain.",
    does: [
      "Receives signals from the eyes, relayed by the thalamus, in the primary visual cortex (V1).",
      "Surrounding areas analyse edges, colour, motion and depth before passing results forward.",
      "Each side sees the opposite half of the visual field."
    ],
    damage: [
      "Loss of vision in the opposite half of the visual field, even with healthy eyes (cortical blindness).",
      "Blindsight: some people respond to objects they report they cannot see.",
      "A blow to the back of the head makes you \"see stars\" because it stimulates visual cortex."
    ],
    remember: "Occipital = optical. Eyes in the front, vision in the back.",
    pieces: { cortex: ["pericalcarine", "cuneus", "lingual", "lateraloccipital"] }
  };

  E["insula"] = {
    name: "Insula", aka: "insular cortex, the \"hidden lobe\"", kind: "lobe", parent: "cerebrum", color: "#A27AD2", fn: "body",
    say: "IN-suh-luh",
    summary: "A patch of cortex folded deep inside the lateral sulcus. Use Expand to pull the lobes apart and reveal it.",
    does: [
      "Interoception: sensing the body's inner state, such as heartbeat, hunger, thirst and breathlessness.",
      "Taste (primary gustatory cortex) and the feeling of disgust.",
      "Adds the \"this feels bad\" quality to pain, and takes part in empathy.",
      "Drives cravings, including the urge to use drugs."
    ],
    damage: [
      "Some smokers who had strokes in the insula lost the urge to smoke almost overnight (Naqvi and colleagues, 2007).",
      "Overactive in anxiety disorders, where body signals are read as danger."
    ],
    remember: "Insula = \"island\". It is the island hidden under the frontal and temporal lobes, and it reads your insides.",
    pieces: { cortex: ["insula"] }
  };

  E["limbic-lobe"] = {
    name: "Cingulate cortex", aka: "limbic lobe, cingulate gyrus", kind: "lobe", parent: "cerebrum", color: "#DE86B4",
    say: "SING-gyoo-lit",
    summary: "A belt of cortex on the inner surface of each hemisphere, wrapped around the corpus callosum. It links emotion with thinking.",
    does: [
      "The front part (anterior cingulate) monitors conflict and errors, and registers how unpleasant pain is.",
      "The back part (posterior cingulate) is a hub of the default mode network, active during daydreaming and thinking about yourself.",
      "Part of the limbic system and the memory circuit."
    ],
    damage: [
      "Reduced motivation and emotional flatness after anterior cingulate damage.",
      "Altered activity is found in depression, OCD and chronic pain."
    ],
    remember: "Cingulate means \"belt\". Open the Midline cut view to see it hugging the corpus callosum.",
    pieces: { cortex: ["rostralanteriorcingulate", "caudalanteriorcingulate", "posteriorcingulate", "isthmuscingulate"] }
  };

  /* ---------------------------------------------------------- frontal gyri */
  E["precentral"] = {
    name: "Primary motor cortex", aka: "precentral gyrus, M1", kind: "gyrus", parent: "frontal-lobe", fn: "movement",
    summary: "The strip just in front of the central sulcus that sends the final \"move\" commands to the muscles.",
    does: [
      "Each spot controls a body part on the opposite side: the motor homunculus.",
      "Body parts needing fine control (hands, lips, tongue) get the most cortex.",
      "Its long axons form the corticospinal tract down to the spinal cord."
    ],
    damage: [
      "Weakness or paralysis of the matching body part on the opposite side (as in many strokes)."
    ],
    remember: "Motor is in front of the central sulcus, sensory behind it: \"M before S\".",
    pieces: { cortex: ["precentral"] }
  };
  E["superiorfrontal-post"] = {
    name: "Supplementary motor area", aka: "back of the superior frontal gyrus, SMA and premotor cortex", kind: "gyrus", parent: "frontal-lobe", fn: "movement",
    summary: "Plans and sequences movements before the primary motor cortex carries them out.",
    does: [
      "Prepares learned sequences, such as typing a word or playing a scale.",
      "Coordinates the two hands working together.",
      "Becomes active when you only imagine a movement."
    ],
    damage: ["Trouble starting movements or performing them in the right order."],
    pieces: { cortex: ["superiorfrontal-post"] }
  };
  E["caudalmiddlefrontal"] = {
    name: "Premotor cortex", aka: "back of the middle frontal gyrus; includes the frontal eye fields", kind: "gyrus", parent: "frontal-lobe", fn: "movement",
    summary: "Chooses and prepares movements in response to what you see and hear.",
    does: [
      "Links sensory cues to actions, such as braking at a red light.",
      "The frontal eye fields here steer voluntary eye movements.",
      "Contains \"mirror\" activity: it responds when you watch someone else act."
    ],
    damage: ["Clumsy, poorly planned movement; eyes drift toward the side of the injury."],
    pieces: { cortex: ["caudalmiddlefrontal"] }
  };
  E["paracentral"] = {
    name: "Paracentral lobule", aka: "leg and foot area", kind: "gyrus", parent: "frontal-lobe", fn: "movement",
    summary: "Where the motor and sensory strips fold over onto the inner surface: the leg, foot and bladder region.",
    does: [
      "Moves and feels the opposite leg and foot.",
      "Helps control the bladder and bowel."
    ],
    damage: ["Leg weakness and loss of bladder control, typical of strokes in the anterior cerebral artery."],
    pieces: { cortex: ["paracentral"] }
  };
  E["rostralmiddlefrontal"] = {
    name: "Dorsolateral prefrontal cortex", aka: "front of the middle frontal gyrus, dlPFC", kind: "gyrus", parent: "frontal-lobe", fn: "executive",
    summary: "The brain's whiteboard: holds information in mind and uses it to plan and reason.",
    does: [
      "Working memory, such as keeping a phone number in mind.",
      "Planning, switching between tasks and solving new problems.",
      "Holds back impulses from deeper emotional regions."
    ],
    damage: [
      "Poor planning, distractibility and trouble switching strategies.",
      "Underactive in depression. It is the usual target of transcranial magnetic stimulation (TMS)."
    ],
    remember: "Works best with a middle amount of dopamine and norepinephrine. That is the logic behind ADHD stimulants.",
    pieces: { cortex: ["rostralmiddlefrontal"] }
  };
  E["superiorfrontal-ant"] = {
    name: "Superior frontal gyrus", aka: "front part; dorsomedial prefrontal cortex", kind: "gyrus", parent: "frontal-lobe", fn: "executive",
    summary: "Upper prefrontal cortex involved in self-awareness, attention and deciding what to do next.",
    does: [
      "Thinking about yourself and about what other people are thinking.",
      "Keeping goals in mind and sustaining attention.",
      "Its inner face belongs to the default mode network."
    ],
    damage: ["Apathy and reduced spontaneous speech or action."],
    pieces: { cortex: ["superiorfrontal-ant"] }
  };
  E["frontalpole"] = {
    name: "Frontal pole", aka: "anterior prefrontal cortex", kind: "gyrus", parent: "frontal-lobe", fn: "executive",
    summary: "The very front tip of the brain, used for juggling goals and thinking about the future.",
    does: [
      "Holding a main goal while working on a sub-goal (\"multitasking\").",
      "Imagining future events and remembering to do things later."
    ],
    remember: "Proportionally much larger in humans than in other primates.",
    pieces: { cortex: ["frontalpole"] }
  };
  E["parsopercularis"] = {
    name: "Inferior frontal gyrus, pars opercularis", aka: "back half of Broca's area on the left", kind: "gyrus", parent: "frontal-lobe", fn: { lh: "language", rh: "executive" },
    summary: "On the left, plans the mouth movements and grammar of speech. On the right, helps stop actions already under way.",
    does: [
      "Left: sequencing speech sounds and building sentences.",
      "Right: response inhibition, the mental brake pedal."
    ],
    damage: ["Left-sided damage contributes to Broca's aphasia."],
    pieces: { cortex: ["parsopercularis"] }
  };
  E["parstriangularis"] = {
    name: "Inferior frontal gyrus, pars triangularis", aka: "front half of Broca's area on the left", kind: "gyrus", parent: "frontal-lobe", fn: { lh: "language", rh: "executive" },
    summary: "On the left, selects words and meanings for speech.",
    does: [
      "Left: retrieving words and handling sentence meaning.",
      "Right: helps interpret tone and context."
    ],
    damage: ["Left-sided damage contributes to Broca's aphasia."],
    pieces: { cortex: ["parstriangularis"] }
  };
  E["parsorbitalis"] = {
    name: "Inferior frontal gyrus, pars orbitalis", kind: "gyrus", parent: "frontal-lobe", fn: "executive",
    summary: "The lowest part of the inferior frontal gyrus, linking language with meaning and emotion.",
    does: [
      "Retrieving the meaning of words.",
      "Weighing social and emotional context when choosing how to respond."
    ],
    pieces: { cortex: ["parsorbitalis"] }
  };
  E["lateralorbitofrontal"] = {
    name: "Orbitofrontal cortex (lateral)", aka: "OFC", kind: "gyrus", parent: "frontal-lobe", fn: "executive",
    summary: "Sits just above the eye sockets and updates what is good or bad for you as situations change.",
    does: [
      "Learns from punishment and changed rules; tells you to stop doing what no longer pays off.",
      "Combines smell and taste into flavour.",
      "Guides socially appropriate behaviour."
    ],
    damage: [
      "Impulsive, socially inappropriate behaviour with intact intelligence, as in Phineas Gage.",
      "Overactive in obsessive-compulsive disorder."
    ],
    pieces: { cortex: ["lateralorbitofrontal"] }
  };
  E["medialorbitofrontal"] = {
    name: "Ventromedial prefrontal cortex", aka: "medial orbitofrontal cortex, vmPFC", kind: "gyrus", parent: "frontal-lobe", fn: "emotion",
    summary: "Puts a value on options and calms the amygdala once a threat has passed.",
    does: [
      "Signals how rewarding a choice is expected to be (\"gut feelings\").",
      "Stores extinction learning: the memory that a feared thing is now safe.",
      "Moral and social decision making."
    ],
    damage: [
      "Poor real-life decisions despite normal IQ (Damasio's somatic marker patients).",
      "Underactive in PTSD, where fear fails to fade."
    ],
    pieces: { cortex: ["medialorbitofrontal"] }
  };

  /* --------------------------------------------------------- parietal gyri */
  E["postcentral"] = {
    name: "Primary somatosensory cortex", aka: "postcentral gyrus, S1", kind: "gyrus", parent: "parietal-lobe", fn: "touch",
    summary: "The strip just behind the central sulcus that receives touch, temperature, pain and body-position signals.",
    does: [
      "Each spot maps a body part on the opposite side: the sensory homunculus.",
      "Sensitive areas (fingertips, lips, tongue) get the most cortex.",
      "The map can reorganise after injury or practice (plasticity)."
    ],
    damage: [
      "Numbness and loss of fine touch on the opposite side.",
      "After amputation, neighbouring areas take over the unused map, which may contribute to phantom limb sensations."
    ],
    remember: "Wilder Penfield mapped it by stimulating the cortex of awake surgery patients.",
    pieces: { cortex: ["postcentral"] }
  };
  E["superiorparietal"] = {
    name: "Superior parietal lobule", kind: "gyrus", parent: "parietal-lobe", fn: "spatial",
    summary: "Combines vision and body sense to guide reaching and movement through space.",
    does: [
      "End of the visual \"where/how\" pathway.",
      "Tracks where your limbs are and directs attention to locations.",
      "Mental rotation of objects."
    ],
    damage: ["Optic ataxia: seeing an object clearly but misreaching for it."],
    pieces: { cortex: ["superiorparietal"] }
  };
  E["inferiorparietal"] = {
    name: "Angular gyrus", aka: "inferior parietal lobule", kind: "gyrus", parent: "parietal-lobe", fn: "spatial",
    summary: "A crossroads where vision, sound and touch meet: important for reading, numbers and meaning.",
    does: [
      "Left: turns written words into sounds and meaning; arithmetic.",
      "Right: spatial attention.",
      "A hub of the default mode network."
    ],
    damage: [
      "Left: difficulty reading, writing and calculating (Gerstmann syndrome).",
      "Right: neglect of the left side of space."
    ],
    pieces: { cortex: ["inferiorparietal"] }
  };
  E["supramarginal"] = {
    name: "Supramarginal gyrus", kind: "gyrus", parent: "parietal-lobe", fn: "spatial",
    summary: "Wraps around the end of the lateral sulcus. Handles the sound structure of words and skilled tool use.",
    does: [
      "Left: holding speech sounds in mind (phonological working memory).",
      "Planning learned gestures such as using scissors.",
      "Right: empathy and telling your own perspective from someone else's."
    ],
    damage: ["Apraxia: being unable to perform learned actions despite normal strength."],
    pieces: { cortex: ["supramarginal"] }
  };
  E["precuneus"] = {
    name: "Precuneus", kind: "gyrus", parent: "parietal-lobe", fn: "spatial",
    say: "pree-KYOO-nee-us",
    summary: "Inner-surface parietal cortex involved in mental imagery, memory of events and the sense of self.",
    does: [
      "Picturing scenes and recalling personal memories.",
      "One of the most active regions when the mind is at rest (default mode network).",
      "Activity drops sharply under anaesthesia and in deep sleep."
    ],
    damage: ["Among the first regions to show reduced metabolism in Alzheimer's disease."],
    pieces: { cortex: ["precuneus"] }
  };

  /* --------------------------------------------------------- temporal gyri */
  E["transversetemporal"] = {
    name: "Primary auditory cortex", aka: "Heschl's gyrus, transverse temporal gyrus, A1", kind: "gyrus", parent: "temporal-lobe", fn: "hearing",
    summary: "The first cortical stop for sound, tucked inside the lateral sulcus.",
    does: [
      "Organised by pitch, like a piano keyboard (tonotopic map).",
      "Each side receives input from both ears, mostly the opposite one."
    ],
    damage: [
      "Damage on one side barely affects hearing; damage on both sides can cause cortical deafness.",
      "Active during the auditory hallucinations of schizophrenia."
    ],
    pieces: { cortex: ["transversetemporal"] }
  };
  E["superiortemporal-ant"] = {
    name: "Superior temporal gyrus", aka: "auditory association cortex", kind: "gyrus", parent: "temporal-lobe", fn: "hearing",
    summary: "Makes sense of sounds: voices, melodies and the sounds of speech.",
    does: [
      "Recognises speech sounds and familiar voices.",
      "Right side follows melody and emotional tone of voice (prosody)."
    ],
    damage: ["Trouble recognising sounds or music despite normal hearing (auditory agnosia, amusia)."],
    pieces: { cortex: ["superiortemporal-ant"] }
  };
  E["superiortemporal-post"] = {
    name: "Superior temporal gyrus, back part", aka: "Wernicke's area on the left", kind: "gyrus", parent: "temporal-lobe", fn: { lh: "language", rh: "hearing" },
    summary: "On the left, this is where heard words are matched to meaning.",
    does: [
      "Left: understanding spoken and written language.",
      "Right: understanding tone of voice and non-speech sounds."
    ],
    damage: ["Left-sided damage causes Wernicke's aphasia."],
    pieces: { cortex: ["superiortemporal-post"] }
  };
  E["bankssts"] = {
    name: "Superior temporal sulcus", aka: "banks of the STS", kind: "gyrus", parent: "temporal-lobe", fn: "recognition",
    summary: "The groove below the superior temporal gyrus. It reads other people's movements and intentions.",
    does: [
      "Detects biological motion: gaze direction, lip movement, gestures.",
      "Combines what you hear with what you see (as in lip reading).",
      "Part of the \"social brain\"; studied in autism research."
    ],
    pieces: { cortex: ["bankssts"] }
  };
  E["middletemporal"] = {
    name: "Middle temporal gyrus", kind: "gyrus", parent: "temporal-lobe", fn: "recognition",
    summary: "Stores word meanings and general knowledge about the world (semantic memory).",
    does: [
      "Connecting words to concepts.",
      "Its back end (area MT/V5) detects visual motion."
    ],
    damage: [
      "Semantic dementia: losing the meaning of words and objects.",
      "Damage to MT can cause motion blindness (seeing the world in freeze-frames)."
    ],
    pieces: { cortex: ["middletemporal"] }
  };
  E["inferiortemporal"] = {
    name: "Inferior temporal gyrus", kind: "gyrus", parent: "temporal-lobe", fn: "recognition",
    summary: "The end of the visual \"what\" pathway: identifies objects by their shape.",
    does: [
      "Recognising complex objects regardless of size or viewing angle.",
      "Linking what you see to its name and meaning."
    ],
    damage: ["Visual agnosia: seeing an object clearly but not knowing what it is."],
    pieces: { cortex: ["inferiortemporal"] }
  };
  E["fusiform"] = {
    name: "Fusiform gyrus", aka: "includes the fusiform face area (FFA)", kind: "gyrus", parent: "temporal-lobe", fn: "recognition",
    say: "FYOO-zih-form",
    summary: "On the underside of the temporal lobe. Specialised for faces and, on the left, written words.",
    does: [
      "The fusiform face area (stronger on the right) responds to faces.",
      "The visual word form area (left) recognises printed words.",
      "Also responds to objects of expertise, such as birds for bird-watchers."
    ],
    damage: ["Prosopagnosia (face blindness): unable to recognise familiar faces, sometimes even your own."],
    pieces: { cortex: ["fusiform"] }
  };
  E["parahippocampal"] = {
    name: "Parahippocampal gyrus", kind: "gyrus", parent: "temporal-lobe", fn: "emotion",
    summary: "Cortex surrounding the hippocampus that processes scenes and places and feeds them into memory.",
    does: [
      "The parahippocampal place area responds to landscapes, rooms and buildings.",
      "Supplies context (\"where was I?\") to memories."
    ],
    damage: ["Getting lost in familiar places; poor memory for scenes."],
    pieces: { cortex: ["parahippocampal"] }
  };
  E["entorhinal"] = {
    name: "Entorhinal cortex", kind: "gyrus", parent: "temporal-lobe", fn: "emotion",
    say: "en-toe-RYE-nul",
    summary: "The main gateway between the cortex and the hippocampus.",
    does: [
      "Funnels information from all over the cortex into the hippocampus, and back out.",
      "Contains grid cells, which form an internal GPS (2014 Nobel Prize)."
    ],
    damage: ["One of the first areas damaged in Alzheimer's disease, which is why getting lost and forgetting recent events are early signs."],
    pieces: { cortex: ["entorhinal"] }
  };
  E["temporalpole"] = {
    name: "Temporal pole", kind: "gyrus", parent: "temporal-lobe", fn: "emotion",
    summary: "The front tip of the temporal lobe, tying together knowledge about people and emotional meaning.",
    does: [
      "Linking faces to names and personal facts.",
      "Social and emotional understanding of stories and situations."
    ],
    damage: ["Affected early in frontotemporal dementia, with loss of empathy and word meaning."],
    pieces: { cortex: ["temporalpole"] }
  };

  /* -------------------------------------------------------- occipital gyri */
  E["pericalcarine"] = {
    name: "Primary visual cortex", aka: "V1, striate cortex, pericalcarine cortex", kind: "gyrus", parent: "occipital-lobe", fn: "vision",
    summary: "The first cortical stop for vision, lining the calcarine sulcus on the inner surface.",
    does: [
      "Holds a point-by-point map of the opposite half of the visual field (retinotopic map).",
      "Central vision takes up a hugely enlarged share of the map.",
      "Hubel and Wiesel found cells here that respond to edges at particular angles (feature detectors)."
    ],
    damage: [
      "A blind patch in the matching part of the visual field.",
      "Blindsight: reacting to objects without consciously seeing them."
    ],
    pieces: { cortex: ["pericalcarine"] }
  };
  E["cuneus"] = {
    name: "Cuneus", kind: "gyrus", parent: "occipital-lobe", fn: "vision",
    say: "KYOO-nee-us",
    summary: "Wedge of visual cortex above the calcarine sulcus. It handles the lower half of the visual field.",
    does: ["Early visual processing (V2, V3) for the lower visual field.", "Feeds the \"where\" pathway to the parietal lobe."],
    pieces: { cortex: ["cuneus"] }
  };
  E["lingual"] = {
    name: "Lingual gyrus", kind: "gyrus", parent: "occipital-lobe", fn: "vision",
    summary: "Visual cortex below the calcarine sulcus. It handles the upper visual field and colour.",
    does: ["Early visual processing for the upper visual field.", "Colour perception (area V4 lies nearby) and recognising letters."],
    damage: ["Cerebral achromatopsia: seeing the world in shades of gray."],
    pieces: { cortex: ["lingual"] }
  };
  E["lateraloccipital"] = {
    name: "Lateral occipital cortex", kind: "gyrus", parent: "occipital-lobe", fn: "vision",
    summary: "The outer surface of the occipital lobe, where edges are assembled into shapes and objects.",
    does: ["Shape and object perception.", "Sends results forward along the \"what\" and \"where\" pathways."],
    damage: ["Visual form agnosia: unable to recognise shapes while still able to reach for them accurately (patient D.F.)."],
    pieces: { cortex: ["lateraloccipital"] }
  };

  /* -------------------------------------------------------- cingulate gyri */
  E["rostralanteriorcingulate"] = {
    name: "Anterior cingulate cortex, front part", aka: "rostral ACC; emotional division", kind: "gyrus", parent: "limbic-lobe", fn: "emotion",
    summary: "Regulates emotional responses and works with the prefrontal cortex to quiet the amygdala.",
    does: ["Emotion regulation and mood.", "Registers social pain, such as rejection."],
    damage: ["The nearby subgenual region is overactive in depression and has been targeted with deep brain stimulation."],
    pieces: { cortex: ["rostralanteriorcingulate"] }
  };
  E["caudalanteriorcingulate"] = {
    name: "Anterior cingulate cortex, back part", aka: "dorsal ACC; cognitive division", kind: "gyrus", parent: "limbic-lobe", fn: "emotion",
    summary: "The brain's conflict and error alarm: \"something is wrong, pay attention.\"",
    does: [
      "Detects errors and competing responses (active in the Stroop task).",
      "Signals the unpleasantness of physical pain.",
      "Core of the salience network."
    ],
    damage: ["Overactive error signals are seen in OCD; surgical cingulotomy has been used for severe cases."],
    pieces: { cortex: ["caudalanteriorcingulate"] }
  };
  E["posteriorcingulate"] = {
    name: "Posterior cingulate cortex", aka: "PCC", kind: "gyrus", parent: "limbic-lobe", fn: "emotion",
    summary: "A highly connected hub that is most active when your mind turns inward.",
    does: [
      "Central hub of the default mode network: daydreaming, recalling your past, imagining your future.",
      "Quietens when you focus on an outside task."
    ],
    damage: ["Reduced activity early in Alzheimer's disease. Psychedelics and meditation both alter its activity."],
    pieces: { cortex: ["posteriorcingulate"] }
  };
  E["isthmuscingulate"] = {
    name: "Isthmus of the cingulate", aka: "retrosplenial region", kind: "gyrus", parent: "limbic-lobe", fn: "emotion",
    summary: "The narrow bridge linking the cingulate cortex to the memory regions of the temporal lobe.",
    does: ["Navigation and remembering routes.", "Connects the hippocampus with the default mode network."],
    damage: ["Trouble finding your way using landmarks."],
    pieces: { cortex: ["isthmuscingulate"] }
  };

  /* ------------------------------------------------------ named areas */
  E["prefrontal-cortex"] = {
    name: "Prefrontal cortex", aka: "PFC", kind: "area", parent: "frontal-lobe", color: "#4C86D9",
    summary: "The front part of the frontal lobe, in front of the motor areas. The seat of executive function.",
    does: [
      "Working memory, planning, reasoning and weighing consequences.",
      "Inhibits impulses and regulates emotion by controlling deeper structures such as the amygdala.",
      "Develops slowly: myelination and pruning continue into the mid-20s, which helps explain adolescent risk-taking."
    ],
    damage: [
      "Changes in personality, judgment and social behaviour.",
      "Differences in prefrontal function are found in ADHD, schizophrenia, depression and addiction."
    ],
    remember: "Chronic stress and sleep loss both weaken prefrontal control, letting the amygdala run the show.",
    pieces: { cortex: ["rostralmiddlefrontal", "superiorfrontal-ant", "frontalpole", "parsorbitalis", "parstriangularis", "lateralorbitofrontal", "medialorbitofrontal"] }
  };
  E["brocas-area"] = {
    name: "Broca's area", aka: "left inferior frontal gyrus", kind: "area", parent: "frontal-lobe", color: "#7BC950",
    say: "BROH-kuz",
    summary: "The speech production centre in the left frontal lobe.",
    does: [
      "Plans the sequence of movements needed to speak.",
      "Handles grammar, in both speaking and understanding complex sentences.",
      "Active during sign language too, so it is about language, not just the mouth."
    ],
    damage: [
      "Broca's (non-fluent) aphasia: slow, halting, telegraphic speech (\"Walk... dog\") with fairly good understanding. The person knows what they want to say and is frustrated.",
      "Named after Paul Broca, whose 1861 patient could say only \"tan\"."
    ],
    remember: "Broca = broken speech. Production is in the front.",
    pieces: { cortex: ["parsopercularis", "parstriangularis"], hemi: "lh" }
  };
  E["wernickes-area"] = {
    name: "Wernicke's area", aka: "left posterior superior temporal gyrus", kind: "area", parent: "temporal-lobe", color: "#7BC950",
    say: "VER-nih-kuz",
    summary: "The language comprehension centre in the left temporal lobe.",
    does: [
      "Attaches meaning to the words you hear and read.",
      "Selects the right words when you speak.",
      "Connected to Broca's area by a fibre bundle called the arcuate fasciculus."
    ],
    damage: [
      "Wernicke's (fluent) aphasia: speech flows easily but is a \"word salad\" of wrong and made-up words, and understanding is poor. The person is often unaware of the problem."
    ],
    remember: "Wernicke = \"What?\" Understanding is in the back.",
    pieces: { cortex: ["superiortemporal-post"], hemi: "lh" }
  };

  /* ------------------------------------------------------------- sulci */
  E["longitudinal-fissure"] = {
    name: "Longitudinal fissure", aka: "interhemispheric fissure", kind: "sulcus", parent: "cerebrum", color: "#FFFFFF",
    summary: "The deep groove running front to back that separates the left and right hemispheres.",
    does: ["At its floor lies the corpus callosum, which bridges the two hemispheres.", "A sheet of the brain's protective covering (the falx cerebri) sits inside it."],
    pieces: { line: "longitudinal-fissure" }
  };
  E["central-sulcus"] = {
    name: "Central sulcus", aka: "fissure of Rolando", kind: "sulcus", parent: "cerebrum", color: "#FFFFFF",
    summary: "The groove running down the side of each hemisphere that separates the frontal lobe from the parietal lobe.",
    does: ["In front of it: primary motor cortex. Behind it: primary somatosensory cortex.", "The single most useful landmark for finding your way around the cortex."],
    remember: "Motor in front, sensory behind.",
    pieces: { line: "central-sulcus" }
  };
  E["lateral-sulcus"] = {
    name: "Lateral sulcus", aka: "Sylvian fissure", kind: "sulcus", parent: "cerebrum", color: "#FFFFFF",
    summary: "The deep groove that separates the temporal lobe below from the frontal and parietal lobes above.",
    does: ["The insula and primary auditory cortex are hidden inside it.", "The language areas cluster around it on the left side."],
    pieces: { line: "lateral-sulcus" }
  };
  E["parieto-occipital-sulcus"] = {
    name: "Parieto-occipital sulcus", kind: "sulcus", parent: "cerebrum", color: "#FFFFFF",
    summary: "The groove on the inner surface that separates the parietal lobe from the occipital lobe.",
    does: ["Clear on the inner (medial) surface; on the outer surface the border between these lobes is not marked by any groove."],
    pieces: { line: "parieto-occipital-sulcus" }
  };
  E["calcarine-sulcus"] = {
    name: "Calcarine sulcus", kind: "sulcus", parent: "cerebrum", color: "#FFFFFF",
    say: "KAL-kuh-rine",
    summary: "The groove on the inner surface of the occipital lobe whose banks hold the primary visual cortex.",
    does: ["The upper bank sees the lower visual field; the lower bank sees the upper visual field."],
    pieces: { line: "calcarine-sulcus" }
  };
  E["cingulate-sulcus"] = {
    name: "Cingulate sulcus", kind: "sulcus", parent: "cerebrum", color: "#FFFFFF",
    summary: "The groove on the inner surface that separates the cingulate cortex from the frontal lobe above it.",
    does: ["Marks the upper edge of the limbic lobe."],
    pieces: { line: "cingulate-sulcus" }
  };

  /* --------------------------------------------------- connecting fibres */
  E["corpus-callosum"] = {
    name: "Corpus callosum", kind: "deep", parent: "cerebrum", color: "#EFE8D8", depth: "medial",
    say: "KOR-pus kuh-LOH-sum",
    summary: "A thick band of about 200 million axons joining the left and right hemispheres.",
    does: [
      "Lets the two hemispheres share information within milliseconds.",
      "The largest white matter structure in the brain."
    ],
    damage: [
      "Cutting it (a callosotomy, done for severe epilepsy) creates a \"split brain\": an object shown only to the right hemisphere can be picked out by the left hand but cannot be named.",
      "Some people are born without one and adapt surprisingly well."
    ],
    remember: "\"Tough body\" in Latin. It is the bridge between hemispheres. Open the Midline cut view to see its arch.",
    pieces: { deep: ["corpus-callosum"] }
  };

  /* ------------------------------------------------------- diencephalon */
  E["thalamus"] = {
    name: "Thalamus", kind: "deep", parent: "diencephalon", color: "#E0707A", depth: "medial",
    say: "THAL-uh-mus",
    summary: "Two egg-shaped relay stations at the centre of the brain. Almost all sensory information stops here on the way to the cortex.",
    does: [
      "Relays sight, sound, touch and taste to the matching cortical area. Smell is the one sense that bypasses it.",
      "Filters what reaches awareness, acting as a gate for attention.",
      "Works with the brainstem to regulate sleep, wakefulness and consciousness."
    ],
    damage: [
      "Sensory loss or severe pain on the opposite side of the body.",
      "Damage to both sides can cause coma.",
      "A target for anaesthetics, which interrupt its conversation with the cortex."
    ],
    remember: "The brain's switchboard, or Grand Central Station.",
    pieces: { deep: ["thalamus"] }
  };
  E["lateral-geniculate"] = {
    name: "Lateral geniculate nucleus", aka: "LGN, part of the thalamus", kind: "deep", parent: "thalamus", color: "#F0A9A0", depth: "deep",
    say: "jeh-NIK-yoo-lit",
    summary: "The thalamus's relay for vision.",
    does: ["Receives signals from the retina through the optic tract and passes them to the primary visual cortex.", "Keeps information from the two eyes in separate layers."],
    remember: "L for Light.",
    pieces: { deep: ["lateral-geniculate"] }
  };
  E["medial-geniculate"] = {
    name: "Medial geniculate nucleus", aka: "MGN, part of the thalamus", kind: "deep", parent: "thalamus", color: "#E8C58A", depth: "deep",
    summary: "The thalamus's relay for hearing.",
    does: ["Receives sound signals from the inferior colliculus and passes them to the primary auditory cortex.", "Also sends a fast, rough copy straight to the amygdala (the \"low road\" for fear)."],
    remember: "M for Music.",
    pieces: { deep: ["medial-geniculate"] }
  };
  E["hypothalamus"] = {
    name: "Hypothalamus", kind: "deep", parent: "diencephalon", color: "#F2994A", depth: "medial",
    say: "hy-po-THAL-uh-mus",
    summary: "A structure the size of an almond, just below the thalamus, that keeps the body in balance and commands the hormone system.",
    does: [
      "Homeostasis: body temperature, hunger, thirst, and the sleep-wake cycle (its suprachiasmatic nucleus is the body clock).",
      "Controls the pituitary gland, linking the nervous system to the endocrine system.",
      "Starts the stress response (the HPA axis) and drives the autonomic \"fight or flight\" system.",
      "Makes oxytocin and vasopressin; involved in sexual behaviour and bonding."
    ],
    damage: [
      "Lateral hypothalamus damage: an animal stops eating. Ventromedial damage: it overeats to obesity.",
      "Loss of its orexin neurons causes narcolepsy."
    ],
    remember: "The four Fs: fighting, fleeing, feeding and mating.",
    pieces: { deep: ["hypothalamus"] }
  };
  E["mammillary-bodies"] = {
    name: "Mammillary bodies", kind: "deep", parent: "hypothalamus", color: "#F6C177", depth: "surface",
    say: "MAM-ih-lair-ee",
    summary: "Two small round bumps at the back of the hypothalamus, a relay in the memory circuit.",
    does: ["Receive memory signals from the hippocampus through the fornix and pass them on to the thalamus."],
    damage: ["Damaged by thiamine (vitamin B1) deficiency in long-term heavy alcohol use, causing Korsakoff syndrome: severe memory loss filled in with confabulation."],
    pieces: { deep: ["mammillary-bodies"] }
  };
  E["pituitary"] = {
    name: "Pituitary gland", kind: "deep", parent: "diencephalon", color: "#F2C94C", depth: "surface",
    say: "pih-TOO-ih-tair-ee",
    summary: "The pea-sized \"master gland\" hanging from the hypothalamus, releasing hormones that control the other glands.",
    does: [
      "Front lobe releases ACTH (stress), growth hormone, prolactin, thyroid-stimulating hormone and the sex-hormone signals LH and FSH.",
      "Back lobe releases oxytocin and vasopressin made in the hypothalamus.",
      "Takes its orders from the hypothalamus, so the hypothalamus is the real master."
    ],
    damage: [
      "Tumours can cause too much or too little of a hormone, and may press on the optic chiasm just above, causing tunnel vision."
    ],
    remember: "Drawn here as a simplified shape; it actually sits in a bony pocket of the skull below the brain.",
    pieces: { deep: ["pituitary"] }
  };
  E["pineal"] = {
    name: "Pineal gland", kind: "deep", parent: "diencephalon", color: "#B7D968", depth: "medial",
    say: "PIN-ee-ul",
    summary: "A tiny gland near the centre of the brain that releases melatonin in darkness.",
    does: [
      "Melatonin tells the body it is night and helps set the sleep-wake rhythm.",
      "Driven by the body clock in the hypothalamus, which is reset by light from the eyes."
    ],
    damage: ["Evening screen light delays melatonin release and can push sleep later."],
    remember: "Descartes thought it was the seat of the soul because it is one of the few unpaired structures. Drawn here as a simplified shape.",
    pieces: { deep: ["pineal"] }
  };

  /* ------------------------------------------------- limbic structures */
  E["hippocampus"] = {
    name: "Hippocampus", kind: "deep", parent: "limbic-structures", color: "#4FC3BC", depth: "deep",
    say: "hip-oh-KAM-pus",
    summary: "A curved structure inside each temporal lobe that turns experiences into lasting memories.",
    does: [
      "Forms new explicit (declarative) memories of facts and events, then gradually hands them to the cortex for long-term storage (consolidation).",
      "Builds mental maps for navigation: its \"place cells\" fire at specific locations.",
      "Helps switch off the stress response when cortisol is high.",
      "One of the few places where new neurons are born in adult mammals."
    ],
    damage: [
      "Patient H.M. had both removed in 1953 and could no longer form new long-term memories (anterograde amnesia), although old memories and skill learning remained.",
      "Among the first regions to shrink in Alzheimer's disease.",
      "Long-term high cortisol, as in chronic stress and depression, is linked to smaller hippocampal volume."
    ],
    remember: "Named for the seahorse (hippokampos). If you saw a hippo on campus, you would remember it.",
    pieces: { deep: ["hippocampus"] }
  };
  E["amygdala"] = {
    name: "Amygdala", kind: "deep", parent: "limbic-structures", color: "#EE5FA7", depth: "deep",
    say: "uh-MIG-duh-luh",
    summary: "An almond-shaped cluster at the front of each hippocampus that detects threat and tags experiences with emotion.",
    does: [
      "Learns what to fear (fear conditioning) and triggers the fight-or-flight response through the hypothalamus and brainstem.",
      "Strengthens memories of emotional events, which is why you remember them vividly.",
      "Reads emotion in faces, especially fear.",
      "Also responds to reward and anything important, not only danger."
    ],
    damage: [
      "Patient S.M., with both amygdalae destroyed, feels almost no fear and cannot recognise fear in faces.",
      "Kluver-Bucy syndrome in monkeys: tameness and loss of fear.",
      "Overactive in PTSD, phobias and anxiety disorders."
    ],
    remember: "Amygdala = almond. Think \"alarm-ygdala\".",
    pieces: { deep: ["amygdala"] }
  };
  E["fornix"] = {
    name: "Fornix", kind: "deep", parent: "limbic-structures", color: "#F3E6A0", depth: "medial",
    summary: "An arch of white matter carrying signals from the hippocampus to the mammillary bodies and other targets.",
    does: ["The main output cable of the hippocampus.", "A link in the memory circuit (the Papez circuit)."],
    damage: ["Damage causes memory loss similar to hippocampal damage."],
    remember: "Fornix means \"arch\".",
    pieces: { deep: ["fornix"] }
  };
  E["olfactory-bulb"] = {
    name: "Olfactory bulb and tract", kind: "deep", parent: "limbic-structures", color: "#C3E08A", depth: "surface",
    summary: "The brain's smell receivers, lying on the underside of the frontal lobes just above the nose.",
    does: [
      "Receives signals directly from smell receptors in the nose.",
      "Sends them straight to the amygdala and to memory areas without passing through the thalamus, which is why smells trigger such vivid emotional memories."
    ],
    damage: [
      "Loss of smell (anosmia) after head injury or COVID-19. It is also an early sign of Parkinson's and Alzheimer's disease."
    ],
    remember: "Drawn here as a simplified shape. Look at the brain from below to see them.",
    pieces: { deep: ["olfactory-bulb"] }
  };
  E["basal-forebrain"] = {
    name: "Basal forebrain", aka: "nucleus basalis of Meynert", kind: "deep", parent: "limbic-structures", color: "#8FD6E8", depth: "deep",
    summary: "A small group of nuclei at the base of the front of the brain: the cortex's main supply of acetylcholine.",
    does: [
      "Sends acetylcholine across the whole cortex and to the hippocampus.",
      "Supports attention, learning and memory.",
      "Helps keep the cortex awake and drives REM sleep."
    ],
    damage: ["These neurons die early in Alzheimer's disease, the reason cholinesterase inhibitors are prescribed."],
    pieces: { deep: ["basal-forebrain"] }
  };

  /* ------------------------------------------------------ basal ganglia */
  E["basal-ganglia"] = {
    name: "Basal ganglia", kind: "group", parent: "deep-structures", color: "#7A9BEA",
    say: "BAY-zul GANG-glee-uh",
    summary: "A set of connected nuclei deep in each hemisphere that select which actions to start and which to hold back.",
    does: [
      "Start wanted movements and suppress unwanted ones.",
      "Store habits and skills (procedural memory), such as riding a bike.",
      "Process reward and motivation.",
      "Depend on dopamine from the substantia nigra to work smoothly."
    ],
    damage: [
      "Parkinson's disease: too little dopamine, so movements are slow and hard to start, with tremor at rest.",
      "Huntington's disease: loss of striatal neurons, causing uncontrollable jerky movements.",
      "Also involved in Tourette syndrome, OCD and addiction."
    ],
    remember: "Caudate + putamen = striatum. Striatum + globus pallidus + helpers = basal ganglia.",
    pieces: { deep: ["caudate", "putamen", "globus-pallidus", "nucleus-accumbens", "subthalamic-nucleus", "substantia-nigra"] }
  };
  E["caudate"] = {
    name: "Caudate nucleus", kind: "deep", parent: "basal-ganglia", color: "#7AA2F7", depth: "deep",
    say: "KAW-date",
    summary: "A C-shaped nucleus that curves along the lateral ventricle. Part of the striatum.",
    does: [
      "Goal-directed action and learning from feedback.",
      "Works closely with the prefrontal cortex on planning and switching strategies."
    ],
    damage: [
      "Shrinks dramatically in Huntington's disease.",
      "Overactive loops through the caudate are linked to OCD."
    ],
    remember: "Caudate means \"having a tail\".",
    pieces: { deep: ["caudate"] }
  };
  E["putamen"] = {
    name: "Putamen", kind: "deep", parent: "basal-ganglia", color: "#4D7FE0", depth: "deep",
    say: "pyoo-TAY-men",
    summary: "The outer, rounded part of the striatum, most closely tied to movement.",
    does: [
      "Receives input from motor and sensory cortex.",
      "Controls well-practised, automatic movements and habits."
    ],
    damage: ["Loses the most dopamine in Parkinson's disease."],
    pieces: { deep: ["putamen"] }
  };
  E["globus-pallidus"] = {
    name: "Globus pallidus", kind: "deep", parent: "basal-ganglia", color: "#9B7FDB", depth: "deep",
    say: "GLOH-bus PAL-ih-dus",
    summary: "The main output station of the basal ganglia, tucked inside the putamen.",
    does: [
      "Holds the thalamus under constant inhibition, like a brake.",
      "Releasing the brake lets a chosen movement go ahead."
    ],
    damage: ["A target for deep brain stimulation in Parkinson's disease and dystonia."],
    remember: "\"Pale globe\" in Latin.",
    pieces: { deep: ["globus-pallidus"] }
  };
  E["nucleus-accumbens"] = {
    name: "Nucleus accumbens", aka: "ventral striatum", kind: "deep", parent: "basal-ganglia", color: "#FF9E57", depth: "deep",
    say: "uh-KUM-benz",
    summary: "The brain's reward hub, where the caudate and putamen meet at the base of the striatum.",
    does: [
      "Receives dopamine from the ventral tegmental area when something is better than expected.",
      "Drives \"wanting\": motivation to pursue food, sex, social contact and money.",
      "Turns motivation into action."
    ],
    damage: [
      "Hijacked by addictive drugs, which all raise dopamine here.",
      "Blunted in depression, contributing to anhedonia (loss of pleasure and drive)."
    ],
    remember: "Olds and Milner (1954) found rats would press a lever thousands of times to stimulate this pathway.",
    pieces: { deep: ["nucleus-accumbens"] }
  };
  E["subthalamic-nucleus"] = {
    name: "Subthalamic nucleus", aka: "STN", kind: "deep", parent: "basal-ganglia", color: "#63D2B8", depth: "deep",
    summary: "A small lens-shaped nucleus under the thalamus that acts as the basal ganglia's emergency brake.",
    does: ["Stops or pauses actions quickly.", "Excites the globus pallidus to strengthen its braking."],
    damage: [
      "The most common target for deep brain stimulation in Parkinson's disease.",
      "A stroke here causes hemiballismus: wild flinging movements of the opposite arm and leg."
    ],
    pieces: { deep: ["subthalamic-nucleus"] }
  };
  E["substantia-nigra"] = {
    name: "Substantia nigra", kind: "deep", parent: "midbrain", color: "#7D6FA8", depth: "deep", inside: ["midbrain"],
    say: "sub-STAN-shee-uh NY-gruh",
    summary: "A dark band in the midbrain whose neurons supply dopamine to the striatum for smooth movement.",
    does: [
      "Source of the nigrostriatal dopamine pathway to the caudate and putamen.",
      "Dopamine here lets the basal ganglia start movements."
    ],
    damage: [
      "Parkinson's disease: these neurons die. Symptoms (resting tremor, stiffness, slowness) appear after about half or more are lost.",
      "Antipsychotic drugs that block dopamine in this pathway can cause Parkinson-like side effects."
    ],
    remember: "\"Black substance\": the cells contain the dark pigment neuromelanin.",
    pieces: { deep: ["substantia-nigra"] }
  };

  /* ------------------------------------------------------------ ventricles */
  E["ventricles"] = {
    name: "Ventricles", kind: "deep", parent: "deep-structures", color: "#6EC1E4", depth: "deep",
    summary: "Four connected chambers filled with cerebrospinal fluid (CSF).",
    does: [
      "CSF cushions the brain, so it effectively floats inside the skull.",
      "Delivers nutrients and clears waste, especially during sleep.",
      "Two lateral ventricles (one per hemisphere), a third between the thalami and a fourth behind the pons."
    ],
    damage: [
      "Blocked drainage causes hydrocephalus (\"water on the brain\").",
      "Enlarged ventricles, meaning less surrounding tissue, are seen in schizophrenia and Alzheimer's disease."
    ],
    pieces: { deep: ["ventricles"] }
  };
  E["optic-chiasm"] = {
    name: "Optic chiasm", kind: "deep", parent: "deep-structures", color: "#E6D36A", depth: "surface",
    say: "KY-az-um",
    summary: "The X-shaped crossing of the two optic nerves, just in front of the pituitary stalk.",
    does: [
      "Fibres from the inner (nasal) half of each retina cross here; fibres from the outer half stay on the same side.",
      "As a result each hemisphere sees the opposite half of the visual world, from both eyes."
    ],
    damage: ["A pituitary tumour pressing on it causes loss of side vision in both eyes (tunnel vision)."],
    remember: "Chiasm comes from the Greek letter chi, X.",
    pieces: { deep: ["optic-chiasm"] }
  };

  /* -------------------------------------------------------------- brainstem */
  E["brainstem"] = {
    name: "Brainstem", kind: "group", parent: "brain", color: "#8FA3C7",
    summary: "The stalk connecting the brain to the spinal cord. It runs the functions that keep you alive.",
    does: [
      "Controls breathing, heart rate, blood pressure, swallowing and sleep.",
      "Carries every signal travelling between the brain and the body.",
      "Home to most of the cranial nerves and to the cell bodies that make serotonin, norepinephrine and dopamine.",
      "Three parts from top to bottom: midbrain, pons, medulla."
    ],
    damage: ["Even small injuries can be fatal. Brain death is defined by the loss of brainstem function."],
    remember: "The oldest part of the brain, sometimes called the \"reptilian brain\".",
    pieces: { deep: ["midbrain", "pons", "medulla"] }
  };
  E["midbrain"] = {
    name: "Midbrain", aka: "mesencephalon", kind: "deep", parent: "brainstem", color: "#9DB2D9", depth: "medial",
    summary: "The top of the brainstem: reflexes to sights and sounds, and the source of the brain's dopamine.",
    does: [
      "Orienting reflexes: turning toward a flash or a bang (superior and inferior colliculi).",
      "Contains the substantia nigra and ventral tegmental area, the dopamine sources.",
      "Its periaqueductal gray controls pain."
    ],
    damage: ["Problems with eye movements; damage to its dopamine cells causes Parkinson's disease."],
    pieces: { deep: ["midbrain"] }
  };
  E["pons"] = {
    name: "Pons", kind: "deep", parent: "brainstem", color: "#7F97C4", depth: "surface",
    say: "PONZ",
    summary: "The bulging middle section of the brainstem, a bridge between the cerebrum and the cerebellum.",
    does: [
      "Relays signals from the cortex to the cerebellum.",
      "Helps regulate sleep and generates REM (dreaming) sleep, including the paralysis that stops you acting out dreams.",
      "Contains the locus coeruleus and part of the reticular formation.",
      "Controls facial movement and sensation."
    ],
    damage: ["A large stroke here can cause locked-in syndrome: fully conscious but able to move only the eyes."],
    remember: "Pons means \"bridge\".",
    pieces: { deep: ["pons"] }
  };
  E["medulla"] = {
    name: "Medulla", aka: "medulla oblongata", kind: "deep", parent: "brainstem", color: "#657FAE", depth: "surface",
    say: "meh-DULL-uh",
    summary: "The lowest part of the brainstem, merging into the spinal cord. It controls heartbeat and breathing.",
    does: [
      "Automatic control of breathing, heart rate and blood pressure.",
      "Reflexes: swallowing, coughing, sneezing, vomiting.",
      "Where most motor fibres cross to the other side, which is why each hemisphere controls the opposite side of the body."
    ],
    damage: [
      "Damage is usually fatal.",
      "Opioid and alcohol overdoses kill by shutting down its breathing centres."
    ],
    remember: "Medulla keeps you alive: heart and lungs.",
    pieces: { deep: ["medulla"] }
  };
  E["reticular-formation"] = {
    name: "Reticular formation", aka: "reticular activating system (RAS)", kind: "deep", parent: "brainstem", color: "#C9D96A", depth: "deep", inside: ["midbrain", "pons", "medulla"],
    summary: "A net of neurons running up the core of the brainstem that controls arousal and alertness.",
    does: [
      "Wakes the cortex through the thalamus: the \"on switch\" for consciousness.",
      "Filters incoming sensations so only important ones reach attention, like hearing your name in a noisy room.",
      "Helps control muscle tone, posture and pain signals."
    ],
    damage: [
      "Damage causes coma.",
      "Moruzzi and Magoun (1949) showed that stimulating it wakes a sleeping cat."
    ],
    remember: "Reticular means \"net-like\". Drawn here as a simplified column; the real thing is a diffuse network.",
    pieces: { deep: ["reticular-formation"] }
  };
  E["ventral-tegmental-area"] = {
    name: "Ventral tegmental area", aka: "VTA", kind: "deep", parent: "midbrain", color: "#E6B35C", depth: "deep", inside: ["midbrain"],
    say: "teg-MEN-tul",
    summary: "A cluster of dopamine neurons in the midbrain: the starting point of the reward pathway.",
    does: [
      "Sends dopamine to the nucleus accumbens (mesolimbic pathway) and prefrontal cortex (mesocortical pathway).",
      "Fires when a reward is better than expected, a teaching signal called reward prediction error."
    ],
    damage: [
      "All addictive drugs increase dopamine release from these neurons.",
      "Overactivity of the mesolimbic pathway is linked to the hallucinations and delusions of schizophrenia."
    ],
    pieces: { deep: ["ventral-tegmental-area"] }
  };
  E["red-nucleus"] = {
    name: "Red nucleus", kind: "deep", parent: "midbrain", color: "#D9564F", depth: "deep", inside: ["midbrain"],
    summary: "A round, iron-rich nucleus in the midbrain that helps coordinate limb movement.",
    does: ["Relays between the cerebellum and the motor system.", "More important for crawling in infants and for movement in four-legged animals than in adult humans."],
    remember: "Pinkish in fresh tissue because of its iron content.",
    pieces: { deep: ["red-nucleus"] }
  };
  E["superior-colliculus"] = {
    name: "Superior colliculus", kind: "deep", parent: "midbrain", color: "#A9C46A", depth: "medial",
    say: "kuh-LIK-yoo-lus",
    summary: "The upper pair of bumps on the back of the midbrain: a visual reflex centre.",
    does: ["Snaps the eyes and head toward something that suddenly appears or moves.", "Supports blindsight when the visual cortex is damaged."],
    remember: "Superior = sight; inferior = sound. Both are \"where is it?\" reflex centres.",
    pieces: { deep: ["superior-colliculus"] }
  };
  E["inferior-colliculus"] = {
    name: "Inferior colliculus", kind: "deep", parent: "midbrain", color: "#7FBF9A", depth: "medial",
    summary: "The lower pair of bumps on the back of the midbrain: a hearing relay and reflex centre.",
    does: ["Every sound signal passes through here on the way to the thalamus.", "Works out where a sound is coming from and triggers the startle response."],
    pieces: { deep: ["inferior-colliculus"] }
  };
  E["periaqueductal-gray"] = {
    name: "Periaqueductal gray", aka: "PAG", kind: "deep", parent: "midbrain", color: "#D987A6", depth: "deep", inside: ["midbrain"],
    summary: "Gray matter surrounding the fluid channel in the midbrain. It is the brain's built-in pain control centre.",
    does: [
      "Sends signals down to the spinal cord that block incoming pain messages.",
      "Rich in opioid receptors and endorphins.",
      "Organises defensive behaviour: freezing, fleeing or fighting."
    ],
    damage: ["Stimulating it electrically produces strong pain relief. Opioid drugs work partly by activating it."],
    pieces: { deep: ["periaqueductal-gray"] }
  };
  E["raphe-nuclei"] = {
    name: "Raphe nuclei", kind: "deep", parent: "pons", color: "#B58FE0", depth: "deep", inside: ["midbrain", "pons"],
    say: "ruh-FAY",
    summary: "A thin column of cells along the midline of the brainstem: the source of nearly all the brain's serotonin.",
    does: [
      "Sends serotonin to almost every part of the brain and spinal cord.",
      "Influences mood, sleep, appetite, pain and impulse control.",
      "Quiet during REM sleep."
    ],
    damage: ["The serotonin system is the target of SSRIs, the most prescribed antidepressants, and of psychedelic drugs."],
    remember: "Raphe means \"seam\": it runs along the brainstem's midline seam. Shown slightly enlarged so it can be seen.",
    pieces: { deep: ["raphe-nuclei"] }
  };
  E["locus-coeruleus"] = {
    name: "Locus coeruleus", aka: "LC", kind: "deep", parent: "pons", color: "#4FA3FF", depth: "deep", inside: ["pons"],
    say: "LOH-kus suh-ROO-lee-us",
    summary: "A tiny nucleus in the pons that supplies nearly all the brain's norepinephrine.",
    does: [
      "Sounds the alert: raises vigilance, attention and arousal across the whole brain.",
      "Fires strongly during stress and novelty, and falls silent in REM sleep.",
      "Strengthens memories of emotional events."
    ],
    damage: [
      "Overactive in panic, PTSD and opioid withdrawal.",
      "One of the first places to show damage in Alzheimer's and Parkinson's disease."
    ],
    remember: "\"Blue spot\" in Latin. A few tens of thousands of neurons, yet they reach the entire brain. Drawn here as a simplified shape.",
    pieces: { deep: ["locus-coeruleus"] }
  };

  /* ------------------------------------------------------------ cerebellum */
  E["cerebellum"] = {
    name: "Cerebellum", kind: "division", parent: "brain", color: "#C98B6B", depth: "surface",
    say: "sair-uh-BELL-um",
    summary: "The \"little brain\" at the back, under the occipital lobes. It makes movement smooth, accurate and well timed.",
    does: [
      "Coordinates balance, posture and the timing of movements.",
      "Compares the movement you intended with what actually happened and corrects errors.",
      "Stores motor skills and conditioned reflexes (implicit memory).",
      "Holds more than half of all the brain's neurons, and also contributes to attention, language and emotion."
    ],
    damage: [
      "Ataxia: clumsy, staggering movement, slurred speech and tremor when reaching.",
      "Alcohol affects it early, which is why sobriety tests check balance and finger-to-nose accuracy."
    ],
    remember: "Cere-BELL-um keeps you BALanced.",
    pieces: { deep: ["cerebellum"] }
  };

  /* ---------------------------------------------------- list-only groups */
  E["deep-structures"] = {
    name: "Deep structures", kind: "group", parent: "brain", color: "#B9A7D6",
    summary: "The structures hidden beneath the cortex. Choose the Glass brain or Midline cut view to see them.",
    does: ["Relay sensation, regulate hormones and body state, form memories, generate emotion and control movement."],
    pieces: { deep: ["thalamus", "hypothalamus", "pituitary", "pineal", "hippocampus", "amygdala", "fornix", "mammillary-bodies", "caudate", "putamen", "globus-pallidus", "nucleus-accumbens", "subthalamic-nucleus", "basal-forebrain", "ventricles", "optic-chiasm", "olfactory-bulb", "lateral-geniculate", "medial-geniculate", "corpus-callosum"] }
  };
  E["diencephalon"] = {
    name: "Thalamus and hypothalamus", aka: "diencephalon", kind: "group", parent: "deep-structures", color: "#E9897A",
    summary: "The \"between-brain\" at the top of the brainstem: the thalamus, the hypothalamus and the glands attached to them.",
    does: ["Thalamus: relays sensation. Hypothalamus: keeps the body in balance and controls hormones through the pituitary."],
    pieces: { deep: ["thalamus", "hypothalamus", "pituitary", "pineal", "mammillary-bodies", "lateral-geniculate", "medial-geniculate"] }
  };
  E["limbic-structures"] = {
    name: "Limbic structures", kind: "group", parent: "deep-structures", color: "#E07AB0",
    summary: "Structures on the inner border of the hemispheres that handle emotion, motivation and memory.",
    does: ["Hippocampus: new memories. Amygdala: fear and emotional significance.", "See \"Limbic system\" under Systems for how they connect."],
    pieces: { deep: ["hippocampus", "amygdala", "fornix", "olfactory-bulb", "basal-forebrain", "mammillary-bodies"] }
  };

  /* The order and nesting of the "Parts" list. */
  var TREE = [
    { id: "brain", open: true, children: [
      { id: "cerebrum", open: true, children: [
        { id: "left-hemisphere" }, { id: "right-hemisphere" },
        { id: "frontal-lobe", children: [
          { id: "prefrontal-cortex" }, { id: "brocas-area" }, { id: "precentral" }, { id: "superiorfrontal-post" },
          { id: "caudalmiddlefrontal" }, { id: "rostralmiddlefrontal" }, { id: "superiorfrontal-ant" },
          { id: "frontalpole" }, { id: "parsopercularis" }, { id: "parstriangularis" }, { id: "parsorbitalis" },
          { id: "lateralorbitofrontal" }, { id: "medialorbitofrontal" }, { id: "paracentral" } ] },
        { id: "parietal-lobe", children: [
          { id: "postcentral" }, { id: "superiorparietal" }, { id: "inferiorparietal" }, { id: "supramarginal" }, { id: "precuneus" } ] },
        { id: "temporal-lobe", children: [
          { id: "wernickes-area" }, { id: "transversetemporal" }, { id: "superiortemporal-ant" }, { id: "superiortemporal-post" },
          { id: "bankssts" }, { id: "middletemporal" }, { id: "inferiortemporal" }, { id: "fusiform" },
          { id: "parahippocampal" }, { id: "entorhinal" }, { id: "temporalpole" } ] },
        { id: "occipital-lobe", children: [
          { id: "pericalcarine" }, { id: "cuneus" }, { id: "lingual" }, { id: "lateraloccipital" } ] },
        { id: "insula" },
        { id: "limbic-lobe", children: [
          { id: "rostralanteriorcingulate" }, { id: "caudalanteriorcingulate" }, { id: "posteriorcingulate" }, { id: "isthmuscingulate" } ] },
        { id: "corpus-callosum" },
        { label: "Sulci and fissures", children: [
          { id: "longitudinal-fissure" }, { id: "central-sulcus" }, { id: "lateral-sulcus" },
          { id: "parieto-occipital-sulcus" }, { id: "calcarine-sulcus" }, { id: "cingulate-sulcus" } ] }
      ] },
      { id: "deep-structures", open: true, children: [
        { id: "diencephalon", children: [
          { id: "thalamus" }, { id: "lateral-geniculate" }, { id: "medial-geniculate" },
          { id: "hypothalamus" }, { id: "mammillary-bodies" }, { id: "pituitary" }, { id: "pineal" } ] },
        { id: "limbic-structures", children: [
          { id: "hippocampus" }, { id: "amygdala" }, { id: "fornix" }, { id: "basal-forebrain" }, { id: "olfactory-bulb" } ] },
        { id: "basal-ganglia", children: [
          { id: "caudate" }, { id: "putamen" }, { id: "globus-pallidus" }, { id: "nucleus-accumbens" },
          { id: "subthalamic-nucleus" }, { id: "substantia-nigra" } ] },
        { id: "ventricles" }, { id: "optic-chiasm" }
      ] },
      { id: "brainstem", open: true, children: [
        { id: "midbrain", children: [
          { id: "substantia-nigra" }, { id: "ventral-tegmental-area" }, { id: "red-nucleus" },
          { id: "superior-colliculus" }, { id: "inferior-colliculus" }, { id: "periaqueductal-gray" } ] },
        { id: "pons", children: [ { id: "locus-coeruleus" }, { id: "raphe-nuclei" } ] },
        { id: "medulla" },
        { id: "reticular-formation" }
      ] },
      { id: "cerebellum" }
    ] }
  ];

  window.BRAIN_CONTENT = { functions: FUNCTIONS, entities: E, tree: TREE, systems: {}, drugs: {} };
})();
