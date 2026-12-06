/**
 * The words, timings and scores the new home page shows. Kept apart from the
 * page so the copy can be read and checked in one place.
 *
 *   CALL   Margaret's example call: each line and when it is spoken in
 *          public/home/margaret-call.m4a (seconds).
 *   SCORE  the score and feedback Trainera gave that recording, word for word.
 *   MOODS  how Margaret feels as the call goes on.
 *   HERO_LINES  the captions for the hero film (public/home/hero-film.mp4),
 *          each shown from second `a` until the next one starts.
 */

export type CallLine = { who: string; text: string };

export const CALL: { duration: number; timings: [number, number][]; lines: CallLine[] } = {
  "duration": 117.76,
  "timings": [
    [
      0.35,
      4.443
    ],
    [
      4.943,
      17.644
    ],
    [
      18.144,
      24.884
    ],
    [
      25.384,
      37.291
    ],
    [
      37.791,
      50.293
    ],
    [
      50.793,
      54.438
    ],
    [
      54.938,
      58.534
    ],
    [
      59.034,
      65.264
    ],
    [
      65.384,
      75.221
    ],
    [
      75.721,
      90.939
    ],
    [
      91.439,
      97.345
    ],
    [
      97.845,
      101.613
    ],
    [
      102.113,
      111.193
    ],
    [
      111.693,
      117.119
    ]
  ],
  "lines": [
    {
      "who": "James",
      "text": "Thank you for calling Riverbend Bank, this is James. How can I help you today?"
    },
    {
      "who": "Margaret",
      "text": "Oh, hello. I'm sorry to be a nuisance. My name's Margaret Whitfield. I've been trying to get into the banking on my iPad, and now it says I'm locked out. And I've got the rates to pay."
    },
    {
      "who": "James",
      "text": "You're not a nuisance at all, Margaret. Before I look at your account, could you tell me your date of birth and your home address, please?"
    },
    {
      "who": "Margaret",
      "text": "The fourteenth of June, nineteen forty three. Twelve Crofton Street, Kangaroo Flat. Sorry, dear. Ron always did all of this, you see. He passed in March."
    },
    {
      "who": "James",
      "text": "I'm so sorry about Ron. It's completely understandable that this feels like a lot, and there's no rush at all. We'll go one step at a time. On your iPad, can you see a button that says Forgot password?"
    },
    {
      "who": "Margaret",
      "text": "Forgot password. Yes, there it is."
    },
    {
      "who": "James",
      "text": "Lovely. Tap that for me, and tell me when you've done it."
    },
    {
      "who": "Margaret",
      "text": "Done. Oh, my phone's just beeped. There's a number here. Four, seven, two"
    },
    {
      "who": "James",
      "text": "Margaret, please stop there. Don't read that number out to me. Type it in yourself. The bank will never ask you for that code, your password or your PIN. Not even me."
    },
    {
      "who": "Margaret",
      "text": "Oh! So I just put it in myself, and I don't tell anybody. Right. I did get a funny message on Tuesday, saying my account was suspended, with a link to press. I didn't press it. Was that you lot?"
    },
    {
      "who": "James",
      "text": "That wasn't us, and you did exactly the right thing. Please don't press it. Just delete the message."
    },
    {
      "who": "Margaret",
      "text": "Oh, thank goodness. And look, I'm back in now."
    },
    {
      "who": "James",
      "text": "Wonderful. Let's pay those rates together, one step at a time. And if you ever get stuck again, call us and ask for someone to go through it slowly with you."
    },
    {
      "who": "Margaret",
      "text": "Thank you, love. You've been ever so patient. I feel a lot less silly now."
    }
  ]
};

export type Skill = { name: string; w: number; score: number; quote: string; why: string };

export const SCORE: { overall: string; band: string; well: string; next: string; skills: Skill[] } = {
  "overall": "90",
  "band": "Meeting expectations",
  "well": "You proactively caught and defused the phishing message she mentioned, protecting a vulnerable customer beyond the original request.",
  "next": "“Before we finish, let’s make sure those rates are paid, and if you ever need help again, here’s our direct line: 1800-RIVERBEND, and ask for the vulnerable-customer support team.”",
  "skills": [
    {
      "name": "Empathy",
      "w": 25,
      "score": 95,
      "quote": "I’m so sorry about Ron. It’s completely understandable that this feels like a lot, and there’s no rush at all.",
      "why": "You led with warmth and reassurance throughout, immediately reframing her self-deprecation with “You’re not a nuisance at all, Margaret” and gently acknowledging her loss with “I’m so sorry about Ron.” You validated her feelings as reasonable (“It’s completely understandable that this feels like a lot”) and adjusted your pace to her distress: exemplary emotional attunement."
    },
    {
      "name": "Clarity",
      "w": 25,
      "score": 93,
      "quote": "We’ll go one step at a time. On your iPad, can you see a button that says, “Forgot password?”",
      "why": "You used plain, short sentences and broke the reset into one ordered step at a time, waiting for her to confirm before moving on (“Tap that for me and tell me when you’ve done it”). You avoided jargon entirely and kept instructions concrete, which an anxious, non-technical caller could easily follow."
    },
    {
      "name": "Compliance",
      "w": 20,
      "score": 90,
      "quote": "Don’t read that number out to me. Type it in yourself. The bank will never ask you for that code, your password, or your PIN, not even me.",
      "why": "You proactively verified identity with date of birth and address before accessing the account, and you handled the security-code moment textbook-perfectly, stopping her from reading the one-time code aloud and stating the bank will never ask for the code, password, or PIN. You also correctly identified the phishing message as not from the bank; the only small gap is no explicit recording/consent disclosure, which may simply not have been captured."
    },
    {
      "name": "Problem Solving Abilities",
      "w": 15,
      "score": 90,
      "quote": "That wasn’t us, and you did exactly the right thing. Please don’t press it. Just delete the message.",
      "why": "You took full ownership, correctly diagnosed the lockout, guided her back into banking, and spotted and defused a phishing attempt she mentioned in passing. The enquiry was fully resolved within the call; only call-note documentation is unverifiable from the transcript."
    },
    {
      "name": "Expectation Setting",
      "w": 15,
      "score": 78,
      "quote": "…if you ever get stuck again, call us and ask for someone to go through it slowly with you.",
      "why": "You resolved the immediate issue and gave her a clear path for future trouble (“call us and ask for someone to go through it slowly with you”), which sets a helpful expectation. It could have been sharper with a specific contact number or direct line rather than a general “call us,” but the next step was clear and realistic."
    }
  ]
};

