// The band. Every tune is written out below as notes, and every instrument is worked out here, so there are no audio files.
// A tune has two sections of eight bars. The band plays them as a small arrangement (see FORM), so it takes a minute or two
// before anything repeats. The game can hush the band, soften it or hurry it along (see mood).

// ---- the tunes. A letter is a note, each - holds it for one more step, a dot is a rest, | ends a bar.
// a: the first section, end: how its last two bars go the second time, b: the second section. A bar may have two chords.
export const TUNES = {
  theme: { name: 'No Manners', bpm: 132, steps: 8, swing: 0.16, kit: 'swing', lead: ['clarinet', 'whistle'], chop: 'uke', bass: 'tuba',
    a: 'g4 c5 e5 g5- e5 c5- | a5- g5 e5- c5 . . | f5 a5 c6 a5- f5 a5- | g5--- e5- . . | d5 f5 a5 f5- d5 f5- | e5 d5 b4 g4- b4 d5- | e5 g5- e5 d#5 e5 c5- | d5- g4- g4 a4 b4-', ac: 'C C F C Dm G7 C G7',
    end: 'f5 e5 d5 a4 b4 d5 f5- | c5--- c6- . .', ec: 'Dm/G7 C',
    b: 'a5- a5 c6- a5 f5- | a5- a5 c6- a5 f#5- | g5- e5 g5- c6 g5- | g5 e5 c#5 a4- c#5 e5- | f5- d5 f5- a5 f5- | f5 a5 d6 c6- a5 f5- | g5- f5 d5- b4 d5- | g5 a5 b5 d6- b5 g5-', bc: 'F F#o C A7 Dm Dm G7 G7' },
  pier1: { name: 'Sandy Toes', bpm: 112, steps: 8, swing: 0, kit: 'calypso', lead: ['pan', 'whistle'], chop: 'uke', bass: 'bass',
    a: 'b4-- d5-- g5- | e5-- c5-- e5- | f#5- a5 f#5- d5 c5- | b4- d5- g4- . . | b4-- d5-- g5- | a5-- g5-- e5- | f#5 g5 a5- c6- a5 f#5 | g5--- . d5 g5-', ac: 'G C D7 G G C D7 G',
    end: 'f#5 a5 c6- a5 f#5 d5- | g5--- g4- . .', ec: 'D7 G',
    b: 'g5- b5- g5- e5- | g5- e5- c5--- | d5- g5- d5- b4- | c5- a4- f#4--- | e5 g5 b5- b5 g5 e5- | c6- b5 a5- g5 e5- | f#5- a5- c6- a5- | d6--- . c6 a5 f#5', bc: 'Em C G D7 Em C D7 D7' },
  pier2: { name: 'Jig on the Jetty', bpm: 116, steps: 6, swing: 0, kit: 'jig', lead: ['accordion', 'whistle'], chop: 'uke', bass: 'bass',
    a: 'a4 d5 f#5 a5- f#5 | a5 b5 a5 f#5- d5 | g5 b5 g5 d5- g5 | e5 f#5 e5 c#5- a4 | d5 f#5 d5 a5- f#5 | d6 a5 f#5 d5- f#5 | g5 f#5 g5 e5 a5 c#5 | d5-- d5- .', ac: 'D D G A D D G/A D',
    end: 'b5 a5 g5 e5 a5 c#5 | d5-- d5- .', ec: 'G/A D',
    b: 'b5- b5 f#5 b5 d6 | c#6- a5 f#5- a5 | b5- g5 d5 g5 b5 | a5-- f#5- . | g5 e5 g5 b5- g5 | a5 g5 e5 c#5- e5 | b5 a5 g5 e5 c#5 e5 | d5-- d5- .', bc: 'Bm F#m G D Em A7 G/A D' },
  bakery1: { name: 'Butter Waltz', bpm: 158, steps: 6, swing: 0, kit: 'waltz', lead: ['accordion', 'clarinet'], chop: 'pluck', bass: 'bass',
    a: 'a5--- c6- | a5- f5- c5- | d5--- g5- | bb5- a5- g5- | bb5--- d6- | bb5- g5- e5- | f5- g5- a5- | g5-----', ac: 'F F Gm C7 Gm C7 F C7',
    end: 'g5- e5- c5- | f5--- . .', ec: 'C7 F',
    b: 'f5--- d5- | e5- c#5- e5- | g5--- e5- | f5- a5- d6- | d6- bb5- f5- | c6- a5- f5- | b5--- g5- | bb5- a5- g5-', bc: 'Dm A7 A7 Dm Bb F G7 C7' },
  bakery2: { name: 'Bun Run', bpm: 138, steps: 8, swing: 0.2, kit: 'swing', lead: ['vibes', 'clarinet'], chop: 'pluck', bass: 'bass',
    a: 'd5 e5 g5 b5- g5 e5- | g#5- e5 b5- g#5 e5- | c#5 e5 g5 a5- g5 e5- | f#5- d5 a4- c5 d5- | d5 e5 g5 b5- d6 b5- | b5 a5 g#5 e5- d5 b4- | c#5 e5 a5 g5 f#5 d5 c5- | b4- d5- g5- . .', ac: 'G6 E7 A7 D7 G6 E7 A7/D7 G',
    end: 'c#5 e5 a5 g5 f#5 d5 c5- | g4- b4- g5- . .', ec: 'A7/D7 G',
    b: 'e5- e5 g5- e5 c5- | e5- e5 g5- e5 c#5- | d5 g5 b5 d6- b5 g5- | g#5 b5 d6 b5- g#5 e5- | c#6- a5 g5- e5 c#5- | e5 g5 a5 c#6- a5 g5- | f#5- a5 c6- a5 f#5- | d5 f#5 a5 c6- a5 f#5-', bc: 'C C#o G E7 A7 A7 D7 D7' },
  snow1: { name: 'Shake the Globe', bpm: 132, steps: 6, swing: 0, kit: 'soft', lead: ['bells', 'whistle'], chop: 'harp', bass: 'bass',
    a: 'f#5- a5- d6- | d6- b5- f#5- | g5- b5- d6- | c#6--- a5- | f#5- a5- d6- | f#6- d6- b5- | g5- b5- e6- | c#6- a5- g5-', ac: 'D Bm G A7 D Bm Em A7',
    end: 'e5- g5- c#6- | d6--- . .', ec: 'A7 D',
    b: 'b5--- g5- | c#6--- a5- | a5- c#6- f#6- | d6--- b5- | b5- d6- g6- | e6- c#6- a5- | f#5- a5- d6- | c#6- b5- a5-', bc: 'G A F#m Bm G A7 D A7' },
  snow2: { name: 'Sleigh Trot', bpm: 144, steps: 8, swing: 0, kit: 'sleigh', lead: ['bells', 'clarinet'], chop: 'pluck', bass: 'tuba',
    a: 'a5- a5 c6- a5 f5- | a5 bb5 c6 a5- f5 c5- | d5- f5 bb5- f5 d5- | c5- f5 a5- . . . | bb5- bb5 d6- bb5 g5- | bb5 a5 g5 e5- g5 c5- | a5 g5 f5 a5- c6 f6- | e6- c6 bb5- g5 e5-', ac: 'F F Bb F Gm C7 F C7',
    end: 'g5 a5 bb5 g5- e5 c5- | f5--- f6- . .', ec: 'C7 F',
    b: 'd6- a5 f5- a5 d6- | f6- d6 a5- f5 a5- | c6- a5 e5- a5 c6- | e6- c6 a5- e5 a5- | d6- bb5 f5- bb5 d6- | c6- a5 f5- a5 c6- | b5- g5 d5- g5 b5- | c6- bb5 g5- e5 c5-', bc: 'Dm Dm Am Am Bb F G7 C7' },
  haunt1: { name: 'Tiptoe', bpm: 112, steps: 8, swing: 0.1, kit: 'sneak', lead: ['clarinet', 'vibes'], chop: 'pluck', bass: 'bass',
    a: 'd5 . f5 . a5 . f5 . | d5 e5 f5 e5 d5 . a4 . | c#5 . e5 . g5 . e5 . | f5 e5 d5 c#5 d5 . . . | g5 . bb5 . d6 . bb5 . | a5 g#5 a5 f5 d5 . f5 . | e5 . g#5 . b5 . d6 . | c#6- a5- g5 e5 c#5 .', ac: 'Dm Dm A7 Dm Gm Dm E7 A7',
    end: 'e5 g5 bb5 a5 g5 e5 c#5 e5 | d5 . a4 . d4- . .', ec: 'A7 Dm',
    b: 'd6--- bb5- f5- | c6--- a5- f5- | bb5--- g5- d5- | a5--- e5- c#5- | d6- f6- d6- bb5- | c6- f5- a5- c6- | b5- g#5- e5- g#5- | a5--- . a4 c#5 e5', bc: 'Bb F Gm A7 Bb F E7 A7' },
  haunt2: { name: 'Ghost Tango', bpm: 118, steps: 8, swing: 0, kit: 'tango', lead: ['spook', 'accordion'], chop: 'pluck', bass: 'bass',
    a: 'a4- c5 e5--- . | f5 e5 d#5 e5--- . | b4- d5 e5--- . | g#5 f5 e5 d5--- . | d5- e5 g#5--- . | b5 a5 g#5 f5- e5 d5- | c5 e5 a5--- . . | a5 g5 f5 e5--- .', ac: 'Am Am E7 E7 E7 E7 Am Am',
    end: 'b5 a5 g#5 e5- d5 b4- | a4--- a5- . .', ec: 'E7 Am',
    b: 'f5- a5 d6--- . | c6 b5 a5 e5--- . | e5- g#5 b5--- . | a5 g#5 a5 c6--- . | d6- c6 a5- f5 d5- | e5- a5 c6- a5 e5- | d#5 f#5 a5 b5- a5 f#5- | g#5--- e5---', bc: 'Dm Am E7 Am Dm Am B7 E7' },
  moon1: { name: 'Low Gravity', bpm: 124, steps: 8, swing: 0, kit: 'bossa', lead: ['vibes', 'spook'], chop: 'pluck', bass: 'bass',
    a: 'g5----- e5- | b5--- g5- e5- | c6----- a5- | g5--- e5- c5- | a5----- f5- | d6--- b5- f5- | e5--- g5- b5- | a5--- . . g5 f5', ac: 'CM CM Am7 Am7 Dm7 G7 CM G7',
    end: 'g5- f5- d5- b4- | c5------ .', ec: 'G7 CM',
    b: 'c6- a5- e5--- | c6- ab5- f5--- | b5- g5- e5--- | c#6- a5- g5--- | a5- c6- f6--- | d6- b5- g5--- | e6- b5- g5--- | f5- g5- a5- b5-', bc: 'FM Fm Em7 A7 Dm7 G7 CM G7' },
  moon2: { name: 'Crater Disco', bpm: 124, steps: 8, swing: 0, kit: 'disco', lead: ['synth', 'spook'], chop: 'synth', bass: 'buzz',
    a: 'e5- g5 b5-- a5 g5 | b5- a5 g5-- . . | e5- g5 c6-- b5 a5 | a5- f#5 d5-- . . | e5- g5 b5-- d6 b5 | e6- d6 b5-- . . | c6 b5 g5 e5 d5 f#5 a5 f#5 | e5--- . b4 d5 e5', ac: 'Em Em C D Em Em C/D Em',
    end: 'c6 b5 g5 e5 d5 f#5 a5 f#5 | e5--- e5- . .', ec: 'C/D Em',
    b: 'd6--- b5- g5- | a5--- f#5- d5- | g5--- e5- c5- | b5--- d5- g5- | c6--- a5- e5- | b5--- g5- e5- | e6- c6- g5- e5- | d6- a5- f#5- d5-', bc: 'G D C G Am Em C D' },
  dino1: { name: 'Stone Age Stomp', bpm: 112, steps: 8, swing: 0.14, kit: 'stomp', lead: ['clarinet', 'pan'], chop: 'pluck', bass: 'tuba',
    a: 'g4- b4 d5- d5 b4- | c5- a4 f4- a4 c5- | e5- g5 e5- c5 g4- | b4- d5 g5- . . . | g5- d5 b4- d5 g5- | a5- f5 c5- f5 a5- | f#5- a5 c6- a5 f#5- | g5--- d5 b4 g4 .', ac: 'G F C G G F D7 G',
    end: 'c6 a5 f#5 d5- e5 f#5- | g5--- g4- . .', ec: 'D7 G',
    b: 'e5- g5- b5- g5- | b5- a5 g5- e5 b4- | c5- e5- g5- e5- | d5--- b4- d5- | e5- g5- b5- e6- | c#6- a5 g5- e5 c#5- | d5- f#5 a5- c6 a5- | f#5- a5- c6- a5 f#5', bc: 'Em Em C G Em A7 D7 D7' },
  dino2: { name: 'Lava Limbo', bpm: 126, steps: 8, swing: 0, kit: 'mambo', lead: ['pan', 'accordion'], chop: 'uke', bass: 'bass',
    a: 'a4- c5 e5- e5 c5 e5 | a5- g5 e5--- . | d5- g5 b5- b5 g5 d5 | b4- d5 g5--- . | f5- a5 c6- c6 a5 f5 | e5- g#5 b5- b5 g#5 e5 | c6- b5 a5- e5 c5 e5 | g#5- b5 d6- b5 g#5 e5', ac: 'Am Am G G F E7 Am E7',
    end: 'd6 b5 g#5 e5- g#5 b5- | a5--- a4- . .', ec: 'E7 Am',
    b: 'c6--- g5- e5- | b5--- g5- d5- | a5--- e5- c5- | g#5--- e5- b4- | a5- c6- f6- c6- | g5- c6- e6- c6- | d6- a5- f5- a5- | g#5- b5- d6- e6-', bc: 'C G Am E7 F C Dm E7' },
  toys1: { name: 'Toy Parade', bpm: 122, steps: 8, swing: 0, kit: 'march', lead: ['whistle', 'bells'], chop: 'pluck', bass: 'tuba',
    a: 'c5- e5 g5 c6- g5- | e5 f5 g5- e5- c5- | a5- c6 a5 f5- a5- | g5--- e5- . . | g5- b5 g5 d5- f5- | e5- g5 e5 c5- e5- | d5 e5 f#5- a5- c6- | b5- g5- a5 b5 . .', ac: 'C C F C G7 C D7 G7',
    end: 'b5 a5 g5- f5- d5- | c5--- c6- . .', ec: 'G7 C',
    b: 'f5- a5- c6- a5- | g5- e5- c5--- | d5- g5- b5- g5- | e5- g5- c6--- | a5- c6- f6- c6- | e6- c6- g5- e5- | f#5- a5- c6- d6- | b5- a5 g5 f5- d5-', bc: 'F C G7 C F C D7 G7' },
  toys2: { name: 'Rubber Ball', bpm: 118, steps: 6, swing: 0, kit: 'jig', lead: ['vibes', 'clarinet'], chop: 'uke', bass: 'bass',
    a: 'f5 a5 c6 a5- f5 | d5 f5 bb5 f5- d5 | c5 f5 a5 c6- a5 | g5-- e5- c5 | f5 a5 c6 a5- f5 | bb5 d6 bb5 f5- d5 | e5 g5 bb5 g5- e5 | f5-- f5- .', ac: 'F Bb F C7 F Bb C7 F',
    end: 'bb5 g5 e5 c5- e5 | f5-- f6- .', ec: 'C7 F',
    b: 'd6- a5 f5- a5 | c6- a5 e5- a5 | bb5- f5 d5- f5 | a5-- c6- . | g5 bb5 d6 bb5- g5 | a5 c6 f6 c6- a5 | b5 d6 b5 g5- b5 | c6-- g5 e5 c5', bc: 'Dm Am Bb F Gm F G7 C7' },
  london1: { name: 'Knees Up, Bernard', bpm: 126, steps: 8, swing: 0.16, kit: 'swing', lead: ['clarinet', 'accordion'], chop: 'uke', bass: 'tuba',
    a: 'b4- d5 g5- d5 b4- | d5 e5 g5- b5--- | c6- g5 e5- g5 c6- | b5--- g5- . . | c#5- e5 g5- e5 c#5- | d5 f#5 a5- c6--- | b5- g5- g#5- e5- | a5 g5 e5 c#5 d5- f#5-', ac: 'G G C G A7 D7 G/E7 A7/D7',
    end: 'b5- g5 e5 a5 c6 f#5 d5 | g5--- g4- . .', ec: 'G/D7 G',
    b: 'e5- g5 c6- g5 e5- | e5- g5 bb5- g5 e5- | d5- g5 b5- g5 d5- | e5 g#5 b5 d6- b5 g#5- | c6- a5 e5- a5 c6- | d6- c6 a5- f#5 d5- | b5 d6 b5 g5- b5 d6- | c6- b5 a5 f#5- d5-', bc: 'C C#o G E7 Am D7 G D7' },
  london2: { name: 'Rush Hour Ska', bpm: 138, steps: 8, swing: 0, kit: 'ska', lead: ['accordion', 'clarinet'], chop: 'uke', bass: 'bass',
    a: 'a5- a5 . c6- a5 . | e5 g5 a5- e5 . c5- | f5- f5 . a5- d6 . | c6- a5- e5- . . | a5- a5 . f5- a5 . | b5- b5 . g5- b5 . | c6 b5 a5- e5- c5- | b4- e5- g#5- b5-', ac: 'Am Am Dm Am F G Am E7',
    end: 'c6 b5 a5- g#5 b5 e5- | a5--- a4- . .', ec: 'Am/E7 Am',
    b: 'g5- e5 c6- g5 e5- | d5- g5 b5- g5 d5- | e5- a5 c6- a5 e5- | e5- g#5 b5- g#5 e5- | f5- a5 c6- f6 c6- | e6- c6 g5- c6 e6- | d6- a5 f5- a5 d6- | e6--- b5- g#5-', bc: 'C G Am E7 F C Dm E7' },
  zurich1: { name: 'Kuhnigunde’s Waltz', bpm: 150, steps: 6, swing: 0, kit: 'waltz', lead: ['accordion', 'horn'], chop: 'pluck', bass: 'tuba',
    a: 'e5- g5- c6- | g5--- e5- | d5- f5- b5- | g5--- . . | a5- c6- f6- | e6- c6- g5- | f5- d5- g5- | e5- c5- g5-', ac: 'C C G7 C F C G7 C',
    end: 'f5 d5 b4- d5- | c5--- . .', ec: 'G7 C',
    b: 'a5- f5- c6- | g5- e5- c6- | b5- g5- d6- | c6--- g5- | a5- e5- c6- | a5- f5- d6- | b5 a5 g5- f5- | d5- g5- b5-', bc: 'F C G7 C Am Dm G7 G7' },
  zurich2: { name: 'Tram Polka', bpm: 128, steps: 8, swing: 0, kit: 'march', lead: ['clarinet', 'accordion'], chop: 'pluck', bass: 'tuba',
    a: 'f#5- a5 f#5 d5- f#5- | a5- d6- a5--- | g5- a5 g5 e5- g5- | a5- c#6- a5--- | f#5- a5 f#5 d5- a5- | d6- f#6- d6--- | c#6 b5 a5 g5 e5- c#5- | d5- f#5- a5- . .', ac: 'D D A7 A7 D D A7 D',
    end: 'c#6 b5 a5 g5 e5- c#5- | d5--- d6- . .', ec: 'A7 D',
    b: 'b5- d6 b5 g5- b5- | a5- f#5 a5 d6- a5- | c#6- a5 g5 e5- g5- | f#5--- a5- d6- | g5- b5 d6 g6- d6- | f#6- d6- a5- f#5- | e5- g#5 b5 d6- b5- | c#6- b5 a5 g5- e5-', bc: 'G D A7 D G D E7 A7' },
  mall1: { name: 'Lift Music', bpm: 116, steps: 8, swing: 0, kit: 'bossa', lead: ['vibes', 'clarinet'], chop: 'pluck', bass: 'bass',
    a: 'a5--- c6- e6- | c6--- a5- f5- | bb5- a5 g5--- . | e5--- g5- bb5- | a5--- e5- c5- | f#5--- a5- c6- | bb5- g5- f5- d5- | e5--- . . g5-', ac: 'FM Dm7 Gm7 C7 FM D7 Gm7 C7',
    end: 'bb5- g5- e5- c5- | f5------ .', ec: 'C7 FM',
    b: 'd6--- bb5- a5- | g5- bb5- e6--- | c6--- g5- e5- | f#5- a5- c6--- | d6--- bb5- f5- | e5- g5- bb5- d6- | c6----- a5- | g5- e5- c5- e5-', bc: 'BbM C7 Am7 D7 Gm7 C7 FM C7' },
  mall2: { name: 'Everything Must Go', bpm: 122, steps: 8, swing: 0, kit: 'disco', lead: ['synth', 'whistle'], chop: 'synth', bass: 'buzz',
    a: 'd5 . f5 . a5- g5 f5 | a5- c6 a5-- . . | bb5 . d6 . f6- d6 bb5 | c6- g5 e5-- . . | d5 . f5 . a5- c6 d6 | f6- d6 a5-- . . | bb5- g5 d5 e5 g5 c#6- | d6--- . a5 c6 .', ac: 'Dm Dm Bb C Dm Dm Gm/A7 Dm',
    end: 'bb5- g5 d5 a5 g5 e5 c#5 | d5--- d6- . .', ec: 'Gm/A7 Dm',
    b: 'c6- a5- f5- a5- | g5- e5- c6--- | bb5- g5- d6--- | a5- f5- d5--- | d6- f6- d6- bb5- | c6- a5- f5--- | bb5- d6- g6- d6- | c#6- e6- a5- . .', bc: 'F C Gm Dm Bb F Gm A7' }
};
export const ORDER = [['pier1', 'pier2'], ['bakery1', 'bakery2'], ['snow1', 'snow2'], ['haunt1', 'haunt2'], ['moon1', 'moon2'], ['dino1', 'dino2'], ['toys1', 'toys2'], ['london1', 'london2'], ['zurich1', 'zurich2'], ['mall1', 'mall2'], ['theme', 'theme']];
// The arrangement: which section, which of the two lead players, and what else plays. in and break have no melody.
const FORM = [['in', 0], ['a', 0], ['a2', 0], ['b', 0, 'pad'], ['a2', 0, 'harm'], ['break', 0], ['a', 1], ['a2', 1, 'harm'], ['b', 1, 'pad harm'], ['a2', 0, 'harm pad']];

