export interface Principle {
  id: string;
  title: string;
  short: string;
  body: string;
  takeaway: string;
  refs: number[];
}

export const PRINCIPLES: Principle[] = [
  {
    id: 'tension',
    title: 'Mechanical tension',
    short: 'Muscle fibres grow when they work hard against a load.',
    body:
      'The main signal for growth is tension in the muscle fibres while they contract against a load. In the last few reps of a hard set the most fibres work at once, so effort matters more than the exact weight on the bar.',
    takeaway: 'Pick a weight you can control and take each set close to failure.',
    refs: [19],
  },
  {
    id: 'failure',
    title: 'Train close to failure',
    short: 'Stop most sets with 0–3 reps left.',
    body:
      'Sets stopped far from failure build less muscle, but you do not have to go all the way. In an 8-week study of trained lifters, stopping 1–2 reps short grew the quads as much as failure and caused less fatigue. A sensible split is to stop 1–2 reps short on compound lifts and save failure for the last set of an isolation exercise.',
    takeaway: 'If you could have done 5 more reps, add weight or reps next time.',
    refs: [1, 10],
  },
  {
    id: 'volume',
    title: 'Weekly volume',
    short: 'About 10–20 hard sets per muscle per week.',
    body:
      'More weekly sets give more growth, but each extra set adds less. Around 10 hard sets per muscle per week is a good starting point. A review of studies on young trained men recommends 12–20. A few muscles in the plan sit just under ten. Fewer sets still work, the muscle only grows a little slower.',
    takeaway: 'Count hard sets per muscle. The plan above already has them added up.',
    refs: [0, 11, 13],
  },
  {
    id: 'frequency',
    title: 'Frequency',
    short: 'Two sessions a week make it easier to fit the sets in.',
    body:
      'The number of sets in a week matters more than how many days you spread them over. Two sessions help mainly when there are so many sets that the last ones would suffer. In this plan the side delts, rear delts and abs get direct work on two days, most other muscles on one.',
    takeaway: 'If one muscle gets more than about 10 hard sets in a day, move some of them to another day.',
    refs: [2, 11, 12],
  },
  {
    id: 'length',
    title: 'Range and stretch',
    short: 'Loading the stretch helps some muscles.',
    body:
      'Some exercises that load a muscle while it is stretched gave more growth: seated leg curls over lying ones, overhead triceps work over the arm at the side, standing calf raises over seated ones (for the gastrocnemius) and deep squats over half squats (for the glutes). Elsewhere it made no difference, for example in biceps curls, lateral raises and squats for the quads. In trained lifters, partial reps in the stretch and full reps also gave similar results.',
    takeaway: 'Use a full range and do not cut the stretch short.',
    refs: [3, 4, 7, 8, 9, 14, 15, 16, 17],
  },
  {
    id: 'reps',
    title: 'Rep ranges',
    short: 'Sets of 5 and sets of 30 both build muscle if they are hard.',
    body:
      'Heavy and light loads build similar muscle when sets go close to failure. For maximal strength heavy loads work better. 6–12 reps on compounds and 10–20 on isolation exercises is a practical middle: the weights stay manageable and the sets do not drag on.',
    takeaway: 'Go heavier on compound lifts and lighter on small muscles, and make both kinds of set hard.',
    refs: [5],
  },
  {
    id: 'overload',
    title: 'Progressive overload',
    short: 'Add reps or weight as you get stronger.',
    body:
      'Muscles adapt to what you ask of them, so the work has to grow over time. In an 8-week study adding reps and adding weight both worked. This plan uses double progression: add reps until every set reaches the top of the rep range, then add weight.',
    takeaway: 'Write down your weights and reps so you know what to beat next time.',
    refs: [18],
  },
  {
    id: 'recovery',
    title: 'Recovery & protein',
    short: 'Eat enough protein and sleep 7–9 hours.',
    body:
      'About 1.6 g of protein per kg of body weight a day covers most people. Some go up to about 2.2 g/kg to be safe, but you do not need to. Sleep 7–9 hours, and eat slightly more than you burn if you want to gain muscle. In a survey, strength and physique athletes took an easier week roughly every 5–6 weeks to manage fatigue. In a controlled trial a full week off did not add any muscle, so treat it as rest.',
    takeaway: 'At 75 kg body weight, 1.6 g/kg is 120 g of protein a day.',
    refs: [6, 20, 21],
  },
];

