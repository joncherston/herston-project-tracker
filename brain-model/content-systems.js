/* ============================================================================
   BRAIN MODEL - TEACHING CONTENT, PART 2: SYSTEMS, NETWORKS AND MEDICATIONS
   ----------------------------------------------------------------------------
   SYSTEMS  circuits and pathways made of several structures.
     members  the structures that light up, each with its role in this system
     steps    numbered walk-through shown in the panel
     paths    arrows drawn on the model
                from / to / via : a structure id, "ctx:<gyrus>" for a point on
                the cortex, "ext:<marker>" for something outside the brain, or
                [x, y, z] in MNI millimetres (x for the RIGHT side; the left is
                mirrored automatically). Add ":opp" to cross the midline.
                side : "L", "R", "M" (midline, drawn once) or both (default).
                dashed : true for hormones and feedback signals.
     view     : which "Show" setting displays this system best ("cut" = midline cut,
                "solid" = see-through surface). The page switches to it while the
                system is selected and switches back afterwards.
     markers  things outside the brain (eye, ear, adrenal glands)

   DRUGS    medication and drug classes.
     sites    where it acts, with a one-line note shown on that structure's page.
              This list is the single source for every "Medications" section.

   The medication notes are simplified for an introductory psychology course.
   Drugs act on receptors spread across the brain and body, not on one spot.
   ========================================================================== */
