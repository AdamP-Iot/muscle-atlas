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
    short: 'Muscles grow when they produce high force.',
    body:
      'The main signal for growth is tension on the muscle fibres while they contract against a heavy enough load. The last few reps of a hard set are where the most fibres are working at once, which is why effort matters more than the exact weight on the bar.',
    takeaway: 'Choose a load you can control, then push each set close to failure.',
    refs: [5],
  },
  {
    id: 'failure',
    title: 'Train close to failure',
    short: '0–3 reps in reserve is the sweet spot.',
    body:
      'Sets stopped far from failure build less muscle. Going all the way to failure is not required and costs more fatigue. Stopping 1–2 reps short on compounds and taking isolation exercises to failure is a practical balance.',
    takeaway: 'If you could have done 5 more reps, the set barely counted.',
    refs: [2],
  },
  {
    id: 'volume',
    title: 'Weekly volume',
    short: '~10–20 hard sets per muscle per week.',
    body:
      'More weekly sets produce more growth up to a point, with diminishing returns. Around 10 hard sets per muscle per week is a solid baseline; advanced lifters may benefit from more, if they can recover.',
    takeaway: 'Count hard sets per muscle, not exercises per day. Use the volume heatmap below.',
    refs: [0],
  },
  {
    id: 'frequency',
    title: 'Frequency',
    short: 'Hit each muscle about twice a week.',
    body:
      'Training a muscle twice a week tends to beat once a week when volume is spread out, mainly because the sets are fresher and higher quality. That is why side delts and abs appear on two days in this program.',
    takeaway: 'Split big weekly volume across 2 sessions.',
    refs: [1],
  },
  {
    id: 'length',
    title: 'Train the stretch',
    short: 'Long muscle lengths are a powerful stimulus.',
    body:
      'Exercises that load a muscle in its stretched position repeatedly produce more growth: seated vs lying leg curls, overhead vs pushdown triceps work, deep vs shallow ranges. Control the bottom of every rep instead of bouncing out of it.',
    takeaway: 'Pick exercises that are hardest when the muscle is long, and never skip the bottom half.',
    refs: [3, 4, 7, 8],
  },
  {
    id: 'reps',
    title: 'Rep ranges',
    short: '5–30 reps all work when sets are hard.',
    body:
      'Heavy and light loads build similar muscle when sets go close to failure. 6–12 reps on compounds and 10–20 on isolation exercises is simply the most time-efficient and joint-friendly middle ground.',
    takeaway: 'Heavier for compounds, lighter for small muscles; effort is the common factor.',
    refs: [5],
  },
  {
    id: 'overload',
    title: 'Progressive overload',
    short: 'Do a bit more than last time.',
    body:
      'Muscles adapt to the demands you place on them, so the demand has to rise over time: more reps at the same weight, then more weight. Use double progression: when every set reaches the top of the rep range, add load.',
    takeaway: 'Log your workouts. What gets measured gets progressed.',
    refs: [0],
  },
  {
    id: 'recovery',
    title: 'Recovery & protein',
    short: 'Growth happens between sessions.',
    body:
      'Protein intake of about 1.6 g per kg of body weight per day covers most people, with up to ~2.2 g/kg as a safe upper target. Sleep 7–9 hours and eat in a small surplus to gain muscle. A deload week every 6–8 weeks clears accumulated fatigue.',
    takeaway: 'Lift, eat enough protein, sleep. Repeat.',
    refs: [6],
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
];