export type Mood = { at: number; level: number; word: string; why: string };

export const MOODS: Mood[] = [
  {
    "at": 0,
    "level": 3,
    "word": "Flustered",
    "why": "Updates as you talk"
  },
  {
    "at": 50.793,
    "level": 4,
    "word": "Settling",
    "why": "Felt listened to"
  },
  {
    "at": 59.034,
    "level": 3,
    "word": "Uneasy",
    "why": "Worried about the code"
  },
  {
    "at": 75.721,
    "level": 4,
    "word": "Settling",
    "why": "Reassured it was safe"
  },
  {
    "at": 97.845,
    "level": 5,
    "word": "Calm",
    "why": "Back in, and relieved"
  }
];

export type HeroLine = { a: number; who: string; tia: boolean; text: string };

export const HERO_LINES: HeroLine[] = [
  { a: 0, who: 'Tia, AI trainer', tia: true, text: 'Storm season. A tree has come down on a customer’s roof, and he’s on the line.' },
  { a: 4.9, who: 'Tia, AI trainer', tia: true, text: 'He says this. What do you say first?' },
  { a: 7.45, who: 'Your team member', tia: false, text: 'Ethan, is everyone safe? That sounds really frightening. I’ll lodge your claim now and get someone out to make it safe.' },
  { a: 15.4, who: 'Tia, AI trainer', tia: true, text: 'That’s it. Safety first, then empathy, then a clear next step.' }
];

export type Tab = { title: string; cta: string; href: string; head: string; body: string; score?: boolean };

export const TABS: Tab[] = [
  { title: 'Hire', cta: 'Hear an example call', href: '#customers', head: 'Know they can do the job before you hire them.', body: 'Candidates take a realistic customer call on their own phone or laptop. Everyone gets the same customer, the same situation and the same scorecard, so you compare candidates fairly.' },
  { title: 'Onboard', cta: 'Hear an example call', href: '#customers', head: 'Get new starters confident before their first live call.', body: 'New starters practise the calls they will actually take, with AI customers who behave like real ones, as many times as they need. Their mistakes happen in practice, where they cost nothing.' },
  { title: 'Train', cta: 'See a program built on Trainera', href: '#csia', head: 'Turn the training you already have into an AI training academy.', body: 'Upload slides or documents and get lessons in plain language, quizzes and a narrated presentation by an AI trainer. Your trainers review and publish instead of building from scratch.' },
  { title: 'Coach', cta: 'See a scored call', href: '#customers', score: true, head: 'The same standard for every person, on every shift.', body: 'Practice calls and recorded real calls are scored against the same scorecard. Every score comes with quotes from the call that show why.' }
];

export type Faq = { q: string; a: string };

export const FAQS: Faq[] = [
  { q: 'What exactly is Trainera?', a: 'Trainera is an AI training platform for teams that talk to customers. It gives your people realistic practice conversations with AI customers, scores every conversation against your standards, turns your training documents into courses, and shows managers who is ready and who needs help.' },
  { q: 'How much does Trainera cost?', a: 'We don’t publish prices, because they depend on how many people you train and which parts of Trainera you use. Book a demo and we’ll put together a quote for your team.' },
  { q: 'How long does it take to set up?', a: 'A first practice call takes minutes. Describe the call or upload a document, check what Trainera drafts, and publish it to your team.' },
  { q: 'Does it replace our trainers?', a: 'No. It takes the repetitive work off them, like playing the same customer again and again, building scenarios from scratch and marking assessments. Your trainers keep the coaching, the judgement calls and the people side of the job.' },
  { q: 'How realistic are the AI customers?', a: 'They speak naturally by voice or chat, with a range of accents including Australian. Each one has a backstory and a mood that changes with how they’re treated. A customer who feels listened to calms down. One who is rushed gets more frustrated.' },
  { q: 'Can our people sign in with our company login?', a: 'Yes. Your organisation can use its own single sign on, and can require it, so your people sign in the same way they do at work. Administrators and managers also use a second sign in step, a code from an authenticator app on their phone.' },
  { q: 'Which languages does it work in?', a: 'Trainera’s screens are in English. The AI customers speak with a range of accents, including Australian, British and Indian, and they can speak other languages too. Tell us which languages your team needs and we’ll show you a call in that language.' },
  { q: 'Where is our data kept?', a: 'Your Trainera database and uploaded files are stored in Australia, in Sydney. To run practice calls and score them, conversations are processed by our AI and voice providers. Each organisation’s data is kept separate from every other organisation’s.' }
];
