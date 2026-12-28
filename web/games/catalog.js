import y from './g/dadu.js'; import z from './g/tiga.js'; import a from './g/arena.js'; import b from './g/tebak.js'; import c from './g/bertahan.js'; import d from './g/bareng.js'; import e from './g/santai.js'; import f from './g/piksel.js';
export const GAMES = [...y, ...z, ...f, ...a, ...b, ...c, ...d, ...e];
export const byId = (id) => GAMES.find((g) => g.id === id);