export const REFERENCES = [
  'Schoenfeld BJ, Ogborn D, Krieger JW. Dose-response relationship between weekly resistance training volume and increases in muscle mass: a systematic review and meta-analysis. J Sports Sci. 2017;35(11):1073–1082.',
  'Refalo MC, Helms ER, Trexler ET, Hamilton DL, Fyfe JJ. Influence of resistance training proximity-to-failure on skeletal muscle hypertrophy: a systematic review with meta-analysis. Sports Med. 2023;53(3):649–665.',
  'Schoenfeld BJ, Ogborn D, Krieger JW. Effects of resistance training frequency on measures of muscle hypertrophy: a systematic review and meta-analysis. Sports Med. 2016;46(11):1689–1697.',
  'Maeo S, Huang M, Wu Y, et al. Greater hamstrings muscle hypertrophy but similar damage protection after training at long versus short muscle lengths. Med Sci Sports Exerc. 2021;53(4):825–837.',
  'Maeo S, Wu Y, Huang M, et al. Triceps brachii hypertrophy is substantially greater after elbow extension training performed in the overhead versus neutral arm position. Eur J Sport Sci. 2023;23(7):1240–1250.',
  'Schoenfeld BJ, Grgic J, Ogborn D, Krieger JW. Strength and hypertrophy adaptations between low- vs. high-load resistance training: a systematic review and meta-analysis. J Strength Cond Res. 2017;31(12):3508–3523.',
  'Morton RW, Murphy KT, McKellar SR, et al. A systematic review, meta-analysis and meta-regression of the effect of protein supplementation on resistance training-induced gains in muscle mass and strength in healthy adults. Br J Sports Med. 2018;52(6):376–384.',
  'Pedrosa GF, Lima FV, Schoenfeld BJ, et al. Partial range of motion training elicits favorable improvements in muscular adaptations when carried out at long muscle lengths. Eur J Sport Sci. 2022;22(8):1250–1260.',
  'Kassiano W, Costa B, Kunevaliki G, et al. Greater gastrocnemius muscle hypertrophy after partial range of motion training performed at long muscle lengths. J Strength Cond Res. 2023;37(9):1746–1753.',
  'Kubo K, Ikebukuro T, Yata H. Effects of squat training with different depths on lower limb muscle volumes. Eur J Appl Physiol. 2019;119(9):1933–1942.',
  'Refalo MC, Helms ER, Robinson ZP, Hamilton DL, Fyfe JJ. Similar muscle hypertrophy following eight weeks of resistance training to momentary muscular failure or with repetitions-in-reserve in resistance-trained individuals. J Sports Sci. 2024;42(1):85–101.',
  'Pelland JC, Remmert JF, Robinson ZP, Hinson SR, Zourdos MC. The resistance training dose response: meta-regressions exploring the effects of weekly volume and frequency on muscle hypertrophy and strength gains. Sports Med. 2026;56:481–505.',
  'Remmert JF, Pelland JC, Robinson ZP, Hinson SR, Zourdos MC. Is there too much of a good thing? Meta-regressions of the effect of per-session volume on hypertrophy and strength. SportRxiv. 2025 (preprint).',
  'Baz-Valle E, Balsalobre-Fernández C, Alix-Fages C, Santos-Concejero J. A systematic review of the effects of different resistance training volumes on muscle hypertrophy. J Hum Kinet. 2022;81:199–210.',
  'Wolf M, Androulakis Korakakis P, Piñero A, et al. Lengthened partial repetitions elicit similar muscular adaptations as full range of motion repetitions during resistance training in trained individuals. PeerJ. 2025;13:e18904.',
  'Attarieh, Nunes, Khani, et al. Comparison between shoulder flexed and extended positions in elbow flexion resistance training on regional hypertrophy and maximum strength: preacher versus Bayesian cable curls. Eur J Sport Sci. 2025;25(4):e12279.',
  'Larsen S, Wolf M, Schoenfeld BJ, et al. Dumbbell versus cable lateral raises for lateral deltoid hypertrophy: an experimental study. Front Physiol. 2025;16:1611468.',
  'Kinoshita M, Maeo S, Kobayashi Y, et al. Triceps surae muscle hypertrophy is greater after standing versus seated calf-raise training. Front Physiol. 2023;14:1272106.',
  'Plotkin D, Coleman M, Van Every D, et al. Progressive overload without progressing load? The effects of load or repetition progression on muscular adaptations. PeerJ. 2022;10:e14142.',
  'Van Every D, et al. Load-induced human skeletal muscle hypertrophy: mechanisms, myths, and misconceptions. J Sport Health Sci. 2025;15:101104.',
  'Coleman M, Burke R, Augustin F, et al. Gaining more from doing less? The effects of a one-week deload period during supervised resistance training on muscular adaptations. PeerJ. 2024;12:e16777.',
  'Rogerson D, Nolan D, Androulakis Korakakis P, et al. Deloading practices in strength and physique sports: a cross-sectional survey. Sports Med Open. 2024;10:26.',
];
