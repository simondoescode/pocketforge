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
  ['4ccbd,4dbaa,4adab,4bccd,4,4', '4acac,4ddca,4dabd,4bbbc,4,4', '4adbc,4ccab,4dcbd,4daba,4,4', '4abcc,4bbaa,4ccbd,4dadd,4,4', '4abbc,4bdca,4bacd,4dadc,4,4', '4abbc,4cadc,4dbbd,4aacd,4,4', '4abdd,4bccb,4acdb,4dcaa,4,4'],
  ['4ecad,4bbbd,4acea,4cacd,4deeb,4,4', '4ccdd,4ebbc,4aeba,4eabd,4daec,4,4', '4beaa,4edbc,4adad,4ebec,4ccdb,4,4', '4dbda,4cdec,4ebce,4bbaa,4dcea,4,4', '4cbda,4ecde,4daba,4cbac,4ebed,4,4', '4bead,4abdc,4aaec,4dcbe,4bedc,4,4', '4ddcc,4adca,4ebee,4aeba,4bbdc,4,4'],
  ['4abdf,5ffeec,3bdd,3fec,3afd,4caab,4,5', '3ceb,5cfbdd,4cbce,4fdaa,3fce,4afba,5,5', '4ddbe,4eaaa,4afcf,3bfc,4cecd,3bfe,4,5', '3acc,4feda,5adeab,5febba,4cbbd,3cfe,5,5', '3ddc,5efcab,3abb,3adc,3fae,3fae,5,5', '4abfe,5dfccb,3dce,3eaa,5deefd,3adb,4,4', '3fde,3dea,4adba,5abcff,5ceacb,5dcecd,4,4'],
  ['4ccdc,5cgfaf,5eebgc,3eed,3aad,3geb,3bfb,4,5', '4cebg,5fbdfc,3aad,4dafe,4cfeb,3dcc,5geggf,5,5', '5edgaa,3fcb,5fgece,4fbeb,4addg,5aadbg,3bec,5,5', '5ffbfc,3deg,4fcag,5deegb,4aacf,4cddb,3dba,4,5', '4bgcg,5caecg,3ffa,4bbed,4daef,3abg,3fdf,5,5', '3fgf,3ceb,3ced,4cadg,3dee,4faab,3gfb,5,4', '4gbbg,3dce,4adaf,3dcg,4cgdc,5aaeff,5cbabe,4,4'],
  ['4gdcb,4ADEe,4dbbf,4CGAg,4fcee,4aCdg,4fFBa,4,4', '4baef,4DGab,4fccg,4BdCg,4efeb,4Gcea,4adDf,4,4', '4AGcb,4eABd,4GCff,4BCda,4AbEd,4GCFf,4edEg,4,4', '4aDAe,4Fdbb,4bAEf,4GCEc,4cdgf,4aGCe,4Dgbf,4,4', '4gcBb,4FEcg,4cAGg,4FDDd,4caDf,4EBAe,4fAEb,4,4', '4CDbe,4CACb,4FEDa,4efgg,4AAGe,4dCbd,4fFgb,4,4', '4acdd,4CBed,4EAEc,4FFbb,4ffac,4DaGe,4ggGb,4,4'],
  ['5fdBHc,5AEBGf,4Edee,3cch,4fhDg,5gdgfg,4cAAb,4BDBa,5,5', '3cfa,5Gghab,4DHba,5GEdac,4fEca,3fbb,5GcHBf,3dge,5,4', '4gadd,3hBc,3BFb,3Gae,3ehd,3fEc,5GcHhh,3dFa,4,5', '4FDCe,3Cdh,4DAEf,5FHBAg,5dfAhd,3GBc,5EhABa,3CGc,5,5', '3EBf,3dFb,4HhAc,3EBe,4BaGd,4faGg,3adc,4CHgc,5,5', '5CCGcf,5FADgf,4FBAb,3hhg,3Hca,5cFEed,3bge,5EeDDd,5,5', '3Gda,5hecDb,4AAbf,4BdHd,3cEc,5bGHAa,3bGg,4CfEf,5,5'],
  ['5HdbGc,3BFi,5DcGAi,3EIh,4iGDb,3Hie,3ffa,3EFf,3acg,5,5', '3HIf,3CGe,3dIa,3abh,4EHii,3HDb,3CEa,5Fbddd,4CGFg,5,5', '3HIe,3gGa,5gdaBg,4BHEd,3fBd,3Bcf,3CAf,3iHc,5HBIEh,5,4', '3ECe,4aBGc,3DIg,4aAbc,3Dih,5DbEff,3Fci,4gDHi,5fbhfi,5,5', '4BIdf,3DCi,4GAhd,5IbHid,5bAGae,3fFg,3CEb,4aCdb,3gEh,5,5', '3aDb,4BCHg,4afEc,4IGCi,5dHagc,3Bfc,5aFdHb,5aFIdh,5iiEEf,5,4', '4gehd,3DAa,3GFg,4BFEh,4cCHf,4cIbb,3adc,4eAhi,4FEid,4,5', '3ibe,3gAe,5dFEcc,3AEa,3BDe,5cIcgh,3CFf,3Bad,5hHAig,5,5'],
];

// One short board for each twist that arrives after wave 8.
export const LESSONS = {
  '=': ['4aacb,4adbb,4bcca,4cddd,4,4=c', 'The labelled jar only takes the colour on its label.'],
  '!': ['4!abbdd,4ddab,4caab,4accc,4,4', 'The lid lifts once the colour on it is finished.'],
  '~': ['4bbdd,4~aacd,4aadc,4cbbc,4~,4', 'A funnel lets one layer through at a time.'],
};
