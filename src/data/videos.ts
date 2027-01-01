/** One demonstration by a real person per exercise. Every id was checked against YouTube's oEmbed endpoint. */
export interface Video {
  id: string;
  title: string;
  channel: string;
}

export const VIDEOS: Record<string, Video> = {
  'lat-pulldown': { id: 'CAwf7n6Luuc', title: 'How To: Lat Pulldown | 3 GOLDEN RULES', channel: 'ScottHermanFitness' },
  'pull-up': { id: '8XrB3eV3_ZE', title: 'How To: Pull Up & Tips To Increase Your MAX REPS! Beginners Too!', channel: 'ScottHermanFitness' },
  'barbell-row': { id: '-xlBxIMqh3A', title: 'Bent Over Barbell Row - Back Exercise - Bodybuilding.com', channel: 'Bodybuilding.com' },
  'cable-row': { id: 'WUVlks7G2GM', title: 'Cable Row Seated Single Arm: Demonstration', channel: 'StrengthLog' },
  'face-pull': { id: 'eTCBSFlCJ_s', title: 'How to do a Face Pull | Proper Form & Technique | NASM', channel: 'National Academy of Sports Medicine (NASM)' },
  'shrug': { id: 'sWeYG_I5HA4', title: 'Dumbbell Shrug: Demonstration', channel: 'StrengthLog' },
  'bayesian-curl': { id: '0W2pk4rhfd8', title: 'Bayesian Curl Masterclass: Tips, Tricks, and Setup for Maximum Bicep Gains 💪', channel: 'MuscleWiki' },
  'hammer-curl': { id: 'PslvRTdHJHY', title: 'How To: Rope Cable Hammer Curls', channel: 'Jeremy Reid' },
  'cable-crunch': { id: '0KEP6A1deBE', title: 'Exercise Tutorial: Kneeling Cable Crunch', channel: 'Travis Tarrant' },
  'hanging-leg-raise': { id: 'JXztA3fLp50', title: 'Hanging Leg Raise (Proper Form)', channel: 'Mike Dewar | J2FIT Strength & Conditioning' },
  'hex-bar-deadlift': { id: '2azg0re9UzE', title: 'Hex Bar Deadlift Form & Body Mechanics', channel: 'nutritioneering' },
  'leg-press': { id: 'RaI6ofF2geQ', title: 'Master the Leg Press in 3 Minutes', channel: 'MuscleWiki' },
  'rdl': { id: 'qWb5Zr98B-M', title: 'How To Do: Romanian Deadlift (Blow Up Your Hamstrings)', channel: 'MuscleWiki' },
  'leg-extension': { id: 'ECt7bZ9zc4c', title: 'Seated Leg Extension: How To', channel: 'Hammer Fitness' },
  'leg-curl': { id: 'G5iP_YcDQdE', title: 'How to do a Seated Leg Curl | Proper Form & Technique | NASM', channel: 'National Academy of Sports Medicine (NASM)' },
  'calf-raise': { id: '4HQ8Am9IuME', title: 'Standing Calf Raise: Stop Bouncing, Start Growing', channel: 'Mike Dewar | J2FIT Strength & Conditioning' },
  'seated-calf-raise': { id: 'smyXy_dhXo8', title: 'How To: Seated Calf Raise Machine', channel: 'Fitness Lab' },
  'tib-raise': { id: 'lBCRdjdWiTI', title: 'Exercise Demo: Anterior Tibialis Raise', channel: 'Balance In Motion' },
  'hip-thrust': { id: 'YXVzbJQ3W-A', title: 'Barbell Hip Thrusts: How To', channel: 'Hammer Fitness' },
  'shoulder-press': { id: 'yUPzAHvgx40', title: 'Machine Shoulder Press: How To', channel: 'Hammer Fitness' },
  'lateral-raise': { id: 'eihMRam0P2Q', title: 'Low Cable Lateral Raise: How To', channel: 'Hammer Fitness' },
  'rear-delt-fly': { id: '5OI1CFf1oc8', title: 'How To Do A Rear Delt Fly | Pec Deck Machine Form & Technique', channel: 'Jack Cooper' },
  'incline-press': { id: 'PbROfDSbK4s', title: 'How to: Incline Smith Machine Chest Press | BEST GUIDE | + How to do an instant dropset', channel: 'ATLASTHETICS' },
  'db-press': { id: 'xphvjGDZeYE', title: 'The ONLY Way You Should Be Doing Flat Dumbbell Bench Press!', channel: 'Mind Pump TV' },
  'machine-fly': { id: 'hZ0CGRaKwbQ', title: 'Pec Deck / Chest Fly: How To', channel: 'Hammer Fitness' },
  'dips': { id: 'yN6Q1UI_xkE', title: 'How To Do Dips For A Bigger Chest and Shoulders (Fix Mistakes!)', channel: 'Jeff Nippard' },
  'overhead-extension': { id: 'a9oPnZReIRE', title: 'Dumbbell Overhead Tricep Extension - OPEX Exercise Library', channel: 'OPEX Fitness' },
  'pushdown': { id: 'FgXQdSOhpL0', title: 'Triceps Pushdown With Rope: Demonstration', channel: 'StrengthLog' },
  'woodchop': { id: 'Qx9V1zuzSVA', title: 'How to: Cable High to Low Woodchop', channel: 'MenoMojo' },
  'hip-adduction': { id: 'ScqpbvOZWe8', title: 'Hip Adduction Machine: How To', channel: 'Hammer Fitness' },
  'hip-abduction': { id: 'afpCTlFdyl8', title: 'Hip Abductor Machine - Leaning Forward: How To', channel: 'Hammer Fitness' },
  'wrist-curl': { id: 'yio7CGPjQ-8', title: 'How To Do SEATED DUMBBELL WRIST CURLS | Exercise Demonstration Video and Guide', channel: 'Live Lean TV Daily Exercises' },
  'reverse-wrist-curl': { id: 'GVz_au4X24M', title: 'Dumbbell Seated Reverse Wrist Curls', channel: 'Train With Cuz' },
};