(function () {
  "use strict";
  var C = window.BRAIN_CONTENT;
  var S = C.systems, D = C.drugs;

  /* ============================================================ systems */

  S["hpa-axis"] = {
    view: "cut", name: "Stress response (HPA axis)", aka: "hypothalamic-pituitary-adrenal axis", kind: "axis", color: "#F2994A",
    summary: "The body's hormonal stress system: a chain of signals from the hypothalamus to the pituitary to the adrenal glands that ends in the release of cortisol.",
    steps: [
      "The amygdala detects a threat and alerts the hypothalamus.",
      "The hypothalamus releases CRH (corticotropin-releasing hormone) onto the pituitary gland just below it.",
      "The pituitary releases ACTH into the bloodstream.",
      "ACTH reaches the adrenal glands on top of the kidneys, which release cortisol.",
      "Cortisol raises blood sugar and redirects energy away from digestion, growth and immune activity.",
      "Negative feedback: cortisol is sensed by the hippocampus, hypothalamus and pituitary, which shut the axis down."
    ],
    notes: [
      "A second, faster stress system works alongside it: the sympathetic nervous system releases adrenaline within seconds. The HPA axis takes minutes and lasts longer.",
      "Chronic stress keeps cortisol high. That is linked to memory problems, a smaller hippocampus, a weaker immune response and a higher risk of depression.",
      "Hans Selye described the long-term pattern as the general adaptation syndrome: alarm, resistance, exhaustion."
    ],
    members: [
      { id: "amygdala", role: "Detects the threat and sounds the alarm" },
      { id: "hypothalamus", role: "H: releases CRH" },
      { id: "pituitary", role: "P: releases ACTH into the blood" },
      { id: "hippocampus", role: "Senses cortisol and applies the brake" },
      { id: "prefrontal-cortex", role: "Judges whether the threat is real; helps calm the response" }
    ],
    markers: [{ id: "adrenal", name: "Adrenal glands", note: "A: on top of the kidneys, release cortisol (not to scale)", pos: [0, -34, -116], shape: "adrenal" }],
    paths: [
      { from: "amygdala", to: "hypothalamus", color: "#EE5FA7", label: "alarm" },
      { from: "hypothalamus", to: "pituitary", side: "M", color: "#F2994A", label: "CRH" },
      { from: "pituitary", to: "ext:adrenal", side: "M", color: "#F2C94C", label: "ACTH in the blood", dashed: true, via: [[0, -6, -70]] },
      { from: "ext:adrenal", to: "hippocampus", color: "#6EC1E4", label: "cortisol feedback", dashed: true, via: [[30, -40, -80], [34, -34, -40]] },
      { from: "hippocampus", to: "hypothalamus", color: "#4FC3BC", label: "brake", dashed: true }
    ]
  };

  S["limbic-system"] = {
    view: "cut", name: "Limbic system", kind: "circuit", color: "#E07AB0",
    summary: "A ring of structures on the inner border of the hemispheres that work together on emotion, motivation and memory.",
    steps: [
      "Amygdala: tags experiences as threatening or rewarding.",
      "Hippocampus: records what happened, where and when.",
      "Hypothalamus: turns emotion into body responses such as a racing heart and stress hormones.",
      "Cingulate cortex and ventromedial prefrontal cortex: regulate these reactions and bring them into awareness.",
      "Nucleus accumbens: adds motivation and reward."
    ],
    notes: [
      "\"Limbic\" comes from the Latin for border. The term is a useful teaching shorthand, but modern neuroscience sees emotion as involving much more of the brain than this one system.",
      "Smell feeds directly into it, which is why odours can bring back emotional memories so strongly."
    ],
    members: [
      { id: "amygdala", role: "Fear and emotional significance" },
      { id: "hippocampus", role: "Forming new memories" },
      { id: "hypothalamus", role: "Body and hormone responses" },
      { id: "limbic-lobe", role: "Emotion regulation, links to the cortex" },
      { id: "fornix", role: "Connects hippocampus to hypothalamus" },
      { id: "mammillary-bodies", role: "Memory relay" },
      { id: "thalamus", role: "Relay to the cingulate cortex" },
      { id: "nucleus-accumbens", role: "Reward and motivation" },
      { id: "medialorbitofrontal", role: "Values and calming the amygdala" },
      { id: "olfactory-bulb", role: "Smell input" }
    ],
    paths: [
      { from: "amygdala", to: "hypothalamus", color: "#EE5FA7" },
      { from: "amygdala", to: "hippocampus", color: "#EE5FA7" },
      { from: "hippocampus", to: "mammillary-bodies", color: "#F3E6A0", via: [[24, -34, 8], [6, -18, 18], [3, -2, 4]], label: "fornix" },
      { from: "mammillary-bodies", to: "thalamus", color: "#F6C177" },
      { from: "thalamus", to: "ctx:posteriorcingulate", color: "#DE86B4", via: [[7, -14, 30]] },
      { from: "ctx:medialorbitofrontal", to: "amygdala", color: "#4C86D9", dashed: true, label: "regulation" }
    ]
  };

  S["memory-circuit"] = {
    view: "cut", name: "Memory circuit", aka: "Papez circuit and the brain's memory systems", kind: "circuit", color: "#4FC3BC",
    summary: "The loop that turns experience into lasting explicit memory, plus the other structures that store different kinds of memory.",
    steps: [
      "Sensory information from across the cortex funnels through the entorhinal cortex into the hippocampus.",
      "The hippocampus binds the pieces of an event together.",
      "Its output travels through the fornix to the mammillary bodies.",
      "From there to the front of the thalamus, then to the cingulate cortex, and back to the hippocampus.",
      "Replaying this loop, especially during sleep, gradually stores the memory in the cortex (consolidation)."
    ],
    notes: [
      "Different memory, different structure. Explicit facts and events: hippocampus. Skills and habits: basal ganglia and cerebellum. Emotional memories: amygdala. Holding things in mind right now: prefrontal cortex.",
      "That is why H.M. could learn mirror-drawing without remembering he had ever practised it.",
      "Korsakoff syndrome damages the mammillary bodies and thalamus; Alzheimer's disease begins in the entorhinal cortex and hippocampus."
    ],
    members: [
      { id: "hippocampus", role: "Forms new explicit memories" },
      { id: "entorhinal", role: "Gateway in and out of the hippocampus" },
      { id: "parahippocampal", role: "Scenes and context" },
      { id: "fornix", role: "Output cable of the hippocampus" },
      { id: "mammillary-bodies", role: "Relay" },
      { id: "thalamus", role: "Relay (anterior nucleus)" },
      { id: "limbic-lobe", role: "Completes the loop" },
      { id: "amygdala", role: "Strengthens emotional memories" },
      { id: "prefrontal-cortex", role: "Working memory and retrieval strategies" },
      { id: "basal-ganglia", role: "Habits and skills" },
      { id: "cerebellum", role: "Motor skills, conditioned reflexes" }
    ],
    paths: [
      { from: "ctx:entorhinal", to: "hippocampus", color: "#5FB58A", label: "in" },
      { from: "hippocampus", to: "mammillary-bodies", color: "#F3E6A0", via: [[24, -34, 8], [6, -18, 18], [3, -2, 4]], label: "fornix" },
      { from: "mammillary-bodies", to: "thalamus", color: "#F6C177", via: [[4, -8, 2]] },
      { from: "thalamus", to: "ctx:posteriorcingulate", color: "#E0707A", via: [[7, -14, 30]] },
      { from: "ctx:posteriorcingulate", to: "ctx:parahippocampal", color: "#DE86B4", via: [[10, -48, 8]] },
      { from: "amygdala", to: "hippocampus", color: "#EE5FA7", dashed: true, label: "emotion boost" }
    ]
  };

  S["fear-circuit"] = {
    view: "cut", name: "Fear and anxiety circuit", kind: "circuit", color: "#EE5FA7",
    summary: "How the brain detects danger, reacts in a fraction of a second, and then decides whether the reaction was justified.",
    steps: [
      "Low road (fast, rough): the thalamus sends a crude signal straight to the amygdala. You jump before you know why.",
      "High road (slower, accurate): the thalamus also sends the signal to the sensory cortex, which works out what it really is and informs the amygdala.",
      "The amygdala triggers the hypothalamus (racing heart, stress hormones), the periaqueductal gray (freezing) and the locus coeruleus (alertness).",
      "The hippocampus supplies context: a snake in a zoo is not a snake on the trail.",
      "The ventromedial prefrontal cortex calms the amygdala when the threat is over. This is the basis of extinction and of exposure therapy."
    ],
    notes: [
      "Joseph LeDoux described the two roads. He stresses that this circuit produces defensive reactions; the conscious feeling of fear involves the cortex as well.",
      "In PTSD and anxiety disorders the amygdala is over-reactive and prefrontal control is weaker."
    ],
    members: [
      { id: "amygdala", role: "Detects threat, launches the response" },
      { id: "thalamus", role: "Relays the sensory signal along both roads" },
      { id: "hippocampus", role: "Context: where and when is this dangerous?" },
      { id: "medialorbitofrontal", role: "The brake: extinction and safety learning" },
      { id: "hypothalamus", role: "Fight-or-flight body response and HPA axis" },
      { id: "periaqueductal-gray", role: "Freezing and defensive behaviour" },
      { id: "locus-coeruleus", role: "Norepinephrine surge: vigilance" },
      { id: "insula", role: "Feeling the body's alarm" }
    ],
    paths: [
      { from: "thalamus", to: "amygdala", color: "#E0707A", label: "low road" },
      { from: "thalamus", to: "ctx:superiortemporal-ant", color: "#3FA7A0", label: "high road" },
      { from: "ctx:superiortemporal-ant", to: "amygdala", color: "#3FA7A0" },
      { from: "amygdala", to: "hypothalamus", color: "#EE5FA7" },
      { from: "amygdala", to: "periaqueductal-gray", color: "#EE5FA7" },
      { from: "amygdala", to: "locus-coeruleus", color: "#EE5FA7" },
      { from: "hippocampus", to: "amygdala", color: "#4FC3BC", label: "context" },
      { from: "ctx:medialorbitofrontal", to: "amygdala", color: "#4C86D9", dashed: true, label: "brake" }
    ]
  };

  S["dopamine-pathways"] = {
    view: "cut", name: "Reward circuit and dopamine pathways", kind: "transmitter", color: "#FF9E57",
    summary: "Dopamine neurons in the midbrain project along four main routes. Knowing them explains reward and addiction, Parkinson's disease, and both the benefits and the side effects of antipsychotic drugs.",
    steps: [
      "Mesolimbic pathway (the reward circuit): ventral tegmental area to nucleus accumbens. Drives wanting and motivation. Hijacked by addictive drugs; overactivity is linked to hallucinations and delusions.",
      "Mesocortical pathway: ventral tegmental area to prefrontal cortex. Supports attention, working memory and planning. Underactivity is linked to the negative and cognitive symptoms of schizophrenia.",
      "Nigrostriatal pathway: substantia nigra to caudate and putamen. Enables smooth movement. Degenerates in Parkinson's disease.",
      "Tuberoinfundibular pathway: hypothalamus to pituitary. Dopamine here holds back the hormone prolactin."
    ],
    notes: [
      "Dopamine is less a \"pleasure chemical\" than a learning and motivation signal: it spikes when things turn out better than predicted.",
      "Antipsychotics block D2 receptors in all four pathways. Blocking the mesolimbic pathway helps; blocking the other three causes the main side effects."
    ],
    members: [
      { id: "ventral-tegmental-area", role: "Source of reward dopamine" },
      { id: "nucleus-accumbens", role: "Reward hub: wanting and motivation" },
      { id: "prefrontal-cortex", role: "Focus, planning, weighing rewards" },
      { id: "substantia-nigra", role: "Source of movement dopamine" },
      { id: "caudate", role: "Striatum: action selection" },
      { id: "putamen", role: "Striatum: movement and habits" },
      { id: "hypothalamus", role: "Source of the prolactin-control pathway" },
      { id: "pituitary", role: "Prolactin release held in check" }
    ],
    paths: [
      { from: "ventral-tegmental-area", to: "nucleus-accumbens", color: "#FF9E57", label: "mesolimbic", via: [[7, -4, -10]] },
      { from: "ventral-tegmental-area", to: "ctx:rostralmiddlefrontal", color: "#5B9BEF", label: "mesocortical", via: [[7, 2, -11], [14, 40, -4]] },
      { from: "ventral-tegmental-area", to: "ctx:medialorbitofrontal", color: "#5B9BEF", via: [[7, 2, -11]] },
      { from: "substantia-nigra", to: "putamen", color: "#B58FE0", label: "nigrostriatal", via: [[18, -10, -8]] },
      { from: "substantia-nigra", to: "caudate", color: "#B58FE0", via: [[14, -6, -4]] },
      { from: "hypothalamus", to: "pituitary", side: "M", color: "#F2C94C", label: "tuberoinfundibular" }
    ]
  };

  S["serotonin-system"] = {
    view: "cut", name: "Serotonin system", aka: "5-HT", kind: "transmitter", color: "#B58FE0",
    summary: "A few hundred thousand neurons in the raphe nuclei send serotonin to almost the entire brain, adjusting mood, sleep, appetite and impulse control.",
    steps: [
      "Cell bodies sit in the raphe nuclei along the midline of the brainstem.",
      "Upward projections reach the cortex, hippocampus, amygdala, hypothalamus, thalamus and basal ganglia.",
      "Downward projections reach the cerebellum and spinal cord, where they dampen pain.",
      "After release, serotonin is pumped back into the neuron by the serotonin transporter. SSRIs block that pump."
    ],
    notes: [
      "Most of the body's serotonin is actually in the gut, which is why SSRIs often cause nausea at first.",
      "The idea that depression is simply \"low serotonin\" is an oversimplification. SSRIs raise serotonin within hours, yet mood improves over weeks, which points to slower changes in brain circuits."
    ],
    members: [
      { id: "raphe-nuclei", role: "Source: nearly all serotonin neurons" },
      { id: "prefrontal-cortex", role: "Mood and impulse control" },
      { id: "amygdala", role: "Anxiety and threat sensitivity" },
      { id: "hippocampus", role: "Memory; stress resilience" },
      { id: "hypothalamus", role: "Appetite, sleep, sexual function" },
      { id: "basal-ganglia", role: "Repetitive behaviour (relevant to OCD)" },
      { id: "thalamus", role: "Sensory gating" },
      { id: "cerebellum", role: "Receives serotonin input" }
    ],
    paths: [
      { from: "raphe-nuclei", to: "ctx:rostralmiddlefrontal", color: "#B58FE0", via: [[5, -6, -9], [12, 36, 0]] },
      { from: "raphe-nuclei", to: "ctx:superiorparietal", color: "#B58FE0", via: [[5, -6, -9], [8, 30, 10], [8, 4, 36], [10, -44, 38]] },
      { from: "raphe-nuclei", to: "ctx:pericalcarine", color: "#B58FE0", via: [[5, -6, -9], [8, 30, 10], [8, 4, 36], [9, -50, 30]] },
      { from: "raphe-nuclei", to: "amygdala", color: "#B58FE0", via: [[8, -10, -12]] },
      { from: "raphe-nuclei", to: "hippocampus", color: "#B58FE0", via: [[14, -22, -10]] },
      { from: "raphe-nuclei", to: "hypothalamus", side: "M", color: "#B58FE0" },
      { from: "raphe-nuclei", to: "caudate", color: "#B58FE0", via: [[7, -6, -6]] },
      { from: "raphe-nuclei", to: "thalamus", color: "#B58FE0" },
      { from: "raphe-nuclei", to: "cerebellum", color: "#B58FE0" },
      { from: "raphe-nuclei", to: [2, -44, -74], color: "#B58FE0", via: [[1, -38, -50]], label: "to spinal cord" }
    ]
  };

  S["norepinephrine-system"] = {
    view: "cut", name: "Norepinephrine system", aka: "noradrenaline", kind: "transmitter", color: "#4FA3FF",
    summary: "The locus coeruleus, a tiny nucleus in the pons, broadcasts norepinephrine across the brain to raise alertness and sharpen attention.",
    steps: [
      "Cell bodies sit in the locus coeruleus (\"blue spot\") at the back of the pons.",
      "Their axons branch enormously, reaching the whole cortex, thalamus, hippocampus, amygdala, cerebellum and spinal cord.",
      "Something new, important or threatening triggers a burst of firing: you become alert and focused.",
      "The same chemical is released in the body by the sympathetic nervous system during fight or flight."
    ],
    notes: [
      "Performance follows an inverted U: too little norepinephrine and you are drowsy, too much and you are frazzled (the Yerkes-Dodson law in chemical form).",
      "It strengthens emotional memories, one reason traumatic events are remembered so vividly."
    ],
    members: [
      { id: "locus-coeruleus", role: "Source: nearly all norepinephrine neurons" },
      { id: "prefrontal-cortex", role: "Attention and working memory" },
      { id: "amygdala", role: "Emotional arousal and memory" },
      { id: "hippocampus", role: "Memory strengthening" },
      { id: "thalamus", role: "Wakefulness" },
      { id: "hypothalamus", role: "Stress response" },
      { id: "cerebellum", role: "Receives norepinephrine input" }
    ],
    paths: [
      { from: "locus-coeruleus", to: "ctx:rostralmiddlefrontal", color: "#4FA3FF", via: [[6, -24, -12], [6, -4, -8], [12, 36, 2]] },
      { from: "locus-coeruleus", to: "ctx:superiorparietal", color: "#4FA3FF", via: [[6, -24, -12], [6, -4, -8], [8, 30, 12], [8, 4, 37], [10, -44, 40]] },
      { from: "locus-coeruleus", to: "ctx:lateraloccipital", color: "#4FA3FF", via: [[6, -24, -12], [6, -4, -8], [8, 30, 12], [8, 4, 37], [12, -60, 34]] },
      { from: "locus-coeruleus", to: "amygdala", color: "#4FA3FF", via: [[8, -22, -14]] },
      { from: "locus-coeruleus", to: "hippocampus", color: "#4FA3FF", via: [[12, -28, -12]] },
      { from: "locus-coeruleus", to: "thalamus", color: "#4FA3FF" },
      { from: "locus-coeruleus", to: "hypothalamus", color: "#4FA3FF", via: [[5, -20, -12]] },
      { from: "locus-coeruleus", to: "cerebellum", color: "#4FA3FF" },
      { from: "locus-coeruleus", to: [3, -44, -74], color: "#4FA3FF", via: [[4, -40, -50]], label: "to spinal cord" }
    ]
  };

  S["acetylcholine-system"] = {
    view: "cut", name: "Acetylcholine system", aka: "ACh", kind: "transmitter", color: "#8FD6E8",
    summary: "Acetylcholine from the basal forebrain keeps the cortex attentive and helps the hippocampus lay down memories.",
    steps: [
      "The basal forebrain (nucleus basalis) supplies acetylcholine to the whole cortex and the hippocampus.",
      "Acetylcholine sharpens attention and marks information as worth learning.",
      "A second group of acetylcholine neurons in the brainstem activates the thalamus and helps generate REM sleep.",
      "In the body, acetylcholine is the chemical that makes muscles contract."
    ],
    notes: [
      "These neurons are among the first to die in Alzheimer's disease.",
      "Drugs that block acetylcholine (some older antihistamines, bladder and motion-sickness medicines) can cause confusion and memory lapses, especially in older adults."
    ],
    members: [
      { id: "basal-forebrain", role: "Source for the cortex and hippocampus" },
      { id: "hippocampus", role: "Memory formation" },
      { id: "prefrontal-cortex", role: "Attention" },
      { id: "amygdala", role: "Emotional learning" },
      { id: "reticular-formation", role: "Brainstem source: arousal and REM sleep" },
      { id: "thalamus", role: "Activated from the brainstem" }
    ],
    paths: [
      { from: "basal-forebrain", to: "ctx:rostralmiddlefrontal", color: "#8FD6E8", via: [[14, 34, 0]] },
      { from: "basal-forebrain", to: "ctx:superiorparietal", color: "#8FD6E8", via: [[9, 28, 12], [8, 4, 37], [10, -44, 40]] },
      { from: "basal-forebrain", to: "ctx:middletemporal", color: "#8FD6E8", via: [[30, -4, -14]] },
      { from: "basal-forebrain", to: "ctx:lateraloccipital", color: "#8FD6E8", via: [[9, 28, 12], [8, 4, 37], [12, -60, 34]] },
      { from: "basal-forebrain", to: "hippocampus", color: "#8FD6E8", via: [[16, -10, -14]] },
      { from: "basal-forebrain", to: "amygdala", color: "#8FD6E8" },
      { from: "reticular-formation", to: "thalamus", color: "#C9D96A" }
    ]
  };

  S["movement-system"] = {
    view: "solid", name: "Movement system", aka: "motor cortex, basal ganglia and cerebellum", kind: "pathway", color: "#E4572E",
    summary: "A voluntary movement is planned in the frontal lobe, approved by the basal ganglia, fine-tuned by the cerebellum and sent down the spinal cord by the primary motor cortex.",
    steps: [
      "The prefrontal cortex decides on a goal; the supplementary and premotor areas plan the sequence.",
      "Basal ganglia loop: the plan passes through the striatum and globus pallidus, which release the brake on the thalamus for the chosen action. Dopamine from the substantia nigra keeps the loop running smoothly.",
      "Cerebellar loop: a copy of the command goes through the pons to the cerebellum, which corrects timing and accuracy.",
      "The primary motor cortex sends the command down the corticospinal tract.",
      "Most fibres cross to the opposite side in the medulla, so the left hemisphere moves the right side of the body."
    ],
    notes: [
      "Parkinson's disease (loss of dopamine): movements are slow and hard to start. Huntington's disease (loss of striatal neurons): unwanted movements break through.",
      "Cerebellar damage does not paralyse; it makes movement clumsy and badly timed."
    ],
    members: [
      { id: "precentral", role: "Primary motor cortex: sends the command" },
      { id: "superiorfrontal-post", role: "Supplementary motor area: plans sequences" },
      { id: "caudalmiddlefrontal", role: "Premotor cortex: prepares movements" },
      { id: "putamen", role: "Striatum: input to the basal ganglia" },
      { id: "globus-pallidus", role: "The brake on the thalamus" },
      { id: "subthalamic-nucleus", role: "Emergency stop" },
      { id: "substantia-nigra", role: "Dopamine supply" },
      { id: "thalamus", role: "Relays back to the motor cortex" },
      { id: "cerebellum", role: "Coordination, timing, error correction" },
      { id: "pons", role: "Bridge to the cerebellum" },
      { id: "medulla", role: "Where the motor pathway crosses" }
    ],
    paths: [
      { from: "ctx:superiorfrontal-post", to: "ctx:precentral", color: "#F2A541", label: "plan" },
      { from: "ctx:precentral", to: [-3, -43, -74], color: "#E4572E", label: "corticospinal tract", via: [[24, -16, 12], [13, -18, -13], [6, -24, -34], [4, -34, -58]] },
      { from: "ctx:precentral", to: "putamen", color: "#4D7FE0", label: "basal ganglia loop" },
      { from: "putamen", to: "globus-pallidus", color: "#4D7FE0" },
      { from: "globus-pallidus", to: "thalamus", color: "#9B7FDB" },
      { from: "thalamus", to: "ctx:superiorfrontal-post", color: "#E0707A", via: [[16, -14, 40]] },
      { from: "substantia-nigra", to: "putamen", color: "#B58FE0", dashed: true, label: "dopamine", via: [[18, -10, -8]] },
      { from: "ctx:precentral", to: "cerebellum:opp", color: "#C98B6B", label: "cerebellar loop", via: [[22, -18, 10], [10, -22, -30], [-6, -30, -34]] },
      { from: "cerebellum", to: "thalamus:opp", color: "#C98B6B", via: [[6, -46, -28], [-4, -30, -12]] }
    ]
  };

  S["language-network"] = {
    view: "solid", name: "Language network", kind: "pathway", color: "#7BC950", side: "L",
    summary: "In most people, language runs through a circuit around the lateral sulcus of the left hemisphere: Wernicke's area for understanding, Broca's area for speaking, and the fibre bundle that joins them.",
    steps: [
      "Hearing a word: the primary auditory cortex passes the sound to Wernicke's area, where it is matched to meaning.",
      "Reading a word: the visual cortex sends it to the angular gyrus, which converts the written form for Wernicke's area.",
      "To reply, the message travels forward along the arcuate fasciculus to Broca's area.",
      "Broca's area plans the grammar and the sequence of speech sounds.",
      "The mouth and face region of the motor cortex moves the lips, tongue and larynx."
    ],
    notes: [
      "Broca's aphasia: halting, effortful speech, good understanding. Wernicke's aphasia: fluent nonsense, poor understanding. Conduction aphasia (damaged arcuate fasciculus): unable to repeat what was just heard.",
      "This Wernicke-Geschwind model is a classic simplification. Modern imaging shows language using wider networks in both hemispheres."
    ],
    members: [
      { id: "wernickes-area", role: "Understanding words" },
      { id: "brocas-area", role: "Producing speech and grammar" },
      { id: "transversetemporal", role: "Primary auditory cortex: hears the sounds" },
      { id: "inferiorparietal", role: "Angular gyrus: reading" },
      { id: "supramarginal", role: "Sound structure of words" },
      { id: "precentral", role: "Motor cortex: moves the mouth" },
      { id: "pericalcarine", role: "Visual cortex: sees written words" }
    ],
    paths: [
      { from: "ctx:transversetemporal", to: "ctx:superiortemporal-post", color: "#3FA7A0", label: "hearing" },
      { from: "ctx:pericalcarine", to: "ctx:inferiorparietal", color: "#C6465E", label: "reading", via: [[30, -84, 14]] },
      { from: "ctx:inferiorparietal", to: "ctx:superiortemporal-post", color: "#D9C046" },
      { from: "ctx:superiortemporal-post", to: "ctx:parsopercularis", color: "#7BC950", label: "arcuate fasciculus", via: [[46, -46, 26], [44, -14, 32]] },
      { from: "ctx:parsopercularis", to: [58, -4, 26], color: "#E4572E", label: "to the mouth area" }
    ]
  };

  S["visual-pathway"] = {
    view: "solid", name: "Visual pathway", kind: "pathway", color: "#C6465E",
    summary: "From the eye to the back of the brain, then forward again along two streams: one for what you are looking at, one for where it is.",
    steps: [
      "Light is converted to nerve signals in the retina and leaves the eye through the optic nerve.",
      "At the optic chiasm, fibres from the inner half of each retina cross. Each hemisphere now receives the opposite half of the visual world.",
      "The lateral geniculate nucleus of the thalamus relays the signal.",
      "The primary visual cortex (V1) in the occipital lobe detects edges, orientation and contrast.",
      "Ventral \"what\" stream: down into the temporal lobe to recognise objects and faces.",
      "Dorsal \"where/how\" stream: up into the parietal lobe to locate things and guide movement."
    ],
    notes: [
      "A side branch goes to the superior colliculus for fast orienting reflexes. It is thought to underlie blindsight.",
      "Damage to the \"what\" stream causes agnosia (seeing without recognising). Damage to the \"where\" stream causes misreaching and neglect."
    ],
    members: [
      { id: "optic-chiasm", role: "Partial crossing of the optic nerves" },
      { id: "lateral-geniculate", role: "Thalamic relay for vision" },
      { id: "pericalcarine", role: "Primary visual cortex (V1)" },
      { id: "occipital-lobe", role: "Further visual processing" },
      { id: "inferiortemporal", role: "\"What\" stream: objects" },
      { id: "fusiform", role: "\"What\" stream: faces and words" },
      { id: "superiorparietal", role: "\"Where/how\" stream" },
      { id: "superior-colliculus", role: "Reflex orienting" }
    ],
    markers: [{ id: "eye", name: "Eye", note: "Retina: light becomes nerve signals", pos: [32, 56, -36], shape: "eye", paired: true }],
    paths: [
      { from: "ext:eye", to: [2, 2, -17], color: "#E6D36A", label: "optic nerve", via: [[20, 30, -28]] },
      { from: [2, 2, -17], to: "lateral-geniculate", color: "#E6D36A", label: "optic tract", via: [[12, -8, -14]] },
      { from: [2, 2, -17], to: "lateral-geniculate:opp", color: "#E6D36A", via: [[-12, -8, -14]] },
      { from: "lateral-geniculate", to: "ctx:pericalcarine", color: "#C6465E", label: "optic radiation", via: [[34, -44, 2], [24, -76, 4]] },
      { from: "ctx:pericalcarine", to: "ctx:inferiortemporal", color: "#5FB58A", label: "what", via: [[34, -74, -10]] },
      { from: "ctx:pericalcarine", to: "ctx:superiorparietal", color: "#D9C046", label: "where", via: [[22, -82, 30]] },
      { from: "lateral-geniculate", to: "superior-colliculus", color: "#A9C46A", dashed: true }
    ]
  };

  S["auditory-pathway"] = {
    view: "solid", name: "Auditory pathway", kind: "pathway", color: "#3FA7A0",
    summary: "From the inner ear through the brainstem and thalamus to the temporal lobe.",
    steps: [
      "Hair cells in the cochlea turn sound vibrations into nerve signals.",
      "The auditory nerve enters the brainstem where the pons meets the medulla.",
      "Most fibres cross to the opposite side; some stay. Each hemisphere therefore hears both ears.",
      "The inferior colliculus in the midbrain compares the two ears to locate the sound.",
      "The medial geniculate nucleus of the thalamus relays the signal.",
      "The primary auditory cortex analyses pitch and loudness; surrounding cortex recognises speech and music."
    ],
    notes: [
      "Because both ears reach both hemispheres, a stroke on one side rarely causes deafness.",
      "The medial geniculate also sends a fast copy to the amygdala, so a sudden loud noise startles you before you have identified it."
    ],
    members: [
      { id: "pons", role: "Auditory nerve enters; fibres cross" },
      { id: "inferior-colliculus", role: "Midbrain relay: locating sound" },
      { id: "medial-geniculate", role: "Thalamic relay for hearing" },
      { id: "transversetemporal", role: "Primary auditory cortex" },
      { id: "superiortemporal-ant", role: "Recognising sounds" },
      { id: "wernickes-area", role: "Understanding speech" }
    ],
    markers: [{ id: "ear", name: "Inner ear", note: "Cochlea: sound becomes nerve signals", pos: [44, -20, -42], shape: "ear", paired: true }],
    paths: [
      { from: "ext:ear", to: [11, -37, -40], color: "#3FA7A0", label: "auditory nerve" },
      { from: [11, -37, -40], to: "inferior-colliculus:opp", color: "#3FA7A0", via: [[-5, -37, -30]] },
      { from: [11, -37, -40], to: "inferior-colliculus", color: "#3FA7A0", dashed: true },
      { from: "inferior-colliculus", to: "medial-geniculate", color: "#7FBF9A" },
      { from: "medial-geniculate", to: "ctx:transversetemporal", color: "#E8C58A" },
      { from: "ctx:transversetemporal", to: "ctx:superiortemporal-post", color: "#7BC950" }
    ]
  };

  S["touch-pain-pathway"] = {
    view: "solid", name: "Touch and pain pathway", kind: "pathway", color: "#F2A541",
    summary: "How sensations from the body reach awareness, and how the brain can turn pain down.",
    steps: [
      "Signals from the skin, muscles and joints travel up the spinal cord.",
      "They cross to the opposite side (touch crosses in the medulla; pain crosses in the spinal cord).",
      "The thalamus relays them to the primary somatosensory cortex, which tells you where and how strong.",
      "Pain also goes to the insula and anterior cingulate cortex, which make it unpleasant.",
      "Descending control: the periaqueductal gray sends signals back down the spinal cord that close the \"gate\" on incoming pain."
    ],
    notes: [
      "Pain has two parts handled in different places: the sensation (somatosensory cortex) and the suffering (cingulate and insula).",
      "The gate-control theory (Melzack and Wall) explains why rubbing a bumped elbow helps, and why expectation, mood and attention change how much something hurts.",
      "Endorphins and opioid drugs act on the descending control system."
    ],
    members: [
      { id: "medulla", role: "Touch fibres cross here" },
      { id: "thalamus", role: "Sensory relay" },
      { id: "postcentral", role: "Primary somatosensory cortex: location and intensity" },
      { id: "insula", role: "How the body feels" },
      { id: "caudalanteriorcingulate", role: "The unpleasantness of pain" },
      { id: "periaqueductal-gray", role: "Descending pain control" },
      { id: "raphe-nuclei", role: "Relay for descending control" }
    ],
    paths: [
      { from: [3, -44, -74], to: "thalamus:opp", color: "#F2A541", label: "from the body", via: [[3, -42, -58], [-5, -36, -40], [-8, -28, -12]] },
      { from: "thalamus", to: "ctx:postcentral", color: "#F2A541", label: "touch", via: [[24, -24, 30]] },
      { from: "thalamus", to: "ctx:insula", color: "#9B7BD4", label: "pain: feeling" },
      { from: "thalamus", to: "ctx:caudalanteriorcingulate", color: "#D77FB4", label: "pain: suffering" },
      { from: "periaqueductal-gray", to: [0, -45, -74], side: "M", color: "#6EC1E4", dashed: true, label: "pain control", via: [[0, -36, -40]] }
    ]
  };

  S["smell-pathway"] = {
    view: "solid", name: "Smell pathway", kind: "pathway", color: "#C3E08A",
    summary: "The only sense that reaches the cortex and the emotional brain without first passing through the thalamus.",
    steps: [
      "Odour molecules bind to receptors high inside the nose.",
      "The receptor cells send their axons through the skull to the olfactory bulb.",
      "The olfactory tract runs back along the underside of the frontal lobe.",
      "It connects directly to the amygdala (emotion) and to the entorhinal cortex and hippocampus (memory).",
      "The orbitofrontal cortex combines smell with taste to create flavour."
    ],
    notes: [
      "This direct wiring is why a smell can bring back a vivid, emotional memory in an instant.",
      "Loss of smell can be an early sign of Parkinson's or Alzheimer's disease."
    ],
    members: [
      { id: "olfactory-bulb", role: "Receives signals from the nose" },
      { id: "amygdala", role: "Emotional response to smells" },
      { id: "entorhinal", role: "Gateway to memory" },
      { id: "hippocampus", role: "Smell-linked memories" },
      { id: "lateralorbitofrontal", role: "Flavour: smell plus taste" }
    ],
    markers: [{ id: "nose", name: "Nose", note: "Smell receptors at the top of the nasal cavity", pos: [6, 44, -34], shape: "dot", paired: true }],
    paths: [
      { from: "ext:nose", to: [9, 40, -22], color: "#C3E08A" },
      { from: [9, 40, -22], to: [14, 5, -16], color: "#C3E08A", label: "olfactory tract", via: [[11, 22, -19]] },
      { from: [14, 5, -16], to: "amygdala", color: "#EE5FA7" },
      { from: [14, 5, -16], to: "ctx:entorhinal", color: "#5FB58A" },
      { from: "ctx:entorhinal", to: "hippocampus", color: "#4FC3BC" },
      { from: [14, 5, -16], to: "ctx:lateralorbitofrontal", color: "#4C86D9", dashed: true }
    ]
  };

  S["arousal-system"] = {
    view: "cut", name: "Sleep, wakefulness and arousal", aka: "reticular activating system", kind: "circuit", color: "#C9D96A",
    summary: "The brainstem and hypothalamus act as the brain's power switch and dimmer, deciding whether the cortex is awake, asleep or dreaming.",
    steps: [
      "The reticular formation in the brainstem sends a steady activating signal upward.",
      "The thalamus passes it on to the whole cortex. Without it the cortex cannot stay conscious.",
      "The locus coeruleus (norepinephrine), raphe nuclei (serotonin) and basal forebrain (acetylcholine) add their own wake-promoting signals.",
      "The hypothalamus holds the master clock (suprachiasmatic nucleus), a wake-stabilising chemical (orexin) and a sleep switch that silences the arousal centres.",
      "At night the clock tells the pineal gland to release melatonin.",
      "The pons triggers REM sleep and switches off the muscles while you dream."
    ],
    notes: [
      "Adenosine builds up in the brain the longer you are awake, creating sleep pressure. Caffeine blocks adenosine receptors.",
      "Loss of orexin neurons causes narcolepsy. Damage to the reticular formation causes coma."
    ],
    members: [
      { id: "reticular-formation", role: "The activating signal" },
      { id: "thalamus", role: "Gate to the cortex" },
      { id: "hypothalamus", role: "Body clock, orexin, sleep switch" },
      { id: "pineal", role: "Melatonin at night" },
      { id: "locus-coeruleus", role: "Norepinephrine: alertness" },
      { id: "raphe-nuclei", role: "Serotonin: wakefulness" },
      { id: "basal-forebrain", role: "Acetylcholine: cortical activation" },
      { id: "pons", role: "REM sleep generator" }
    ],
    paths: [
      { from: "reticular-formation", to: "thalamus", color: "#C9D96A", label: "ascending arousal" },
      { from: "thalamus", to: "ctx:rostralmiddlefrontal", color: "#E0707A" },
      { from: "thalamus", to: "ctx:precentral", color: "#E0707A" },
      { from: "thalamus", to: "ctx:superiorparietal", color: "#E0707A" },
      { from: "thalamus", to: "ctx:lateraloccipital", color: "#E0707A" },
      { from: "thalamus", to: "ctx:middletemporal", color: "#E0707A" },
      { from: "reticular-formation", to: "hypothalamus", color: "#C9D96A", via: [[5, -18, -12]] },
      { from: "hypothalamus", to: "pineal", side: "M", color: "#B7D968", dashed: true, label: "clock signal", via: [[0, -18, 4]] }
    ]
  };

  /* ------------------------------------------- large-scale cortical networks
     The seven resting-state networks of Yeo and colleagues (2011), found by
     grouping cortical areas whose activity rises and falls together.          */
  var NET_NOTE = "From the 7-network atlas of Yeo and colleagues (2011), based on brain activity recorded at rest in 1,000 people.";

  S["net-default"] = {
    name: "Default mode network", aka: "DMN", kind: "network", net: 7, color: "#D8495B",
    summary: "The network that switches on when you are not focused on the outside world: daydreaming, remembering, imagining the future and thinking about yourself and others.",
    steps: [
      "Main hubs: posterior cingulate and precuneus, medial prefrontal cortex, angular gyrus, and parts of the temporal lobe.",
      "Most active at rest and during mind-wandering.",
      "Quietens when you concentrate on an external task."
    ],
    notes: [
      "Overactive and hard to switch off in depression, where it is linked to rumination.",
      "Disrupted early in Alzheimer's disease. Quietened by meditation and by psychedelic drugs.",
      NET_NOTE
    ]
  };
  S["net-control"] = {
    name: "Frontoparietal control network", aka: "central executive network", kind: "network", net: 6, color: "#E69422",
    summary: "The network for deliberate, effortful thinking: holding information in mind, solving problems and making decisions.",
    steps: [
      "Main hubs: dorsolateral prefrontal cortex and the parietal cortex.",
      "Switches on for demanding tasks such as mental arithmetic.",
      "Works in opposition to the default mode network: when one is up, the other is usually down."
    ],
    notes: ["Weaker engagement is found in ADHD, depression and schizophrenia.", NET_NOTE]
  };
  S["net-salience"] = {
    name: "Salience network", aka: "ventral attention network", kind: "network", net: 4, color: "#C43AFA",
    summary: "Notices what matters, inside the body or out in the world, and switches the brain between daydreaming and focused work.",
    steps: [
      "Main hubs: the insula and the anterior cingulate cortex.",
      "Detects anything important: a pain, a loud noise, your name, a mistake.",
      "Acts as the switch between the default mode network and the control network."
    ],
    notes: [
      "The \"triple network\" idea: many mental disorders involve an imbalance among the default mode, control and salience networks.",
      "Overactive in anxiety, where neutral events are flagged as threats.",
      NET_NOTE
    ]
  };
  S["net-dorsal-attention"] = {
    name: "Dorsal attention network", kind: "network", net: 3, color: "#2E9E44",
    summary: "Directs attention on purpose, like a spotlight you aim at a location or object.",
    steps: [
      "Main hubs: the superior parietal lobule and the frontal eye fields.",
      "Active when you search for a friend in a crowd or keep your eyes on the road.",
      "Top-down attention: driven by your goals rather than by what grabs you."
    ],
    notes: ["Damage, especially on the right, contributes to spatial neglect.", NET_NOTE]
  };
  S["net-limbic"] = {
    name: "Limbic network", kind: "network", net: 5, color: "#B9C97A",
    summary: "Cortex closely tied to emotion, reward value and memory.",
    steps: [
      "Main areas: orbitofrontal cortex and the temporal pole.",
      "Strongly connected with the amygdala and hippocampus below the cortex.",
      "Evaluates how good or bad something is."
    ],
    notes: ["This part of the brain sits next to air-filled sinuses, so it is harder to image than the other networks.", NET_NOTE]
  };
  S["net-somatomotor"] = {
    name: "Somatomotor network", kind: "network", net: 2, color: "#4682B4",
    summary: "The strip of cortex that moves the body and feels touch, together with the auditory cortex.",
    steps: [
      "Main areas: primary motor cortex, primary somatosensory cortex, supplementary motor area and auditory cortex.",
      "Active during movement and touch, and its two sides stay synchronised even at rest."
    ],
    notes: [NET_NOTE]
  };
  S["net-visual"] = {
    name: "Visual network", kind: "network", net: 1, color: "#9B3FB0",
    summary: "The occipital lobe and neighbouring cortex devoted to seeing.",
    steps: [
      "Main areas: primary visual cortex and the surrounding visual areas.",
      "Active whenever the eyes are open, and during visual imagery."
    ],
    notes: [NET_NOTE]
  };

  /* ============================================================== drugs */

  D["ssris"] = {
    name: "SSRIs", aka: "selective serotonin reuptake inhibitors", color: "#B58FE0",
    examples: "fluoxetine (Prozac), sertraline (Zoloft), escitalopram (Lexapro)",
    usedFor: "Depression, anxiety disorders, OCD, PTSD",
    how: "Block the transporter that pumps serotonin back into the neuron, so more serotonin stays in the synapse. Mood usually improves after 2 to 6 weeks, which suggests slower changes in receptors and circuits do the real work.",
    caution: "Common early side effects: nausea, sleep changes, sexual side effects. SNRIs (venlafaxine, duloxetine) do the same and also block norepinephrine reuptake.",
    paths: ["serotonin-system"],
    sites: [
      { id: "raphe-nuclei", note: "The source of the serotonin neurons these drugs act on." },
      { id: "amygdala", note: "Reduce over-reactivity to threat, easing anxiety." },
      { id: "prefrontal-cortex", note: "Support mood regulation and reduce rumination." },
      { id: "hippocampus", note: "May promote growth of new neurons and connections (shown in animals)." },
      { id: "hypothalamus", note: "Explains effects on appetite, sleep and sexual function." },
      { id: "caudate", note: "Higher doses help OCD, which involves overactive loops through the caudate." }
    ]
  };

  D["benzodiazepines"] = {
    name: "Benzodiazepines", aka: "anti-anxiety sedatives", color: "#6EC1E4",
    examples: "alprazolam (Xanax), lorazepam (Ativan), diazepam (Valium), clonazepam (Klonopin)",
    usedFor: "Short-term relief of severe anxiety and panic, seizures, alcohol withdrawal, sedation",
    how: "Make GABA, the brain's main inhibitory transmitter, more effective at GABA-A receptors. Neurons across the brain become harder to excite.",
    caution: "Tolerance and dependence develop with regular use. Combined with alcohol or opioids they can dangerously slow breathing.",
    sites: [
      { id: "amygdala", note: "Quiet the alarm: the main anti-anxiety effect." },
      { id: "hippocampus", note: "Interfere with forming new memories (anterograde amnesia)." },
      { id: "cerebellum", note: "Cause unsteadiness and poor coordination." },
      { id: "reticular-formation", note: "Lower arousal, producing drowsiness." },
      { id: "prefrontal-cortex", note: "Slow thinking and reduce inhibition." },
      { id: "medulla", note: "With alcohol or opioids, can suppress breathing." }
    ]
  };

  D["antipsychotics"] = {
    name: "Antipsychotics", aka: "dopamine blockers", color: "#FF9E57",
    examples: "haloperidol (Haldol), risperidone (Risperdal), olanzapine (Zyprexa), aripiprazole (Abilify), clozapine",
    usedFor: "Schizophrenia, bipolar mania, severe agitation; some are added for depression",
    how: "Block dopamine D2 receptors. Newer (second-generation) drugs also block serotonin 5-HT2A receptors. They block dopamine in all four pathways, which explains both the benefit and the side effects.",
    caution: "Aripiprazole is a partial agonist: it turns dopamine signalling down where it is high and up where it is low.",
    paths: ["dopamine-pathways"],
    sites: [
      { id: "nucleus-accumbens", note: "Mesolimbic pathway: blocking dopamine here reduces hallucinations and delusions. This is the intended effect." },
      { id: "ventral-tegmental-area", note: "Source of the overactive mesolimbic dopamine signal they dampen." },
      { id: "putamen", note: "Nigrostriatal pathway: blocking dopamine here causes stiffness, tremor and restlessness, and after long use tardive dyskinesia." },
      { id: "caudate", note: "Nigrostriatal pathway: movement side effects." },
      { id: "prefrontal-cortex", note: "Mesocortical pathway: dopamine is already low here, so flat emotion and poor motivation often do not improve." },
      { id: "pituitary", note: "Tuberoinfundibular pathway: blocking dopamine raises prolactin, which can cause breast milk production and sexual side effects." },
      { id: "hypothalamus", note: "Increased appetite and weight gain, especially with olanzapine and clozapine." }
    ]
  };

  D["stimulants"] = {
    name: "ADHD stimulants", color: "#5B9BEF",
    examples: "methylphenidate (Ritalin, Concerta), amphetamine salts (Adderall), lisdexamfetamine (Vyvanse)",
    usedFor: "ADHD, narcolepsy",
    how: "Raise dopamine and norepinephrine in the synapse. Methylphenidate blocks their reuptake; amphetamine also pushes more out of the neuron. At prescribed doses this moves the prefrontal cortex toward its best working range.",
    caution: "Can reduce appetite and sleep. At high doses or when misused they flood the reward circuit, which gives them addiction potential.",
    paths: ["dopamine-pathways"],
    sites: [
      { id: "prefrontal-cortex", note: "Improve focus, working memory and impulse control." },
      { id: "caudate", note: "Strengthen the signals that keep behaviour on task." },
      { id: "nucleus-accumbens", note: "Make tasks feel more rewarding; also the source of misuse potential." },
      { id: "locus-coeruleus", note: "Raise alertness through norepinephrine." },
      { id: "hypothalamus", note: "Suppress appetite." }
    ]
  };

  D["parkinsons-meds"] = {
    name: "Parkinson's medications", aka: "dopamine replacement", color: "#B58FE0",
    examples: "levodopa with carbidopa (Sinemet), pramipexole (Mirapex), ropinirole",
    usedFor: "Parkinson's disease",
    how: "Dopamine itself cannot cross the blood-brain barrier, but its precursor L-DOPA can. Surviving neurons convert it to dopamine. Dopamine agonists skip that step and stimulate the receptors directly.",
    caution: "They treat symptoms but do not stop neurons dying. Too much dopamine can cause involuntary movements, hallucinations or compulsive gambling and shopping.",
    paths: ["dopamine-pathways"],
    sites: [
      { id: "substantia-nigra", note: "Where the dopamine neurons are lost. Remaining cells turn L-DOPA into dopamine." },
      { id: "putamen", note: "Where the replaced dopamine is needed to restore smooth movement." },
      { id: "caudate", note: "Receives the replaced dopamine." },
      { id: "nucleus-accumbens", note: "Dopamine agonists over-stimulate the reward hub in some people, causing impulse-control problems." },
      { id: "subthalamic-nucleus", note: "Not a drug target, but the usual site for deep brain stimulation when medication is no longer enough." }
    ]
  };

  D["opioids"] = {
    name: "Opioids", color: "#D987A6",
    examples: "morphine, oxycodone, hydrocodone, fentanyl, heroin; methadone and buprenorphine for treatment; naloxone (Narcan) reverses them",
    usedFor: "Severe pain; cough and diarrhoea; treatment of opioid use disorder",
    how: "Activate mu-opioid receptors, the same receptors used by the body's own endorphins.",
    caution: "Overdose stops breathing. Naloxone knocks opioids off the receptor and can restore breathing within minutes.",
    paths: ["touch-pain-pathway"],
    sites: [
      { id: "periaqueductal-gray", note: "Switch on the descending system that blocks pain signals in the spinal cord." },
      { id: "thalamus", note: "Dampen pain signals on their way to the cortex." },
      { id: "caudalanteriorcingulate", note: "Reduce how unpleasant the pain feels: \"it still hurts but I don't care.\"" },
      { id: "insula", note: "Reduce the distress of pain." },
      { id: "ventral-tegmental-area", note: "Release the brake on dopamine neurons, producing euphoria and driving addiction." },
      { id: "nucleus-accumbens", note: "The reward surge that makes opioids so addictive." },
      { id: "medulla", note: "Suppress the breathing centres. This is how overdoses kill." },
      { id: "locus-coeruleus", note: "Suppressed by opioids; rebounds in withdrawal, causing sweating, racing heart and anxiety." }
    ]
  };

  D["alzheimers-meds"] = {
    name: "Alzheimer's medications", color: "#8FD6E8",
    examples: "donepezil (Aricept), rivastigmine, galantamine; memantine (Namenda); lecanemab (Leqembi), donanemab",
    usedFor: "Alzheimer's disease and some other dementias",
    how: "Cholinesterase inhibitors (donepezil and relatives) slow the breakdown of acetylcholine, partly making up for dying basal forebrain neurons. Memantine limits overactive glutamate signalling. The newer antibody drugs clear amyloid plaques.",
    caution: "Benefits are modest. The older drugs ease symptoms for a time; the antibodies slow decline slightly and carry a risk of brain swelling.",
    paths: ["acetylcholine-system"],
    sites: [
      { id: "basal-forebrain", note: "The acetylcholine neurons lost early in the disease." },
      { id: "hippocampus", note: "More acetylcholine supports memory formation." },
      { id: "entorhinal", note: "Where Alzheimer's damage usually begins." },
      { id: "prefrontal-cortex", note: "More acetylcholine supports attention." }
    ]
  };

  D["mood-stabilizers"] = {
    name: "Lithium and mood stabilisers", color: "#63D2B8",
    examples: "lithium, valproate (Depakote), lamotrigine (Lamictal)",
    usedFor: "Bipolar disorder; valproate and lamotrigine also treat epilepsy",
    how: "Not fully understood. Lithium alters signalling chemistry inside neurons and appears to protect them. Valproate and lamotrigine calm over-excitable neurons by acting on ion channels and on GABA or glutamate.",
    caution: "Lithium needs regular blood tests because the effective dose is close to the toxic dose. It is one of the few drugs shown to lower suicide risk.",
    sites: [
      { id: "prefrontal-cortex", note: "Long-term lithium use is associated with preserved gray matter here." },
      { id: "amygdala", note: "Calm the emotional over-reactivity of manic and depressive episodes." },
      { id: "hippocampus", note: "Lithium may protect neurons and support their growth." },
      { id: "rostralanteriorcingulate", note: "A mood-regulating region whose activity is altered in bipolar disorder." }
    ]
  };

  D["ketamine"] = {
    name: "Ketamine and esketamine", color: "#7BC950",
    examples: "ketamine (IV), esketamine nasal spray (Spravato)",
    usedFor: "Treatment-resistant depression, anaesthesia",
    how: "Block NMDA glutamate receptors. This triggers a burst of glutamate and a rapid growth of new synaptic connections. Depression can lift within hours rather than weeks.",
    caution: "Causes temporary dissociation (feeling detached from your body). Effects wear off within days to weeks, and it can be misused.",
    sites: [
      { id: "prefrontal-cortex", note: "Rapid regrowth of synapses lost to chronic stress." },
      { id: "hippocampus", note: "Strengthens connections weakened in depression." },
      { id: "rostralanteriorcingulate", note: "Changes in activity here track the antidepressant response." },
      { id: "thalamus", note: "Disrupted thalamus-cortex communication contributes to dissociation." }
    ]
  };

  D["alcohol"] = {
    name: "Alcohol", color: "#C98B6B",
    examples: "beer, wine, spirits (ethanol)",
    usedFor: "A recreational depressant",
    how: "Boosts the inhibitory transmitter GABA and blocks the excitatory transmitter glutamate, slowing activity across the brain. It also raises dopamine in the reward circuit.",
    caution: "Heavy long-term use with poor nutrition depletes thiamine (vitamin B1), which can destroy the mammillary bodies and cause Korsakoff syndrome.",
    sites: [
      { id: "prefrontal-cortex", note: "Affected first: judgment and self-control drop." },
      { id: "cerebellum", note: "Staggering, slurred speech and poor coordination: what roadside sobriety tests check." },
      { id: "hippocampus", note: "Blocks memory formation, causing blackouts." },
      { id: "nucleus-accumbens", note: "Dopamine release makes drinking rewarding." },
      { id: "hypothalamus", note: "Blocks the release of vasopressin, so the kidneys make more urine." },
      { id: "medulla", note: "Very high doses suppress breathing and the gag reflex." },
      { id: "mammillary-bodies", note: "Damaged by thiamine deficiency in long-term heavy drinking (Korsakoff syndrome)." }
    ]
  };

  D["nicotine"] = {
    name: "Nicotine", color: "#E6B35C",
    examples: "cigarettes, vapes; treatments: nicotine patch and gum, varenicline (Chantix), bupropion",
    usedFor: "A stimulant; the addictive ingredient in tobacco",
    how: "Activates nicotinic acetylcholine receptors. On dopamine neurons this triggers a quick release of dopamine in the reward circuit. Varenicline partly activates the same receptors, easing cravings while blocking the reward from smoking.",
    caution: "Reaches the brain within about 10 seconds of inhaling, which is part of why it is so addictive.",
    paths: ["dopamine-pathways"],
    sites: [
      { id: "ventral-tegmental-area", note: "Nicotinic receptors here drive dopamine release." },
      { id: "nucleus-accumbens", note: "The reward that reinforces each puff." },
      { id: "prefrontal-cortex", note: "A brief boost in attention." },
      { id: "insula", note: "Generates the conscious urge to smoke. Smokers with insula damage often quit easily." }
    ]
  };

  D["caffeine"] = {
    name: "Caffeine", color: "#B98B5A",
    examples: "coffee, tea, energy drinks",
    usedFor: "The world's most widely used psychoactive drug",
    how: "Adenosine builds up while you are awake and makes you sleepy. Caffeine blocks adenosine receptors, so the tiredness signal does not get through.",
    caution: "Its half-life is about 5 hours, so an afternoon coffee can still disturb sleep. Regular use leads to tolerance and withdrawal headaches.",
    sites: [
      { id: "basal-forebrain", note: "Blocks the adenosine signal that would quiet these wake-promoting neurons." },
      { id: "hypothalamus", note: "Keeps the sleep switch from being thrown." },
      { id: "caudate", note: "Blocking adenosine here mildly boosts dopamine signalling: alertness and motivation." },
      { id: "prefrontal-cortex", note: "Improved alertness and reaction time." }
    ]
  };

  D["cannabis"] = {
    name: "Cannabis (THC)", color: "#7FBF9A",
    examples: "marijuana; dronabinol (prescription THC)",
    usedFor: "Recreational use; nausea, appetite loss, some chronic pain",
    how: "THC activates CB1 cannabinoid receptors, which normally respond to the brain's own endocannabinoids. These receptors are densest in the regions listed here, which maps neatly onto the drug's effects.",
    caution: "Heavy use in adolescence is linked to lasting effects on memory and a higher risk of psychosis in vulnerable people.",
    sites: [
      { id: "hippocampus", note: "Impaired short-term memory." },
      { id: "cerebellum", note: "Poorer coordination and reaction time." },
      { id: "basal-ganglia", note: "Slowed movement; altered sense of time." },
      { id: "hypothalamus", note: "Increased appetite (\"the munchies\")." },
      { id: "amygdala", note: "Can reduce anxiety, or at higher doses cause panic and paranoia." },
      { id: "prefrontal-cortex", note: "Altered judgment and attention." },
      { id: "nucleus-accumbens", note: "Reward and euphoria." }
    ]
  };

  D["sleep-meds"] = {
    name: "Sleep medications", color: "#B7D968",
    examples: "zolpidem (Ambien), eszopiclone (Lunesta); melatonin, ramelteon; suvorexant (Belsomra); diphenhydramine (Benadryl, ZzzQuil)",
    usedFor: "Insomnia, jet lag",
    how: "Four different strategies. Z-drugs boost GABA to quiet the brain. Melatonin signals \"night\" to the body clock. Orexin blockers switch off the wake-stabilising signal. Sedating antihistamines block histamine, another wake-promoting chemical.",
    caution: "Cognitive behavioural therapy for insomnia works as well as medication in the long run. Older antihistamines also block acetylcholine and can cause confusion in older adults.",
    paths: ["arousal-system"],
    sites: [
      { id: "hypothalamus", note: "Home of the body clock (melatonin target), the orexin neurons (blocked by suvorexant) and the histamine neurons (blocked by antihistamines)." },
      { id: "pineal", note: "Makes the body's own melatonin. Supplements mimic its night-time signal." },
      { id: "reticular-formation", note: "Arousal signals are dampened." },
      { id: "thalamus", note: "The gate to the cortex closes, as in natural sleep." },
      { id: "hippocampus", note: "Z-drugs can block memory formation, occasionally causing sleepwalking with no recollection." }
    ]
  };

  D["adrenergic-meds"] = {
    name: "Beta-blockers and alpha-2 agonists", aka: "norepinephrine-calming medications", color: "#4FA3FF",
    examples: "propranolol (Inderal); clonidine, guanfacine (Intuniv); prazosin",
    usedFor: "Performance anxiety, ADHD, PTSD nightmares, opioid withdrawal, high blood pressure",
    how: "Propranolol blocks beta receptors, stopping norepinephrine and adrenaline from producing a pounding heart and shaking hands. Clonidine and guanfacine activate alpha-2 receptors, which turn down norepinephrine release and steady prefrontal circuits.",
    caution: "These illustrate that the same transmitter can be targeted at its source, at its receptors, or in the body.",
    paths: ["norepinephrine-system"],
    sites: [
      { id: "locus-coeruleus", note: "Clonidine quiets the firing of these norepinephrine neurons, easing withdrawal and hyperarousal." },
      { id: "prefrontal-cortex", note: "Guanfacine strengthens prefrontal networks, improving attention and impulse control in ADHD." },
      { id: "amygdala", note: "Propranolol may weaken the emotional charge of a memory while it is being stored or recalled." },
      { id: "hypothalamus", note: "Reduced fight-or-flight output to the body." }
    ]
  };

  D["corticosteroids"] = {
    name: "Corticosteroids", aka: "synthetic cortisol", color: "#F2994A",
    examples: "prednisone, dexamethasone, hydrocortisone",
    usedFor: "Inflammation, asthma, autoimmune disease, allergic reactions",
    how: "Mimic cortisol, the end product of the HPA axis. They are prescribed for the body, but the brain's cortisol sensors respond too and shut down the body's own production through negative feedback.",
    caution: "After long use they must be tapered slowly so the suppressed HPA axis can restart. They can cause insomnia, mood swings and, rarely, psychosis.",
    paths: ["hpa-axis"],
    sites: [
      { id: "hypothalamus", note: "Senses the extra cortisol and stops releasing CRH." },
      { id: "pituitary", note: "Stops releasing ACTH, so the adrenal glands go quiet." },
      { id: "hippocampus", note: "Dense in cortisol receptors. High doses over time can impair memory." },
      { id: "amygdala", note: "Can heighten emotional reactivity: irritability, anxiety or euphoria." },
      { id: "prefrontal-cortex", note: "Sleep disruption and mood changes." }
    ]
  };

  D["glp1"] = {
    name: "GLP-1 medications", color: "#F2C94C",
    examples: "semaglutide (Ozempic, Wegovy), tirzepatide (Mounjaro, Zepbound)",
    usedFor: "Type 2 diabetes, obesity",
    how: "Mimic GLP-1, a gut hormone released after eating. In the brain it acts on appetite centres to signal fullness and appears to turn down the pull of food reward.",
    caution: "Nausea is the most common side effect. Researchers are testing whether the reward effects also reduce alcohol and drug cravings.",
    sites: [
      { id: "hypothalamus", note: "Appetite-control neurons register \"full\" and reduce hunger." },
      { id: "medulla", note: "Fullness signals from the gut arrive here; over-stimulation causes nausea." },
      { id: "nucleus-accumbens", note: "Food becomes less rewarding; people describe less \"food noise.\"" },
      { id: "ventral-tegmental-area", note: "Dampened dopamine response to food cues." }
    ]
  };

  D["psychedelics"] = {
    name: "Psychedelics", color: "#C43AFA",
    examples: "psilocybin (\"magic mushrooms\"), LSD, DMT",
    usedFor: "Under study with psychotherapy for depression, PTSD and end-of-life anxiety; not approved treatments in most places",
    how: "Activate serotonin 5-HT2A receptors, which are densest in the cortex. Normal communication patterns loosen: regions that rarely interact start talking, and the default mode network quietens.",
    caution: "Effects depend heavily on mindset and setting. They can trigger frightening experiences and are risky for people prone to psychosis. MDMA works differently, by releasing serotonin.",
    sites: [
      { id: "prefrontal-cortex", note: "Dense in 5-HT2A receptors; altered thinking and sense of meaning." },
      { id: "posteriorcingulate", note: "Default mode hub: its quieting is linked to the feeling of the self dissolving." },
      { id: "occipital-lobe", note: "Visual distortions and hallucinations." },
      { id: "thalamus", note: "Loosens the sensory filter, letting more information flood the cortex." },
      { id: "raphe-nuclei", note: "Serotonin neurons here fall quiet under psychedelics." }
    ]
  };

  D["anesthetics"] = {
    name: "General anaesthetics", color: "#9DB2D9",
    examples: "propofol, sevoflurane, isoflurane",
    usedFor: "Surgery",
    how: "Most strengthen GABA inhibition throughout the brain. Consciousness is lost when the thalamus and cortex can no longer exchange information, even though many neurons keep firing.",
    caution: "Studying how anaesthetics switch consciousness off is one of the main ways scientists investigate what consciousness is.",
    paths: ["arousal-system"],
    sites: [
      { id: "thalamus", note: "The relay to the cortex shuts down." },
      { id: "reticular-formation", note: "The arousal system is suppressed." },
      { id: "precuneus", note: "Activity here drops sharply as awareness fades." },
      { id: "hippocampus", note: "No memories are formed." },
      { id: "medulla", note: "Breathing is depressed, which is why patients are monitored and ventilated." }
    ]
  };
})();
