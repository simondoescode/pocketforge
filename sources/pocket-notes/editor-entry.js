// What apps/pocket-notes/vendor/editor.mjs holds. Rebuild it with: npm install && npm run vendor
export { default as MarkdownIt } from 'markdown-it';
export { MarkdownParser, MarkdownSerializer, MarkdownSerializerState } from 'prosemirror-markdown';
export { Schema, Slice, Fragment } from 'prosemirror-model';
export { EditorState, Plugin, TextSelection } from 'prosemirror-state';
export { EditorView, Decoration, DecorationSet } from 'prosemirror-view';
export { canSplit } from 'prosemirror-transform';
export { baseKeymap, toggleMark, setBlockType, wrapIn, lift } from 'prosemirror-commands';
export { history, undo, redo, undoDepth, redoDepth } from 'prosemirror-history';
export { inputRules, InputRule, wrappingInputRule, textblockTypeInputRule } from 'prosemirror-inputrules';
export { keymap } from 'prosemirror-keymap';
export { wrapInList, splitListItem, liftListItem, sinkListItem } from 'prosemirror-schema-list';
