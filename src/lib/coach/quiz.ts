export type QuizQuestion = {
  id: string;
  prompt: string;
  options: string[];
  answer: string;
  explanation: string;
};

export const QUIZ: QuizQuestion[] = [
  {
    id: "bat-speed",
    prompt: "In Statcast bat tracking, which bat speed is the fast-swing (elite teaching) threshold?",
    options: ["Over 65 mph", "Over 70 mph", "Over 75 mph", "Over 85 mph"],
    answer: "Over 75 mph",
    explanation:
      "Statcast calls a swing at 75 mph or faster a fast swing. A teaching average sits about 71–74 mph. Under 70 is below that average. It is a band for training, not a verdict that a hitter is finished.",
  },
  {
    id: "pop",
    prompt: "What pop time to second base is the elite teaching band for a catcher?",
    options: ["Under 2.10 s", "Under 2.00 s", "Under 1.90 s", "Under 1.75 s"],
    answer: "Under 1.90 s",
    explanation:
      "Under 1.90 seconds to second is the elite teaching band. Ordinary is about 2.00 seconds. A lot of that time is the exchange and the feet, not raw arm strength.",
  },
  {
    id: "ivb",
    prompt: "A four-seam fastball with clear 'ride' is often taught at what induced vertical break — and what is the catch?",
    options: [
      "Over 12 inches, for every slot",
      "Over 15 inches, and arm angle does not matter",
      "Over 18 inches, and only as a high-slot idea",
      "Over 25 inches, or the pitch is flat",
    ],
    answer: "Over 18 inches, and only as a high-slot idea",
    explanation:
      "Over 18 inches of induced vertical break is a high-ride teaching band. It belongs to higher slots. A lower arm angle will not live there, and telling that pitcher to 'throw up' is a bad cue.",
  },
  {
    id: "barrel",
    prompt: "Which statement separates a barrel from sweet-spot?",
    options: [
      "A barrel is any batted ball with launch angle from 8° to 32°",
      "Sweet-spot is launch angle about 8°–32°. A barrel also needs at least 98 mph exit velocity, and the launch window starts narrow near that speed",
      "A barrel only counts over 110 mph, at any angle",
      "Sweet-spot requires exit velocity over 98 mph",
    ],
    answer:
      "Sweet-spot is launch angle about 8°–32°. A barrel also needs at least 98 mph exit velocity, and the launch window starts narrow near that speed",
    explanation:
      "Sweet-spot is a launch-angle bucket, about 8° to 32°, with no speed requirement. A barrel starts at 98 mph. Near 98 the launch window is tight, around the high 20s, and it opens as exit velocity climbs. The old quiz called 8°–32° a barrel. That was the sweet-spot window.",
  },
  {
    id: "bolt",
    prompt: "What sprint speed makes a run count as a Statcast bolt?",
    options: ["Over 27.0 ft/s", "Over 28.5 ft/s", "Over 30.0 ft/s", "Over 32.0 ft/s"],
    answer: "Over 30.0 ft/s",
    explanation:
      "A bolt is a run at 30.0 ft/s or faster. A teaching average for sprint speed is about 27.0 ft/s. You train the start. You do not train the word bolt.",
  },
  {
    id: "chase",
    prompt: "Which chase rate (O-Swing%) is the elite discipline teaching band?",
    options: ["Under 40%", "Under 35%", "Under 25%", "Under 10%"],
    answer: "Under 25%",
    explanation:
      "Under 25% chase is the elite teaching band. Big-league chase often sits in the high 20s. The station for a high chase rate is taking balls, not a heavier medicine ball.",
  },
  {
    id: "medball",
    prompt: "A hitter chases 36% and has ordinary bat speed. What is the right main station?",
    options: [
      "Rotational medicine-ball throws for power",
      "A heavier bat until they are tired",
      "Called balls and strikes — no medicine ball as the main work",
      "More uppercut so the chase becomes a homer",
    ],
    answer: "Called balls and strikes — no medicine ball as the main work",
    explanation:
      "Chase is a decision leak. Power work makes a bad decision louder. Call ball or strike before you swing. Score the takes.",
  },
  {
    id: "length",
    prompt: "Swing length under 7 feet was called compact and elite in the old notes. What should a coach do with that?",
    options: [
      "Always shorten every swing under 7 feet",
      "Treat length as a fit: long and fast and squared-up can be fine; short and slow is not elite",
      "Ignore bat speed if the swing is short",
      "Add length every week no matter the contact",
    ],
    answer: "Treat length as a fit: long and fast and squared-up can be fine; short and slow is not elite",
    explanation:
      "Swing length is how far the bat head travels. Short is not a moral good. Cut a long slow swing. Do not cut a long fast one that squares the ball up.",
  },
  {
    id: "exchange",
    prompt: "Pop time to second is slow. What do you train first?",
    options: [
      "Max-distance long toss",
      "A heavier medicine ball",
      "Exchange and feet, then easy throws",
      "Sprint poles",
    ],
    answer: "Exchange and feet, then easy throws",
    explanation:
      "A large share of pop time is the jump and the glove-to-hand exchange. Arm strength on a late exchange just adds an injured arm.",
  },
];

export function quizAt(index: number): QuizQuestion {
  const safe = ((index % QUIZ.length) + QUIZ.length) % QUIZ.length;
  return QUIZ[safe];
}