// ---- reading the notes
const LETTER = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 }, KIND = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], M: [0, 4, 7, 11], 6: [0, 4, 7, 9], o: [0, 3, 6, 9] };
const pitch = (l, s) => LETTER[l.toLowerCase()] + (s === '#' ? 1 : s === 'b' ? -1 : 0);
export function chord(name) { const [, l, s, k] = /^([A-G])([#b]?)(.*)$/.exec(name), r = (pitch(l, s) + 12) % 12; return { root: r, notes: KIND[k].map(n => (r + n) % 12), kind: KIND[k] }; }
function bars(text) {
  return text.split('|').map(bar => { let at = 0; const out = []; for (const m of bar.matchAll(/([a-g])([#b]?)(\d)(-*)|\./g)) { const len = m[1] ? 1 + m[4].length : 1; if (m[1]) out.push({ at, len, n: pitch(m[1], m[2]) + 12 * (+m[3] + 1) }); at += len; } out.size = at; return out; });
}
const chords = text => text.split(' ').map(c => c.split('/').map(chord));
// Every bar of a tune in playing order: { notes, chords, player, extra, part }
const scores = {};
export function score(id) {
  if (scores[id]) return scores[id]; const t = TUNES[id], A = bars(t.a), a2 = [...A.slice(0, 6), ...bars(t.end)], B = bars(t.b), ac = chords(t.ac), a2c = [...ac.slice(0, 6), ...chords(t.ec)], bc = chords(t.bc), out = [];
  for (const [part, player, extra = ''] of FORM) { const [n, c] = part === 'a' ? [A, ac] : part === 'a2' ? [a2, a2c] : part === 'b' ? [B, bc] : part === 'in' ? [[[], []], [ac[0], ac[0]]] : [[[], [], [], []], ac.slice(0, 4)]; n.forEach((notes, i) => out.push({ notes, chords: c[i], player, extra, part, i, of: n.length })); }
  return scores[id] = out;
}

// ---- the instruments. Each is worked out once, every third note, and stretched a little for the notes between.
const RATE = 24000, F = m => 440 * 2 ** ((m - 69) / 12), TAU = Math.PI * 2;
// partials: [multiple, loudness, how fast it dies away]
const struck = (len, partials, knock = 0) => m => {
  const d = new Float32Array(len * RATE), f = F(m); for (const [k, v, die] of partials) { if (f * k > RATE * 0.45) continue; const w = TAU * f * k / RATE, q = Math.exp(-die / RATE); let e = v; for (let i = 0; i < d.length; i++) { d[i] += Math.sin(w * i) * e; e *= q; } }
  if (knock) for (let i = 0; i < 360; i++) d[i] += (Math.random() * 2 - 1) * knock * (1 - i / 360) ** 2; return soften(d, 40);
};
// A plucked string: a burst of noise going round and round, a little duller each time.
const string = (len, dull, keep, body) => m => {
  const d = new Float32Array(len * RATE), P = RATE / F(m), n = Math.floor(P - dull), frac = P - dull - n, r = new Float32Array(n + 1); let s = 0; for (let i = 0; i <= n; i++) { s += ((Math.random() * 2 - 1) - s) * body; r[i] = s; }
  let mean = 0; for (const v of r) mean += v / r.length; for (let i = 0; i <= n; i++) d[i] = r[i] - mean;
  for (let i = n + 1; i < d.length; i++) { const at = j => j < 0 ? 0 : d[j], a = at(i - n) * (1 - frac) + at(i - n - 1) * frac, b = at(i - n - 1) * (1 - frac) + at(i - n - 2) * frac; d[i] = (a * (1 - dull) + b * dull) * keep; }
  return soften(d, 30);
};
// A held note: partials with a slow wobble. reeds: a second set, slightly out of tune, as in an accordion.
const held = (partials, wobble, speed, reeds = 0, breath = 0) => m => {
  const d = new Float32Array(2.6 * RATE), f = F(m), one = new Float32Array(1025); let s = 0;
  partials.forEach((v, k) => { if (v && f * (k + 1) < RATE * 0.42) for (let i = 0; i <= 1024; i++) one[i] += Math.sin(TAU * (k + 1) * i / 1024 + k * 1.3) * v; });        // one turn of the wave, read over and over
  for (const off of reeds ? [1, 1 + reeds] : [1]) { let p = off * 40 % 1; const w = f * off / RATE; for (let i = 0; i < d.length; i++) { p += w * (wobble ? 1 + wobble * Math.sin(TAU * speed * i / RATE) * Math.min(1, i / RATE / 0.3) : 1); if (p >= 1) p -= 1; const x = p * 1024, k = x | 0; d[i] += one[k] + (one[k + 1] - one[k]) * (x - k); } }
  if (breath) for (let i = 0; i < d.length; i++) { s += ((Math.random() * 2 - 1) - s) * 0.4; d[i] += s * breath; } return soften(d, 200);
};
function soften(d, up) { let top = 0; for (const v of d) top = Math.max(top, Math.abs(v)); const down = Math.min(1500, d.length >> 2); for (let i = 0; i < d.length; i++) d[i] *= 0.8 / (top || 1) * Math.min(1, i / up, (d.length - i) / down); return d; }
const PLAYERS = {                                    // [how to make it, loudness, held or struck]
  uke: [string(0.9, 0.42, 0.992, 0.7), 0.5], pluck: [string(0.7, 0.5, 0.985, 0.45), 0.62], harp: [string(1.8, 0.35, 0.997, 0.5), 0.5], bass: [string(1.2, 0.5, 0.994, 0.16), 1.0],
  pan: [struck(1.1, [[1, 1, 5], [2, 0.55, 7], [3, 0.16, 12], [4.1, 0.1, 18]], 0.08), 0.62], vibes: [struck(2, [[1, 1, 2.2], [4, 0.2, 7], [10, 0.05, 25]], 0.05), 0.62], bells: [struck(1.8, [[1, 1, 3], [2.76, 0.32, 6], [5.4, 0.14, 11], [2, 0.12, 4]], 0.04), 0.5],
  clarinet: [held([1, 0.05, 0.5, 0.05, 0.24, 0.03, 0.1], 0.004, 5, 0, 0.02), 0.42, 1], accordion: [held([1, 0.7, 0.5, 0.4, 0.24, 0.18, 0.1], 0, 5, 0.006), 1.0, 1], whistle: [held([1, 0.12, 0.05], 0.006, 5.4, 0, 0.05), 0.4, 1], spook: [held([1, 0.18, 0.06], 0.016, 5.8), 0.42, 1], horn: [held([1, 0.75, 0.42, 0.2, 0.1], 0.003, 4.6, 0, 0.03), 0.42, 1],
  pad: [held([1, 0.4, 0.22, 0.1], 0.002, 4, 0.004), 0.16, 1], tuba: [held([1, 0.7, 0.4, 0.2, 0.08], 0, 5), 0.62, 1], synth: [held([1, 0.5, 0.34, 0.25, 0.2, 0.16, 0.14], 0.002, 5, 0.005), 0.8, 1], buzz: [held([1, 0.6, 0.45, 0.3, 0.2, 0.12], 0, 5), 0.55, 1]
};
const noise = (len, die, low, high) => () => { const d = new Float32Array(len * RATE); let a = 0, b = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; a += (w - a) * high; b += (a - b) * low; d[i] = (a - b) * Math.exp(-die * i / RATE); } return soften(d, 12); };
const thump = (from, to, len, die) => () => { const d = new Float32Array(len * RATE); let p = 0; for (let i = 0; i < d.length; i++) { const t = i / RATE; p += TAU * (to + (from - to) * Math.exp(-t * 34)) / RATE; d[i] = Math.sin(p) * Math.exp(-die * t); } return soften(d, 20); };
const DRUMS = { k: [thump(150, 52, 0.3, 11), 0.75], s: [noise(0.2, 22, 0.12, 0.75), 0.36], h: [noise(0.06, 80, 0.7, 1), 0.2], o: [noise(0.22, 16, 0.7, 1), 0.17], b: [noise(0.16, 18, 0.3, 0.6), 0.2], w: [struck(0.12, [[1, 1, 60], [2.7, 0.5, 90]], 0.2), 0.34, 88], c: [thump(320, 210, 0.2, 16), 0.42], C: [thump(260, 150, 0.24, 14), 0.42], j: [struck(0.28, [[1, 1, 16], [1.34, 0.8, 18], [1.71, 0.7, 20], [2.3, 0.5, 24]], 0.3), 0.17, 105], t: [thump(230, 110, 0.3, 10), 0.42] };
// Who drums what on each step, how the chords and the bass go. Letters as in DRUMS. Bass: 1 root, 5 fifth, 3 third, 8 the root above.
const KITS = {
  swing: { drums: ['k.h.k.h.', '..s...s.', 'o.hbo.hb'], chop: '..x...x.', bass: '1...5...' }, calypso: { drums: ['k..kk..k', '..s...s.', 'hhohhhoh', 'c..C..c.'], chop: '.xx.x.xx', bass: '1..5..1.' }, jig: { drums: ['k..k..', '...s..', 'hbhhbh'], chop: '..x..x', bass: '1..5..' }, waltz: { drums: ['k.....', '..b.b.'], chop: '..x.x.', bass: '1.....' },
  soft: { drums: ['', '..h.h.', 'j.....'], chop: 'arp', bass: '1.....' }, sleigh: { drums: ['k...k...', '..s...s.', 'j.jjj.jj'], chop: '..x...x.', bass: '1...5...' }, sneak: { drums: ['k.......', 'w..w..w.', '....b...'], chop: '..x...x.', bass: '1.5.1.3.' }, tango: { drums: ['k..kk.k.', '......ss', 'b...b...'], chop: 'x..xx.x.', bass: '1..11.5.' },
  stomp: { drums: ['k...k.k.', '....s...', 'w.w...w.', '.C..c.C.'], chop: '..x...xx', bass: '1..15.1.' }, mambo: { drums: ['k..k..k.', '....s..s', 'c.Cc.C.c', 'hhhhhhhh'], chop: 'x.xx.x.x', bass: '1..5..8.' }, march: { drums: ['k...k...', '..s...ss', 'j...j...'], chop: '..x...x.', bass: '1...5...' },
  bossa: { drums: ['k..kk..k', 'w..w..w.', 'hbhbhbhb'], chop: 'x..x..x.', bass: '1..55..1' }, disco: { drums: ['k.k.k.k.', '..s...s.', '.o.o.o.o'], chop: '.x.x.x.x', bass: '1818181 8'.replace(' ', '') }, ska: { drums: ['k...k...', '..s...s.', 'h.h.h.hh'], chop: '.x.x.x.x', bass: '1.3.5.3.' }
};
const RACE = { 8: ['k.k.k.k.', '..s...s.', 'hhhhhhhh'], 6: ['k..k..', '...s..', 'hhhhhh'] };

// How loud the melody, the band behind it and the drums are, set by measuring each part of each tune (tunes.mjs mix).
const MIX = { theme: [1.27, 1.02, 0.86], pier1: [1.45, 0.70, 0.68], pier2: [1.09, 0.54, 0.70], bakery1: [0.97, 0.89, 0.96], bakery2: [0.69, 0.71, 0.84], snow1: [1.22, 0.80, 1.01], snow2: [1.13, 1.00, 0.82], haunt1: [1.51, 0.63, 0.91], haunt2: [0.93, 0.52, 0.71], moon1: [0.88, 0.60, 0.68], moon2: [1.16, 0.63, 0.69], dino1: [1.28, 0.76, 0.74], dino2: [1.19, 0.67, 0.70], toys1: [0.92, 1.02, 0.89], toys2: [0.63, 0.66, 0.69],
  london1: [1.22, 1.00, 0.88], london2: [1.05, 0.53, 0.84], zurich1: [0.98, 1.03, 0.98], zurich2: [1.22, 0.94, 0.87], mall1: [0.92, 0.60, 0.69], mall2: [1.25, 0.66, 0.69] };

// ---- playing
export class Band {
  constructor(ctx, out) {
    this.ctx = ctx; this.made = new Map(); this.todo = []; this.out = out; this.next = 0; this.bar = 0; this.step = 0; this.id = ''; this.want = 'theme'; this.fast = 1; this.up = 0; this.race = false; this.quiet = 0;
    const node = (v, to) => { const g = ctx.createGain(); g.gain.value = v; g.connect(to); return g; };
    this.lid = ctx.createBiquadFilter(); this.lid.type = 'lowpass'; this.lid.frequency.value = 11000; this.lid.Q.value = 0.3; this.level = node(1, out); this.lid.connect(this.level);
    // A little room: two short echoes that get duller.
    this.room = node(0.2, ctx.createDelay(0.5)); for (const [time, back] of [[0.083, 0.36], [0.127, 0.3]]) { const d = ctx.createDelay(0.5), f = ctx.createBiquadFilter(), g = ctx.createGain(); d.delayTime.value = time; f.type = 'lowpass'; f.frequency.value = 2600; g.gain.value = back; this.room.connect(d); d.connect(f); f.connect(g); g.connect(d); f.connect(this.lid); }
    this.node = node; this.seat();
  }
  // Each tune gets its own set of faders, so the last one can fade out while the next begins.
  seat() { const b = this.bus = this.node(1, this.lid); b.connect(this.room); const mix = MIX[this.want] || [1, 1, 1]; [this.lead, this.back, this.drum] = mix.map(v => this.node(v, b)); }
  buffer(name, m) {
    const drum = DRUMS[name], root = drum ? drum[2] || 0 : Math.round(m / 3) * 3, key = name + root; let q = this.made.get(key);
    if (!q) { const d = (drum || PLAYERS[name])[0](root); q = this.ctx.createBuffer(1, d.length, RATE); q.getChannelData(0).set(d); this.made.set(key, q); } return [q, drum ? 1 : 2 ** ((m - root) / 12)];
  }
  // Make the instruments a tune needs a few at a time, so that no frame has to wait for them.
  prepare(id) {
    const t = TUNES[id], seen = new Set(), add = (n, m) => { const r = Math.round(m / 3) * 3; if (!this.made.has(n + r) && !seen.has(n + r)) { seen.add(n + r); this.todo.push([n, m]); } };
    this.todo.length = 0; for (const b of score(id)) { for (const c of b.chords) { for (const n of this.voicing(c)) add(t.chop, n); add(t.bass, 36 + c.root); add(t.bass, 36 + (c.root + 7) % 12); } for (const n of b.notes) { add(t.lead[b.player], n.n); } }
  }
  bake(ms) { const end = performance.now() + ms; while (this.todo.length && performance.now() < end) this.buffer(...this.todo.shift()); }
  voicing(c) { return c.notes.slice(0, 4).map(n => 55 + (n - 55 % 12 + 12) % 12); }
  hit(name, m, at, len, vol, to) {
    const [b, rate] = this.buffer(name, m + this.up), p = DRUMS[name] || PLAYERS[name], s = this.ctx.createBufferSource(), g = this.ctx.createGain(), v = vol * p[1]; s.buffer = b; s.playbackRate.value = DRUMS[name] ? 1 : rate; s.connect(g); g.connect(to); s.start(at);
    if (DRUMS[name]) g.gain.value = v; else if (p[2]) { len = Math.min(len, 2.3); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(v, at + 0.025); g.gain.setValueAtTime(v, at + Math.max(0.03, len - 0.05)); g.gain.linearRampToValueAtTime(0.0001, at + len + 0.04); s.stop(at + len + 0.06); } else { const ring = Math.max(len * 1.5, 0.3); g.gain.setValueAtTime(v, at); g.gain.setValueAtTime(v, at + ring); g.gain.exponentialRampToValueAtTime(0.0001, at + ring + 0.2); s.stop(at + ring + 0.22); }
  }
  // quiet: 0 plays out, 1 hushes for a tense putt, 2 is soft behind the scores. race: more drums and faster, last: faster still.
  mood({ quiet = 0, race = false, last = false, off = false }) {
    if (off) quiet = 3;
    const t = this.ctx.currentTime; this.race = race; this.fast = last ? 1.22 : race ? 1.1 : 1; this.up = last ? 2 : 0; if (quiet === this.quiet) return; this.quiet = quiet;
    this.lid.frequency.setTargetAtTime([11000, 1500, 2200, 2200][quiet], t, 0.25); this.level.gain.setTargetAtTime([1, 0.75, 0.6, 0][quiet], t, 0.3);
  }
  play(id) { if (id !== this.want) { this.want = id; this.prepare(id); } }
  chordNow() { const b = score(this.id || this.want)[this.bar]; return b.chords[0].notes.map(n => n + this.up); }
  // Put everything in the diary up to a moment from now.
  run(until) {
    if (this.want !== this.id) { const old = this.bus, t = this.ctx.currentTime; old.gain.setTargetAtTime(0, t, 0.12); setTimeout(() => old.disconnect(), 1500); this.seat(); if (this.id) this.next = Math.max(t + 0.35, 0); this.id = this.want; this.bar = this.step = 0; }
    while (this.next < until) { const t = TUNES[this.id], s = this.stepLen(); this.beat(t, this.next, s); const w = t.swing; this.next += s * (w ? (this.step % 2 ? 1 - w : 1 + w) : 1); if (++this.step >= t.steps) { this.step = 0; if (++this.bar >= score(this.id).length) this.bar = 2; } }
  }
  stepLen() { const t = TUNES[this.id]; return (t.kit === 'jig' ? 20 : 30) / (t.bpm * this.fast); }        // a jig counts in threes
  beat(t, at, s) {
    const S = score(this.id), b = S[this.bar], i = this.step, half = b.chords.length > 1 && i >= t.steps / 2 ? 1 : 0, c = b.chords[half], K = KITS[t.kit], calm = this.quiet === 1, loud = b.part === 'in' ? 0.8 : 1;
    // melody, and a second voice under it on the nearest note of the chord
    for (const n of b.notes) if (n.at === i) {
      const who = t.lead[b.player], v = 0.92 + (i ? 0 : 0.12); this.hit(who, n.n, at, n.len * s * 0.94, v, this.lead);
      if (b.extra.includes('harm') && n.len > 1) { let m = n.n - 3; while (!c.notes.includes((m + 120) % 12)) m--; this.hit(t.lead[1 - b.player], m, at, n.len * s * 0.9, 0.5, this.lead); }
    }
    const V = this.voicing(c), chop = K.chop;
    if (chop === 'arp') { if (this.bar % 2 || i % 2 === 0) this.hit(t.chop, V[[0, 2, 1, 2, 0, 1][i % 6] % V.length] + (i % 6 === 2 ? 12 : 0), at, s * 2, 0.6, this.back); }
    else if (chop[i] === 'x') V.forEach((n, k) => this.hit(t.chop, n, at + k * 0.008, s * 0.8, 0.4 * loud * (i % 4 === 2 ? 1 : 0.85), this.back));
    if (b.part === 'break') { const run = [0, 1, 2, 3, 2, 1, 2, 3][i % 8], n = V[run % V.length] + (run >= V.length ? 24 : 12); this.hit(t.lead[1], n, at, s * 0.9, 0.5, this.lead); }
    if (b.extra.includes('pad') && (i === 0 || (i === t.steps / 2 && b.chords.length > 1))) for (const n of V) this.hit('pad', n + 12 > 76 ? n : n + 12, at, s * t.steps / b.chords.length * 0.96, 0.7, this.back);
    const go = K.bass[i], last = this.bar + 1 < S.length ? S[this.bar + 1].chords[0] : S[2].chords[0]; let r = null; if (go === '1' || (half && i === t.steps / 2)) r = c.root; else if (go === '5') r = c.root + c.kind[2]; else if (go === '3') r = c.root + c.kind[1]; else if (go === '8') r = c.root + 12;
    if (t.steps === 8 && i === 7 && b.i % 4 === 3 && t.kit !== 'disco') { r = last.root + (last.root > 5 ? -1 : 1); }          // step into the next line
    if (r !== null) { const m = 36 + r; this.hit(t.bass, m > 50 ? m - 12 : m < 38 ? m + (t.bass === 'tuba' ? 0 : 12) - (t.bass === 'tuba' ? 0 : 12) : m, at, s * (K.bass.length > 6 ? 1.7 : 2.6), 0.85, this.back); }
    // drums: a fill at the end of each part, and more of everything in a race
    if (calm && !this.race) return; const fill = b.i === b.of - 1 && b.of > 2 && i >= t.steps - 3, D = [...K.drums, ...(this.race ? RACE[t.steps] : [])];
    if (fill) this.hit(i % 2 ? 't' : 's', 0, at, 0, 0.8, this.drum); const used = new Set(); for (const row of D) { const k = row[i % row.length]; if (k && k !== '.' && !used.has(k)) { used.add(k); this.hit(k, 0, at, 0, (b.part === 'in' && k !== 'h' ? 0.6 : 1) * (i % 4 ? 0.85 : 1), this.drum); } }
  }
}
