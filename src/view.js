/* What is on screen right now, shared by the engine, the hub and the deck.
   mode: "hub" or "deck"; cur: the open deck; idx: the current slide; heroVis: the hub element
   the 3D core sits in; mx, my: the pointer, from -1 to 1 (hub parallax). */
export const view = { mode: 'hub', cur: null, idx: 0, heroVis: null, mx: 0, my: 0, editId: null, openEditor: null, closeEditor: null, user: false, from: 'hub' };
/* user: the deck being presented is one of your own (not a built-in one). from: where Esc and the
   back button return to after presenting: 'hub', or 'edit:<deck id>' when started from the editor. */
/* mode can also be "editor"; editId is the deck being edited. editor.js fills in openEditor and
   closeEditor, so the router (deck.js) can open it without importing the editor. */
