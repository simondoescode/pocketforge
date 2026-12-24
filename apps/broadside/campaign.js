// Broadside: the campaign. Captain Marlow against the other three commanders.
export const MISSIONS = [
  { title: 'HARBOUR DRILL', foe: 'nettle', level: 'cadet', sea: 'day',
    intro: [['marlow', 'n', 'NEW POSTING, NEW FLEET. LET\'S SEE WHAT THESE MECH SHIPS CAN DO.'],
            ['nettle', 'n', 'CAPTAIN MARLOW. I HAVE RUN 4,000 SIMULATIONS OF THIS DRILL.'],
            ['nettle', 'h', 'YOU WIN IN ONLY 12 OF THEM. SHALL WE BEGIN?']],
    outro: [['nettle', 's', 'SIMULATION 4,001... DID NOT GO TO PLAN.'], ['marlow', 'h', 'SOMETIMES YOU JUST HAVE TO TAKE THE SHOT!']] },
  { title: 'FROZEN STRAIT', foe: 'barnacle', level: 'cadet', sea: 'ice',
    intro: [['barnacle', 'h', 'HO HO! A YOUNG CAPTAIN IN MY ICY WATERS.'], ['barnacle', 'n', 'EVERY HOLE YOU PUNCH, I\'LL PATCH. MIND THAT.'], ['marlow', 'n', 'THEN I\'LL PUNCH THEM FASTER.']],
    outro: [['barnacle', 's', 'OUT OF RIVETS! WELL FOUGHT, NIPPER.'], ['marlow', 'h', 'THANKS FOR THE LESSON, OLD TIMER.']] },
  { title: 'RED SKY', foe: 'kestrel', level: 'officer', sea: 'dusk',
    intro: [['kestrel', 'n', 'SO YOU\'RE THE CAPTAIN EVERYONE\'S TALKING ABOUT.'], ['kestrel', 'h', 'MY CRIMSON FLEET WILL TURN YOUR SHIPS TO SCRAP!'], ['marlow', 'n', 'RED SKY AT NIGHT, ADMIRAL. SAILOR\'S DELIGHT.']],
    outro: [['kestrel', 's', 'RETREAT! ...THIS ISN\'T OVER, MARLOW!'], ['marlow', 'n', 'SOMETHING TELLS ME SHE\'LL BE BACK.']] },
  { title: 'SILENT RUNNING', foe: 'nettle', level: 'officer', sea: 'night',
    intro: [['nettle', 'n', 'I HAVE STUDIED YOUR TACTICS, CAPTAIN.'], ['nettle', 'h', 'MY SONAR SEES EVERYTHING IN THE DARK.'], ['marlow', 'n', 'THEN I\'D BETTER KEEP MOVING.']],
    outro: [['nettle', 's', 'THE DATA... WAS INCOMPLETE.'], ['marlow', 'h', 'YOU CAN\'T MEASURE NERVE, COMMODORE.']] },
  { title: 'THE OLD STORM', foe: 'barnacle', level: 'admiral', sea: 'storm',
    intro: [['barnacle', 'n', 'THIRTY YEARS I\'VE SAILED THIS STORM.'], ['barnacle', 'h', 'NO GOING EASY THIS TIME, CAPTAIN!'], ['marlow', 'n', 'I WOULDN\'T WANT IT ANY OTHER WAY.']],
    outro: [['barnacle', 'h', 'HA! YOU\'VE GOT THE SEA IN YOUR BLOOD.'], ['barnacle', 'n', 'KESTREL\'S WAITING FOR YOU. GIVE HER A BROADSIDE FROM ME.']] },
  { title: 'FINAL BROADSIDE', foe: 'kestrel', level: 'admiral', sea: 'night',
    intro: [['kestrel', 'n', 'NO MORE GAMES, MARLOW. MY WHOLE FLEET IS HERE.'], ['kestrel', 'h', 'TONIGHT, THE CRIMSON TIDE RISES!'], ['marlow', 'n', 'ALL HANDS... BATTLE STATIONS!']],
    outro: [['kestrel', 's', 'DEFEATED... BY A CAPTAIN?!'], ['marlow', 'h', 'BY A CREW, ADMIRAL. THAT\'S THE DIFFERENCE.'], ['marlow', 'h', 'CAMPAIGN COMPLETE! THANKS FOR PLAYING, COMMANDER.']] },
];
// Stars come from how many turns a win took: [three stars at or under, two stars at or under].
// Turns, not shots, so salvos and ship specials don't count against you.
export const PARS = [[32, 42], [32, 42], [30, 40], [30, 40], [28, 38], [28, 38]];
export const starsFor = (turns, mission) => { const [a, b] = PARS[mission] || [30, 40]; return turns <= a ? 3 : turns <= b ? 2 : 1; };
