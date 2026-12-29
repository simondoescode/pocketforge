// Every sentence that is spoken outside the games. The voice recording is made from these and from each game's lines().
export const MOVES = ['Can you hop like a frog?', 'Can you stand on one leg like a flamingo?', 'Can you stretch up tall like a giraffe?', 'Can you tiptoe like a mouse?', 'Can you stomp like an elephant?', 'Can you flap your arms like a bird?', 'Can you spin around, then stand very still?', 'Can you walk backwards, slowly?'];
export const HELLO = 'Hello! Welcome to Frog School. What shall we play?', WHAT = 'What shall we play?', AWAY = 'Tap again to go home.', DONE = ['You did it! Well done.', 'All finished! You worked so hard.', 'Hooray! You kept on trying.'];
export const SLEEPY = 'I\'m sleepy now. Time to put the screen away and play something else. See you soon!', TALK = 'Something to talk about.', WIGGLE = 'Now let\'s get moving!';
export const base = names => [...MOVES, HELLO, WHAT, AWAY, ...DONE, SLEEPY, TALK, WIGGLE, ...names.map(n => `${n}!`)];
