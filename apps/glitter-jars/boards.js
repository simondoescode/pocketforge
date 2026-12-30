// Boards that ship with the game. All are checked by sources/glitter-jars/boards.mjs.
// LEARN teaches one idea at a time.
export const LEARN = [
  ['4aaa,4a', 'Tap a jar, then tap the other to pour.'],
  ['4aaab,4bbb,4a', 'Glitter only lands on its own colour.'],
  ['4aabb,4bbaa,4', 'An empty jar takes any colour.'],
  ['4abbb,4baaa,4', 'Matching layers pour together.'],
  ['4abcc,4abac,4babc,4', 'Changed your mind? Undo is always free.'],
  ['4acbc,4bbaa,4cacb,4', 'Not sure? Hint shows the next pour.'],
  ['4abbb,4acb,4ccca,4a,4', 'When it won’t all fit, the rest stays behind.'],
  ['4caad,4adcb,4bdbb,4dacc,4,4', 'Four colours, two empty jars.'],
  ['4baab,4abbc,4cacc,4', 'Look at what’s underneath before you pour.'],
  ['4acaa,4bdcc,4dabd,4cdbb,4,4', 'Try to keep one jar empty.'],
  ['3aab,5bbba,5', 'Jars come in three sizes.'],
  ['5aab,5bba,5', 'All of a colour together is finished, even in a part-full jar.'],
  ['5cbabc,5bacac,4bbac,5,5', 'A big colour needs a big jar.'],
  ['3cab,3bda,3cdd,3bac,5,5', 'Small jars fill up fast.'],
  ['4aBbb,4bAaa,4', 'Grey glitter is a mystery until it reaches the top.'],
  ['4CBAa,4bACb,4abCc,4,4', 'Once you’ve seen it, it stays seen. Even after Undo.'],
  ['4DAab,4CdCb,4cDdb,4AABc,4,4', 'Uncover the greys early.'],
  ['5adcDb,3BBa,4dAbd,5BDCCc,5,5', 'Sizes and mysteries together.'],
  ['4ddca,4cdca,4bbeb,4eaae,4dcbe,4,4', 'Five colours. Take your time.'],
  ['3CBd,5DDeAc,5cabed,5BDaEb,4baac,5,5', 'Last one. After this, the jars never run out.']
];
// Used if dealing falls behind: one row for each wave, and the last row for every wave after it. From sources/glitter-jars/spare.mjs.
export const SPARE = [
  ['4cdad,4dacd,4abbc,4babc,4,4', '4cdcd,4acaa,4dcdb,4bbba,4,4', '4ccbb,4dcba,4adca,4badd,4,4', '4dbca,4dadc,4bbad,4accb,4,4', '4baca,4acdd,4bdda,4bccb,4,4', '4baad,4cabc,4bbdc,4acdd,4,4', '4abcd,4bbcc,4aadb,4adcd,4,4'],
  ['4edbb,4bcda,4deae,4ceca,4bdca,4,4', '4aebb,4aedb,4edcc,4acdc,4bade,4,4', '4dceb,4bdda,4eadb,4ebca,4ccae,4,4', '4bccc,4ebdd,4baec,4aedb,4adae,4,4', '4adbd,4cdae,4beba,4ccee,4bcda,4,4', '4aada,4cbdd,4bcbc,4daee,4eebc,4,4', '4cdba,4edbc,4cdec,4eaba,4abde,4,4'],
  ['4fbaa,4eeff,5efcca,5fcddc,4dbda,5abbeb,4,5', '3cff,5efcff,3cab,5daeae,5debdb,4bbcc,5,5', '3dcf,3ace,4afbc,5dedbd,4cdaf,4baef,5,4', '4cdbd,5fbaba,4fafe,5dcbef,4fcee,3dec,5,5', '4ebdf,4ecdd,3baf,4aceb,3abf,4aecd,5,5', '4fffd,3fbe,3cdb,5aaafd,5eebdc,5acaed,5,5', '5bfede,3bcf,4cabe,5afaef,4bdde,3dbc,5,5'],
  ['5abgge,4gcfb,3aca,3dga,4aebd,3cde,4cbff,4,4', '3ffd,3abf,4ecaa,3age,4egde,4cbdg,3bcb,4,4', '3ccf,3caa,4gbbe,3abd,3gaf,3dde,4cegf,5,5', '5abebe,3cgc,3gaa,4dfec,3agd,3fba,3fdf,4,4', '4ebgf,4aecg,4cgbe,3fad,3acd,3bcf,4dbde,5,4', '5gfeab,4cdbg,3cfe,5dgeaa,3gab,5dfdad,3cgb,5,5', '5bgagf,3bdf,3dce,4ffga,4gdce,4aedb,3cbb,5,5'],
  ['4GFBb,4DFGb,4aeac,4EGAc,4FcDd,4DFGa,4bcee,4,4', '4Egga,4ggCf,4DdEa,4EcBd,4afFe,4ABDc,4fbbc,4,4', '4Aedd,4ecGf,4bgbd,4bcfa,4FdEb,4GcAf,4ceGa,4,4', '4aFGd,4cefe,4fCcg,4bedg,4Bfde,4Bcaa,4Dbga,4,4', '4FCbd,4AcGd,4Efad,4BaGe,4EDBf,4bGAc,4ecFg,4,4', '4FGad,4EGCb,4DBCa,4Efgc,4DEAa,4BGef,4cdBf,4,4', '4eBCa,4aAFa,4cEGd,4GDcc,4FdFe,4bgbg,4EdBf,4,4'],
  ['3DCe,5eBFdf,4Cahb,3GCc,3Faa,3Dgg,3BGe,3HHc,5,5', '4EGHa,4eBBh,3Fdc,4bAcf,5Beccd,3DAf,4AfDb,4GgHh,5,5', '4gahg,4CHFh,4eGda,3CAb,5BHCdb,4BDeg,3DEa,4CfGf,5,5', '4BAcc,4Abbd,4ahCb,3fcf,3HDg,4fdAh,5EHGge,4Geff,5,5', '3Caf,5fAEgg,5CHadg,3ABc,4BEfa,3Bfg,4DhFh,3Hde,5,5', '4Hcdg,4gAFg,3BDg,4BHeb,4fHea,4cFDb,3aEc,4dfha,4,4', '3Hfa,3dea,5EgACd,3HDd,5HBAGg,5cEcbe,4CFec,4HfBd,5,5'],
  ['3GBf,5dfGhg,5ICHAi,3BAa,3cfa,5CIDei,5Aechd,3cId,5hDbeh,4,4', '4igBa,3FAh,5cADHi,4dBFc,5cgiEe,4Bgce,3HEe,4fADd,4aHBi,5,4', '5FaBBi,3dGf,4FFAa,3EDa,3CAd,4bHId,5iigEc,3Egh,5DhIcb,4,4', '4dgce,5baffh,3HGb,3cbi,3gAi,5EBaEc,5DFfEe,3DIb,3Ifh,5,4', '3eGg,5BfBDe,3AGb,5hEAfi,4IDce,3iFh,4Gige,3CDa,5haABc,5,5', '4cGda,5GDEEa,4HfDa,3Fgc,5BIgIh,5AbHCc,5hEAIf,5eBHgc,3BEi,5,5', '4HDBe,4gCAb,3IFg,3eGc,3HGf,3BId,5ADIih,3FEc,5ABcCi,5,4', '5BEfCd,5cdcec,5eeIif,3HDb,5HdAFc,3dGf,3Bag,4IGhe,5Fbahh,5,4'],
];
