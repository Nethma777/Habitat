// Gentle questions for a blank page. None of them ask about weight, food or how a person looks.
export const PROMPTS = [
  'What made you smile today?', 'What do you want to remember about today?', 'What felt easy today?', 'What felt heavy, and what helped a little?',
  'Who were you happy to see or hear from?', 'What did you learn today?', 'What is something small you are thankful for?', 'What would you like more of this week?',
  'What surprised you today?', 'What song fits today, and why?', 'What did you do just for yourself?', 'What are you looking forward to?',
  'What would you tell a friend who had your day?', 'What can wait until tomorrow?', 'Where did you feel most like yourself today?', 'What did you see that was beautiful?',
  'What are you proud of, even if it is small?', 'What was the best taste, smell or sound of today?', 'What question is on your mind?', 'What made you laugh?',
  'What did today teach you about yourself?', 'If today had a colour, which one would it be?', 'What do you want to let go of tonight?', 'What kindness did you give or get?',
  'What would make tomorrow a good day?', 'What place would you love to visit, and why?', 'What did you do for the first time in a while?', 'What are you curious about?',
  'What would the you of five years ago think of today?', 'What is one thing you would do again?',
];

// Each day starts with its own question, so it is not the same one every evening.
export const promptFor = (day) => PROMPTS[Math.floor(Date.parse(day) / 86_400_000) % PROMPTS.length];
export const nextPrompt = (now) => PROMPTS[(PROMPTS.indexOf(now) + 1) % PROMPTS.length];
