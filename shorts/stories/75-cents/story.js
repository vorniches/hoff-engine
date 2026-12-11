const cuts = [
  ['bill', 6.7], ['cliff', 9.0], ['account', 8.0], ['printer', 8.7],
  ['trail', 9.0], ['bait', 9.4], ['hess', 7.6], ['receipt', 5.2],
];
let duration = 0;
const beats = cuts.map(([id, length]) => {
  const t = duration;
  duration += length;
  return { id, t, end: duration };
});
const times = Object.fromEntries(beats.map(({ id, t }) => [id, t]));
const at = (id, offset = 0) => times[id] + offset;
const PI = Math.PI;
const machine = 30;
const flat = 60;
const outside = 90;
const M = (x, y, z) => [machine + x, y, z];
const F = (x, y, z) => [flat + x, y, z];
const view = (p, l, fov) => ({ p, l, fov });
const shot = (t, from, to) => ({ t, from, to });
const place = (p, ry = 0, state) => ({ do: 'place', p, ry, set: state });
const set = (at, state, dur = .001) => ({ do: 'set', at, state, dur });

const paperIn = at('bill', .55);
const labCut = at('cliff', 3.2);
const nightCut = at('printer', 2.4);
const printStart = at('printer', 3.45);
const printStop = at('trail', 8.0);
const repeatStart = at('bait', 3.7);
const repeatStop = at('hess');
const endStart = at('receipt', .25);
const endStop = at('receipt', 3.55);
const bill = [.38, .745, -1.02];
const pageFrom = [.53, .745, -.74];
const printer = M(-2.61, .76, .01);
const printerSide = M(-1.96, 0, .04);

function printLedger(ctx, _page, w, h) {
  ctx.fillStyle = '#e5dbb5';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#8d8664';
  ctx.lineWidth = w * .008;
  for (let row = 0; row < 8; row++) {
    ctx.beginPath();
    ctx.moveTo(w * .075, h * (.29 + row * .08));
    ctx.lineTo(w * .925, h * (.29 + row * .08));
    ctx.stroke();
  }
  ctx.fillStyle = '#2c362d';
  ctx.font = 'bold ' + Math.round(w * .072) + 'px monospace';
  ctx.fillText('COMPUTER TIME', w * .075, h * .14);
  ctx.font = Math.round(w * .054) + 'px monospace';
  ctx.fillText('LAWRENCE BERKELEY LAB', w * .075, h * .225);
  ctx.fillText('ITEM         BALANCE', w * .075, h * .35);
  ctx.fillText('UNMATCHED', w * .075, h * .55);
  ctx.fillStyle = '#923526';
  ctx.font = 'bold ' + Math.round(w * .107) + 'px monospace';
  ctx.fillText('$0.75', w * .57, h * .56);
}

function printMemo(ctx, _page, w, h) {
  ctx.fillStyle = '#d8d1b3';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#473b35';
  ctx.font = 'bold ' + Math.round(w * .065) + 'px monospace';
  ctx.fillText('RESEARCH MEMORANDUM', w * .08, h * .12);
  ctx.font = Math.round(w * .06) + 'px monospace';
  ctx.fillText('STRATEGIC DEFENSE', w * .08, h * .22);
  for (let i = 0; i < 13; i++) {
    ctx.fillRect(w * .08, h * (.29 + i * .043), w * (.82 - i % 4 * .078), h * .004);
  }
}

const consoleScreens = {
  blank: { size: 16, lines: [['LBL ACCOUNTING'], ['COMPUTER TIME'], ['CHECKING ENTRIES']] },
  match: { size: 16, lines: [['LBL ACCOUNTING'], ['UNMATCHED CHARGE'], ['BALANCE   $0.75'], ['BILLING ADDRESS: NONE']] },
  memo: { size: 15, lines: [['RESEARCH MEMORANDUM'], ['STRATEGIC DEFENSE'], ['PROJECT OVERVIEW']] },
};
const printLines = [
  ['LBL CONNECTION LOG', 'bold'],
  ['SESSION OPEN'],
  ['03  BERKELEY'],
  ['07  AIR FORCE SITE'],
  ['11  DEFENSE NETWORK'],
  ['12  MILITARY HOST'],
  ['17  SESSION OPEN'],
  ['22  FILE LIST'],
  ['─── ───────────────'],
  ['09  TRANSFER'],
  ['13  LINK ACTIVE'],
  ['25  SESSION OPEN'],
];
const folds = [
  [.17, -.13], [.195, -.185], [.179, -.235], [.125, -.282],
  [.025, -.33], [-.10, -.37], [-.23, -.41], [-.43, -.45],
  [-.57, -.52], [-.70, -.65], [-.735, -.83], [-.728, -1.04],
  [-.699, -.85], [-.689, -1.03], [-.666, -.86], [-.653, -1.02],
  [-.627, -.88], [-.618, -1.00], [-.591, -.91], [-.581, -.98],
];

const printRuns = [
  [printStart, printStop, .72],
  [repeatStart, repeatStop, .87],
  [endStart, endStop, 1],
];
const printCues = printRuns.flatMap(([start, stop, printed]) => [
  set(start, { printing: 1 }),
  set(start, { printed }, stop - start),
  set(stop, { printing: 0 }),
]);
const printSounds = printRuns.flatMap(([start, stop]) => {
  const cues = [];
  for (let t = start; t < stop - .35; t += 1.22) {
    cues.push({ t, sound: 'dot-matrix-pass', at: 'printer', gain: .39 });
  }
  return cues;
});

export default {
  id: '75-cents',
  title: 'The 75-Cent Spy Hunt',
  duration,
  beats,
  sets: {
    lab: { location: 'studio', at: [0, 0] },
    machine: { location: 'machine-room', at: [machine, 0] },
    apartment: { location: 'german-flat', at: [flat, 0] },
    quad: { location: 'college-campus', at: [outside, 0] },
  },
  post: { analog: .68, grain: .025, vignette: .27 },
  looks: [
    { t: 0, light: { preset: 'late-afternoon' } },
    { t: at('cliff'), light: { preset: 'late-afternoon' } },
    { t: labCut, light: { preset: 'office-morning' } },
    { t: at('printer'), light: { preset: 'room-night', exposure: .76 } },
    { t: at('hess'), light: { preset: 'room-night', exposure: .82 } },
    { t: at('receipt'), light: { preset: 'room-night', exposure: .76 } },
  ],
  cast: {
    cliff: {
      texturedSkin: true,
      appearance: { seed: 'cliff-stoll', build: 'lean', outfit: 'workshirt', face: 'lined' },
      hair: 'ponytail', hairColor: '#603e2b', skin: '#dab99c', top: '#6e6550', bottom: '#434a4f',
    },
    hess: {
      texturedSkin: true,
      appearance: { seed: 'markus-hess', build: 'lean', outfit: 'workshirt' },
      hair: 'short', hairColor: '#3e332a', skin: '#cead93', top: '#565953', bottom: '#3a444c',
    },
  },
  props: {
    report: { kind: 'sheet', options: { width: .25, depth: .33, drawPage: printLedger } },
    pencil: { kind: 'marker', options: { color: '#b48a38' } },
    officeLamp: { kind: 'deskLamp' },
    terminal: { kind: 'crt', options: { style: 'green', screens: consoleScreens } },
    keys: { kind: 'keyboard' },
    printer: { kind: 'printer', options: { fanfold: folds, lines: printLines } },
    printerLamp: { kind: 'deskLamp' },
    fileServer: { kind: 'fileServer' },
    memo: { kind: 'sheet', options: { width: .22, depth: .29, drawPage: printMemo } },
    remote: { kind: 'crt', options: { style: 'green', screens: consoleScreens } },
    remoteKeys: { kind: 'keyboard' },
  },
  actions: {
    report: [place(pageFrom)],
    pencil: [place([.56, .748, -.89], -.34)],
    officeLamp: [place([.68, .74, -1.24], -.58, { on: 1 })],
    terminal: [place([-.29, .74, -1.25], .12, { screen: 'blank', typed: 999 }),
      set(at('account', 3.5), { screen: 'match', typed: 999 })],
    keys: [place([-.28, .74, -.86], .12)],
    printer: [place(printer, PI, { printed: .005, printing: 0 }), ...printCues],
    printerLamp: [place(M(-2.82, .76, -.27), .13, { on: 1 })],
    fileServer: [place(M(0, 0, -2.94), 0, { on: 1, busy: 1 })],
    memo: [place(M(-2.53, .763, -.80), PI / 2)],
    remote: [place(F(.33, .74, -1.19), .1, { screen: 'memo', typed: 999 })],
    remoteKeys: [place(F(.33, .74, -.81), .1)],
    cliff: [
      { do: 'place', p: [outside - 3.5, 14], ry: PI },
      { at: at('cliff'), do: 'walk', to: [outside - .7, 11], speed: 1.32 },
      { at: labCut, do: 'place', p: [1.71, .47], ry: -PI / 2 },
      { at: labCut + .15, do: 'walk', via: [[.68, .4]], to: [0, -.26], speed: .94, ry: PI, settle: .05 },
      { at: at('cliff', 6), do: 'sit', on: 'studio.chair', dur: .65 },
      { at: at('account', .2), do: 'type', on: 'keys', blend: .6 },
      { at: at('account', 5.4), do: 'pose', pose: 'sitLook', blend: .65 },
      { at: at('printer'), do: 'place', p: [machine + .08, 1.18], ry: -PI / 2 },
      { at: at('printer', .1), do: 'walk', via: [[machine - 1.03, .34]], to: [printerSide[0], printerSide[2]], speed: 1.07, ry: -PI / 2, settle: .06 },
      { at: at('printer', 2.9), do: 'reach', R: 'printer.top', blend: .5 },
      { at: printStart + .25, do: 'reach', blend: .5 },
      { at: printStart + .8, do: 'pose', pose: 'readPlan', blend: .55 },
      { at: at('bait'), do: 'place', p: [machine - 1.87, -.69], ry: -PI / 2, pose: 'readPlan' },
      { at: at('bait', .7), do: 'reach', R: 'memo.edge', blend: .48 },
      { at: at('bait', 2.7), do: 'reach', blend: .35 },
      { at: at('bait', 4), do: 'pose', pose: 'lookDown', blend: .65 },
    ],
    hess: [
      { do: 'place', seat: 'flat.chair', pose: 'sit' },
      { at: at('hess', .66), do: 'type', on: 'remoteKeys', blend: .55 },
      { at: at('hess', 3.4), do: 'pose', pose: 'sitThink', blend: .65 },
    ],
  },
  tracks: {
    report: [
      { t: paperIn, p: pageFrom, face: false },
      { t: paperIn + 1.24, p: bill, face: false, ease: 'inOut' },
    ],
    pencil: [
      { t: paperIn + 1.58, p: [.62, .748, -.89], ry: -.34, face: false },
      { t: paperIn + 2.55, p: [.54, .748, -.83], ry: -.57, face: false, ease: 'inOut' },
    ],
    memo: [
      { t: at('bait', .45), p: M(-2.34, .767, -.73), ry: PI / 2, face: false },
      { t: at('bait', 2.45), p: M(-2.58, .766, -.87), ry: PI / 2, face: false, ease: 'inOut' },
    ],
  },
  camera: [
    shot(0, view([.68, 1.63, -.57], [.40, .74, -.99], 37), view([.51, 1.24, -.82], [.41, .74, -1.04], 35)),
    shot(at('cliff'), view([outside - 4.25, 1.24, 16.5], [outside - 3.3, 1.45, 12.7], 54), view([outside - 1.81, 1.2, 13.9], [outside - .7, 1.45, 9.9], 52)),
    shot(labCut, view([2.6, 1.15, -.4], [.10, 1.25, -.36], 52), view([1.62, 1.2, .08], [.0, 1.18, -.51], 50)),
    shot(at('account'), view([.78, 1.43, .22], [-.14, 1.02, -1.04], 48), view([.34, 1.27, -.13], [-.18, 1.0, -1.05], 44)),
    shot(at('printer'), view(M(.43, .53, 1.95), M(-.96, 1.22, -.35), 58), view(M(.1, .61, 1.6), M(-1.6, 1.22, -.13), 53)),
    shot(nightCut, view(M(-2.09, 1.25, .66), M(-2.65, .93, .12), 52), view(M(-2.22, 1.09, .49), M(-2.63, .91, .13), 49)),
    shot(at('trail'), view(M(-1.89, 1.12, .73), M(-2.59, .63, .34), 52), view(M(-1.97, .35, 1.11), M(-2.60, .24, .60), 48)),
    shot(at('bait'), view(M(-1.71, 1.46, -1.44), M(-2.40, .88, -.77), 48), view(M(-2.09, 1.33, -1.29), M(-2.55, .81, -.8), 47)),
    shot(at('hess'), view(F(-1.02, 1.20, .15), F(.25, 1.06, -.79), 54), view(F(-.66, 1.15, -.17), F(.33, 1.06, -.76), 51)),
    shot(at('receipt'), view(M(-1.93, .26, 1.41), M(-2.6, .28, .63), 51), view(M(-2.13, .16, 1.22), M(-2.59, .14, .72), 52)),
  ],
  ambience: {
    quad: { beds: [{ sound: 'amb-birds', gain: .22 }], extras: [] },
    lab: { beds: [{ sound: 'amb-fluorescent', gain: .22 }], extras: [] },
    machine: { beds: [{ sound: 'amb-workstation-fans', gain: .38 }], extras: [] },
    apartment: { beds: [{ sound: 'amb-empty-office', gain: .28 }], extras: [] },
  },
  sounds: [
    { t: paperIn + .1, sound: 'paper-slide', at: 'report', gain: .36 },
    { t: paperIn + 2.34, sound: 'click', at: 'pencil', gain: .20 },
    { t: at('account', 3.51), sound: 'signal-relay', at: 'terminal', gain: .20 },
    { t: printStart - .12, sound: 'light-switch', at: 'printer', gain: .28 },
    { t: at('trail', 2.95), sound: 'paper-handling', at: 'printer', gain: .28 },
    { t: at('bait', .8), sound: 'paper-slide', at: 'memo', gain: .25 },
    { t: at('hess', .1), sound: 'dog-distant', gain: .12 },
    { t: at('receipt', 3.6), sound: 'paper-handling', at: 'printer', gain: .31 },
    ...printSounds,
  ],
};
