import { bindGamePageFullscreen, mountGamePage } from './vendor/games-chest-ui/game-page.js?v=1.52.0-morris.2-14d0f1d97e13';
import { mountGameHeader } from './vendor/games-chest-ui/game-header.js?v=1.52.0-morris.2-14d0f1d97e13';
import { bindSettingsInfo, mountSettingsDialog, mountSettingsRadio } from './vendor/games-chest-ui/shared-settings.js?v=1.52.0-morris.2-14d0f1d97e13';
import {
  createUndoHistory,
  renderUndoButtons,
  undoRedoText,
} from './vendor/games-chest-ui/shared-undo-redo.js?v=1.52.0-morris.2-14d0f1d97e13';
import { createAvatarEditor } from './vendor/games-chest-ui/shared-player-editor.js?v=1.52.0-morris.2-14d0f1d97e13';
import { mountHistoryOrder, mountHistoryPanel } from './vendor/games-chest-ui/history-panel.js?v=1.52.0-morris.2-14d0f1d97e13';
import { boards } from './boards.js?v=0.7.2';
import { exampleMove } from './examples.js?v=0.7.2';
import { actions, phase } from './engine.js?v=0.7.2';
import { levels, choose } from './computer.js?v=0.7.2';
import { restore, replay, record, restart, human, key, achievements, merge, schema, colourChoices } from './session.js?v=0.7.2';
import { finishAction, submitPending, acknowledge, visibleRewards, portablePreferences } from './coins.js?v=0.7.2';
import { mountBoard, diagram } from './view.js?v=0.7.2';
import { copy } from './strings.js?v=0.7.2';

const $ = (id) => document.getElementById(id);
const root = document.documentElement,
  page = $('game-page'),
  toolbar = $('toolbar'),
  reset = $('new-game-dialog');
const gallery = GamesChestThemeGallery,
  catalog = gallery.catalogue;
const backupSchema = schema(Object.keys(copy));
const buttons = { undo: $('undo'), redo: $('redo') };
let data,
  failed = false,
  raw,
  selected = 0,
  fullscreen = false,
  worker,
  delay,
  blocked = false;
try {
  raw = localStorage.getItem(key);
  data = restore(raw);
} catch {
  data = restore(null);
  blocked = failed = true;
}
let game = replay(data.match);
let purchasedSky = false;
const rewardsForDisplay = () => visibleRewards(data, purchasedSky);
const prefs = () => data.preferences;
const t = () => copy[prefs().language];
const person = () => human(data.match.options);
const partway = () => data.match.started && !game.state.result;
const savedResult = () => Object.hasOwn(data.results, data.match.id);
const create = (tag, text) => {
  const el = document.createElement(tag);
  el.textContent = text;
  return el;
};
const language = () => prefs().language;

mountGamePage(page, {
  header: $('game-header'),
  progress: $('my-progress'),
  toolbar,
  board: $('board'),
  main: page.querySelector('main'),
  footer: page.querySelector('footer'),
});
const header = mountGameHeader($('game-header'), {
  brand: $('brand'),
  language: $('language'),
  theme: $('theme'),
  contrast: $('contrast'),
  textSize: $('text-size'),
});
const progress = GamesChestProgressOverview.mount({
  trigger: $('my-progress'),
  dialog: $('progress'),
  metricsList: $('progress-metrics'),
});
const help = GamesChestHelpDialog.mount($('help-dialog'), {
  opener: $('help'),
  restoreFocus: () => GamesChestToolbar.focus($('help')),
});
function mountPiecePreference(host) {
  const radio = mountSettingsRadio(host, {
    id: 'colour',
    values: colourChoices,
    onChange: colour => change({ next: { ...prefs().next, colour } }),
  });
  const row = create('div', '');
  row.className = 'setting-row';
  row.dataset.gcInfoFor = 'colour-help';
  $('colour-label').classList.add('setting-name');
  row.append(host.querySelector('.setting-caption'));
  const note = create('p', '');
  note.id = 'colour-help';
  note.className = 'setting-description';
  note.dataset.copy = 'colourHelp';
  note.hidden = true;
  host.prepend(row);
  host.append(note);
  for (const input of host.querySelectorAll('input')) {
    input.after(pieceChip(input.value === 'random' ? 'random' : human({ colour: input.value })));
  }
  return radio;
}
const piecePreference = mountPiecePreference($('colour'));
const settings = mountSettingsDialog($('settings'), {
  opener: $('settings-button'),
  sharedWindow: true,
  restoreFocus: () => GamesChestToolbar.focus($('settings-button')),
  backupScope: (lang) => copy[lang].backup,
  undoRedo: {
    read: () => prefs().undoRedo,
    write: (undoRedo) => change({ undoRedo }),
    description: (lang) => undoRedoText('helpUndo', lang),
  },
});
const editLabels = {
  Zamknij: 'close',
  Anuluj: 'cancel',
  Zapisz: 'save',
  'Nie udało się zapisać ustawień.': 'storage',
};
const defaultName = (i) => (i ? t().cpu : t().you);
const name = (i) => prefs().names[i] || defaultName(i);
const editor = createAvatarEditor({
  storageKey: 'morris-avatars',
  language,
  defaultPortraits: true,
  playerName: name,
  translate: (k) => t()[editLabels[k]] || k,
  getName: (i) => prefs().names[i],
  defaultName,
  saveName(i, value) {
    const names = prefs().names.slice();
    names[i] = value.trim();
    return change({ names });
  },
  onSave: () => render(),
});
const level = GamesChestLevelSlider.mount($('level'), { id: 'difficulty' });
const speed = GamesChestLevelSlider.mount($('speed'), { id: 'computer-speed' });
const choices = (keys) => keys.map((value) => ({ value, label: t()[value] }));
speed.input.onchange = () => change({ speed: speed.value });
const order = mountHistoryOrder($('order'), { list: $('log'), onChange: paintHistory });
mountHistoryPanel($('history'), { layout: $('board') });
const draw = mountBoard($('points'), select, (from, to) => select(to, from));
const openNew = GamesChestNewGameDialog.mount(reset, { sharedWindow: true });
const updateNew = GamesChestNewGame.mount($('new-game-controls'), {
  startId: 'new-game',
  dialog: reset,
  optionsId: 'new-options',
  onOptions: (opener) => openOptions(opener, true),
  onStart: (opener) => {
    if (partway()) openOptions(opener, false);
    else begin(prefs().next);
  },
});
const refreshToolbar = GamesChestToolbar.mount(toolbar);
const updateTheme = gallery.mountTrigger($('theme'), {
  dialog: $('themes'),
  open: () => {
    const entries = catalog.standardIds.map((id) => ({ id, label: catalog.name(id, language()) }));
    for (const [i, r] of rewardsForDisplay().entries())
      entries.push({
        ...r,
        label: catalog.name(r.id, language()),
        reward: { ...r, description: goalText(i) },
      });
    gallery.open($('themes'), {
      trigger: $('theme'),
      current: prefs().theme,
      entries,
      choose: (theme) => change({ theme }),
      preview: (entry) => {
        const sample = gallery.scene({
          theme: entry.id,
          image: catalog.pictures[entry.id],
          layout: 'morris',
          items: [],
        });
        sample.classList.add('gc-theme-preview-scene');
        const b = boards[game.state.variant];
        const mill = b.mills[0];
        sample.append(diagram(b, mill, b.ids.filter((i) => !mill.includes(i)).slice(-2)));
        return sample;
      },
    });
  },
});

function stop() {
  clearTimeout(delay);
  worker?.terminate();
  worker = null;
}
function think() {
  stop();
  const s = game.state;
  if (s.result || s.turn === person() || reset.open || document.querySelector('dialog[open]')) return;
  delay = setTimeout(() => {
    if (document.querySelector('dialog[open]')) return;
    // Keep a short local search available if a browser blocks module workers.
    const fallback = () => {
      if (s === game.state && !document.querySelector('dialog[open]'))
        commit(choose(s, data.match.options.level, { ms: 65 }));
    };
    try {
      worker = new Worker('./worker.js?v=0.7.2', { type: 'module' });
    } catch {
      return fallback();
    }
    worker.onerror = (event) => {
      event.preventDefault();
      worker?.terminate();
      fallback();
    };
    worker.onmessage = (e) => {
      if (s === game.state && !document.querySelector('dialog[open]')) commit(e.data);
    };
    worker.postMessage({ state: s, level: data.match.options.level });
  }, { slow: 1050, normal: 480, fast: 100 }[prefs().speed]);
}
document.addEventListener('close', () => setTimeout(think, 0), true);
function persist(next) {
  const unlocked = achievements(next)
    .filter((r) => r.available)
    .map((r) => r.id);
  next = { ...next, unlocked };
  try {
    if (blocked || raw !== localStorage.getItem(key)) throw Error('Save changed');
    const json = JSON.stringify(next);
    localStorage.setItem(key, json);
    raw = json;
    failed = false;
  } catch {
    failed = true;
    $('save-note').textContent = t().storage;
    settings.showSaveResult(false, { scroll: false });
    return false;
  }
  data = next;
  return true;
}
function change(values) {
  const ok = persist({ ...data, preferences: { ...prefs(), ...values } });
  render();
  return ok;
}
function updateMatch(m, animate = false, live = false) {
  const next = replay(m);
  const wasRecorded = savedResult();
  const updated = { ...data, match: m };
  if (!persist(live ? finishAction(updated, next) : updated)) return;
  if (live && !wasRecorded && next.state.result) submitPending(data, GamesChestCoins);
  selected = 0;
  game = next;
  paint(animate);
  GameVictory(
    Boolean(
      !wasRecorded &&
        game.state.result?.winner === person() &&
        prefs().motion &&
        !matchMedia('(prefers-reduced-motion: reduce)').matches,
    ),
    t().playerWin,
    $('points'),
  );
  think();
}
function commit(action, animate = true) {
  const m = data.match,
    history = createUndoHistory(m.history);
  if (game.state.turn === person()) history.remember({ log: m.log });
  updateMatch({ ...m, started: true, log: [...m.log, action], history: history.save() }, animate, true);
}
for (const [id, button] of Object.entries(buttons))
  button.onclick = () => {
    const m = data.match,
      history = createUndoHistory(m.history);
    const checkpoint = history[id]({ log: m.log });
    if (checkpoint) updateMatch({ ...m, ...checkpoint, history: history.save() });
  };
function select(i, draggedFrom) {
  if (game.state.turn !== person() || game.state.result) return;
  if (!i) {
    selected = 0;
    paint();
    return;
  }
  const possible = [...actions(game.state)];
  const action = possible.find((a) => a.to === i && a.from === (draggedFrom ?? selected));
  if (action) commit(action, draggedFrom === undefined);
  else if (draggedFrom === undefined && possible.some((a) => a.from === i)) {
    selected = i === selected ? 0 : i;
    paint();
  }
}
function pieceChip(side) {
  const chip = create('span', '');
  chip.className = 'chip';
  chip.dataset.p = side;
  chip.setAttribute('aria-hidden', 'true');
  return chip;
}
function group(id, label, keys) {
  const field = create('fieldset', ''),
    legend = create('legend', '');
  const info = create('div', '');
  info.append(create('span', label));
  info.dataset.gcInfoFor = id + '-help';
  legend.append(info);
  const note = create('p', t()[id + 'Help'] || t().rules);
  note.id = id + '-help';
  note.hidden = true;
  note.className = 'setting-description';
  const wrap = create('div', '');
  wrap.className = 'choices';
  for (const k of keys) {
    const option = create('label', ''),
      input = document.createElement('input');
    input.type = 'radio';
    input.name = id;
    input.value = k;
    input.checked = prefs().next[id] === k;
    if (id === 'variant') {
      const tile = create('span', '');
      tile.className = 'gc-new-game-dialog__option';
      const b = boards[k];
      const count = create('small', t().perSide + ' · ' + b.pieces);
      count.setAttribute('data-gc-option-status', '');
      tile.append(diagram(b), create('b', t()[k]), count);
      const explain = () => {
        note.textContent = t().variantHelp + ' ' + t()[k + 'Rules'];
      };
      if (input.checked) explain();
      input.onchange = explain;
      input.onfocus = () => {
        if (input.matches(':focus-visible')) tile.scrollIntoView({ block: 'nearest' });
      };
      option.append(input, tile);
    } else {
      option.className = 'gc-new-game-dialog__option';
      option.append(input, t()[k]);
    }
    wrap.append(option);
  }
  field.append(legend, note, wrap);
  $(id).replaceChildren(field);
}
function openOptions(opener, options) {
  stop();
  $('options-body').hidden = !options;
  $('start-error').hidden = true;
  $('reset-warning').hidden = !partway();
  $('reset-warning').textContent = savedResult() ? t().restartRecorded : t().restartLoss;
  group('variant', t().variant, Object.keys(boards));
  group('starter', t().starterRule, ['random', 'you', 'cpu']);
  level.set({
    levels: choices(levels),
    label: t().difficulty,
    value: prefs().next.level,
    help: t().difficultyHelp || t().mediumInfo,
    helpLabel: t().info,
  });
  bindSettingsInfo(reset);
  openNew({ opener });
}
function begin(options) {
  if (!persist(restart(data, game, options))) {
    $('start-error').hidden = false;
    return;
  }
  stop();
  if (reset.open) reset.close();
  game = replay(data.match);
  selected = 0;
  GameVictory(false);
  render();
  think();
}
reset.querySelector('form').onsubmit = (e) => {
  e.preventDefault();
  begin(
    $('options-body').hidden
      ? prefs().next
      : { ...Object.fromEntries(new FormData(e.target)), level: level.value },
  );
};
function paintHistory() {
  const { moves } = game;
  order.update(moves.length, language());
  $('log').replaceChildren(
    ...moves.map((_, offset) => {
      const i = order.index(offset),
        m = moves[i];
      const row = create('li', m.p === 1 ? t().white : t().black);
      row.value = i + 1;
      row.dataset.gcHistoryAnchor = String(i + 1);
      row.append(' ', create('bdi', (m.from ? m.from + ' → ' : '') + m.to));
      for (const line of m.mills) row.append(' · ' + t().mill + ' ', create('bdi', line.join('–')));
      for (const id of m.taken) row.append(' × ' + id);
      if (i === moves.length - 1) row.setAttribute('aria-current', 'step');
      return row;
    }),
  );
  $('history-title').disabled = !moves.length;
  $('history').querySelector('[data-gc-history-close]').setAttribute('aria-label', t().close);
}
function goalText(i) {
  return [t().win, t().double, t().blockedWin, t().flyWin, t().mastered, t().mastered][i];
}
function paintProgress() {
  const results = Object.values(data.results),
    rewards = rewardsForDisplay();
  const next = rewards.find((r) => !r.available);
  const wins = results.filter((r) => r.outcome === 'win').length;
  function stats(list) {
    const counts = ['win', 'loss', 'draw'].map((o) => list.filter((r) => r.outcome === o).length);
    return counts.join(' / ') + ' · ' + Math.round((100 * counts[0]) / (list.length || 1)) + '%';
  }
  progress({
    language: language(),
    primary: { kind: 'wins', count: wins },
    rewards: {
      total: rewards.length,
      unlocked: rewards.filter((r) => r.available).length,
      next: next && { ...next, name: catalog.name(next.id), detail: goalText(rewards.indexOf(next)) },
    },
    metrics: () => [
      [t().played, results.length],
      [t().rewardFinished, results.filter((r) => r.reason !== 'replaced').length],
      [[t().levelWins, t().levelLosses, t().levelDraws].join(' / '), stats(results)],
      ...levels.map((level) => [t()[level], stats(results.filter((r) => r.level === level))]),
      ...Object.keys(boards).flatMap((id) => {
        const list = results.filter((r) => r.variant === id);
        return [
          [t()[id], stats(list)],
          ...levels
            .filter((l) => list.some((r) => r.level === l))
            .map((l) => ['↳ ' + t()[l], stats(list.filter((r) => r.level === l))]),
        ];
      }),
    ],
  });
}
function paint(animate = false) {
  const { state: s } = game,
    p = person(),
    txt = t();
  draw(s, selected, p, prefs(), txt, game.lastComputer, animate);
  const result = s.result;
  const message = result
    ? [!result.winner ? txt.draw : result.winner === p ? txt.playerWin : txt.computerWin, txt[result.reason]]
    : [s.turn === p ? txt.you : txt.cpu, selected ? txt.target : txt[phase(s)], s.pending || ''];
  $('instructions').textContent = message.filter(Boolean).join(' · ');
  $('statusbar').toggleAttribute('data-take', !!s.pending);
  document.querySelectorAll('.seat').forEach((el, i) => {
    const side = i ? 3 - p : p;
    const colour = side === 1 ? txt.white : txt.black;
    const chip = pieceChip(side);
    if (side === p && s.turn === p && phase(s) === 'place') chip.setAttribute('data-reserve', '');
    const counts = create('small', ''),
      total = s.reserve[side] + s.count[side];
    counts.append(chip, txt.reserve + ' ' + s.reserve[side] + ' · ' + txt.left + ' ' + total);
    counts.title = [colour, txt.reserve + ' ' + s.reserve[side], txt.left + ' ' + total].join(' · ');
    counts.setAttribute('aria-label', counts.title);
    el.toggleAttribute('data-active', !result && s.turn === side);
    el.replaceChildren(editor.thumbnail(i), create('b', name(i)), counts);
  });
  const history = createUndoHistory(data.match.history);
  renderUndoButtons(buttons, history, prefs().undoRedo);
  updateNew({ label: txt.newGame, optionsLabel: txt.newGameOptions, confirmStart: partway() });
  paintHistory();
  paintProgress();
  refreshToolbar();
}
function render() {
  const lang = language(),
    txt = t(),
    p = prefs();
  root.lang = lang;
  root.dir = lang === 'ar' ? 'rtl' : 'ltr';
  document.title = txt.title;
  document.querySelector('link[rel=manifest]').href = 'manifest-' + lang + '.webmanifest';
  document.querySelector('meta[name=apple-mobile-web-app-title]').content = txt.title;
  document.querySelector('meta[name=description]').content = txt.rules;
  root.dataset.theme = p.contrast ? 'contrast' : p.theme;
  root.dataset.gcPalette = p.contrast ? 'contrast' : p.theme;
  if (catalog.scenicIds.includes(p.theme)) root.dataset.scenicReward = p.theme;
  else delete root.dataset.scenicReward;
  root.toggleAttribute('data-large-text', p.large);
  $('language').value = lang;
  $('language').setAttribute('aria-label', txt.language);
  $('contrast').setAttribute('aria-pressed', String(p.contrast));
  $('large').checked = p.large;
  $('points').setAttribute('aria-label', txt[game.state.variant]);
  toolbar.setAttribute('aria-label', txt.toolbar);
  for (const el of document.querySelectorAll('[data-copy]')) el.textContent = txt[el.dataset.copy] || '';
  for (const k of ['hints', 'last', 'numbers', 'motion']) $(k).checked = p[k];
  for (const [k, btn] of Object.entries(buttons)) {
    const label = undoRedoText(k, lang);
    btn.setAttribute('aria-label', label);
    btn.lastElementChild.textContent = label;
  }
  $('fullscreen').setAttribute('aria-pressed', String(fullscreen));
  $('fullscreen-label').textContent = fullscreen ? txt.leave : txt.fullscreen;
  $('fullscreen').setAttribute('aria-label', $('fullscreen-label').textContent);
  updateTheme(catalog.name(p.theme, lang), txt.theme);
  help({ heading: txt.help, closeLabel: txt.close });
  const active = boards[game.state.variant];
  const example = create('div', '');
  example.className = 'example';
  const { before, after, move } = exampleMove(active.id);
  const pieces = (s, p) => active.ids.filter((i) => s.cells[i] === p);
  const mill = after.last.mills[0];
  example.append(
    diagram(active, pieces(before, 1), pieces(before, 2), [], [move.to]),
    diagram(active, pieces(after, 1), pieces(after, 2), mill),
  );
  const caption = create('p', txt.white + ' ');
  caption.append(create('bdi', move.from + ' → ' + move.to), ' · ' + txt.mill + ' ', create('bdi', mill.join('–')));
  const comparison = create('details', '');
  comparison.append(create('summary', txt.diagrams));
  for (const b of Object.values(boards)) {
    const row = create('section', ''),
      description = create('div', '');
    description.append(create('b', txt[b.id]), create('p', txt.perSide + ' · ' + b.pieces));
    description.append(create('p', txt[b.id + 'Rules']));
    row.append(diagram(b), description);
    comparison.append(row);
  }
  $('how').replaceChildren(
    create('h3', txt[active.id] + ' · ' + txt.perSide + ' · ' + active.pieces),
    create('p', txt[active.id + 'Rules']),
    create('p', txt.rules),
    create('p', txt.placement),
    ...(!active.rules.firstMill ? [create('p', txt.taking), create('p', txt.movement)] : []),
    create('p', txt.drag),
    example,
    active.id === 'classic' ? create('p', txt.example) : caption,
    create('p', active.rules.firstMill ? txt.firstMill : txt.ending),
    create('p', txt.drawRules),
    create('p', txt.coinInfo),
    create('p', txt.resume),
    comparison,
  );
  piecePreference.render({
    label: txt.colour,
    timing: txt.colourTiming,
    labels: colourChoices.map(value => txt[value]),
    value: p.next.colour,
  });
  settings.render(lang);
  speed.set({
    levels: choices(['slow', 'normal', 'fast']),
    value: p.speed,
    label: txt.speed,
    help: txt.speedHelp,
    helpLabel: txt.info,
  });
  editor.renderSettings($('players'), [0, 1]);
  settings.showSaveResult(!failed, { scroll: false });
  $('save-note').textContent = failed ? txt.storage : '';
  header();
  paint();
}
for (const k of ['hints', 'last', 'numbers', 'motion', 'large'])
  $(k).onchange = (e) => change({ [k]: e.target.checked });
$('language').onchange = (e) => change({ language: e.target.value });
$('contrast').onclick = () => change({ contrast: !prefs().contrast });
bindGamePageFullscreen(page, {
  useNative: () => false,
  onChange(active) {
    fullscreen = active;
    render();
  },
});

const { exportButton, importButton, file, status } = settings.backup;
exportButton.onclick = () => {
  try {
    const json = GamesChestBackup.stringify(
      portablePreferences(data),
      { results: data.results, unlocked: data.unlocked },
      backupSchema,
    );
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
    link.download = 'morris.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  } catch {
    status.textContent = t().exportError;
  }
};
let incoming;
const confirmImport = GamesChestDialogWindow.mountConfirmation($('import-confirm'), {
  beforeConfirm() {
    if (!persist(merge(data, incoming))) return false;
    render();
    status.textContent = t().imported;
  },
});
importButton.onclick = () => file.click();
file.onchange = async () => {
  try {
    const source = file.files[0];
    if (!source) return;
    if (source.size > GamesChestBackup.maxBytes) throw Error();
    incoming = GamesChestBackup.parse(await source.text(), backupSchema);
    const { theme } = incoming.preferences;
    if (![...catalog.standardIds, ...data.unlocked, ...incoming.progress.unlocked].includes(theme))
      throw Error();
    confirmImport({ opener: importButton, heading: t().importBackup, closeLabel: t().close });
  } catch (e) {
    status.textContent = ['invalid', 'game', 'version'].includes(e.code) ? t()[e.code] : t().importError;
  } finally {
    file.value = '';
  }
};
window.addEventListener('storage', (e) => {
  if (e.key !== key || !e.newValue || localStorage.getItem(key) !== e.newValue) return;
  try {
    const incoming = restore(e.newValue);
    stop();
    data = incoming;
    raw = e.newValue;
    failed = false;
    selected = 0;
    game = replay(data.match);
    settleRestoredDraw();
    submitPending(data, GamesChestCoins);
    if (reset.open) reset.close('cancel');
    render();
    think();
  } catch {
    $('save-note').textContent = t().storage;
  }
});
function settleRestoredDraw() {
  if (game.state.result?.winner === 0 && !savedResult()) persist(record(data, game));
}
if (!raw && !blocked) persist(data);
else settleRestoredDraw();
GamesChestCoins.configure({
  rules(rates, labels) {
    const groups = new Map();
    for (const [id, rate] of Object.entries(rates)) {
      const key = rate.join('/');
      if (!groups.has(key)) groups.set(key, { names: [], rate });
      groups.get(key).names.push(t()[id]);
    }
    return [...groups.values()].flatMap(({ names, rate }) => [
      [names.join(' / ') + ' · ' + labels[2], rate[0]],
      [t().coinBonus, rate[1]],
    ]);
  },
  sky() {
    const r = rewardsForDisplay().find((item) => item.id === 'starry-sky');
    return { available: r.available, reward: { ...r, description: t().mastered } };
  },
  saved() {
    // Another tab may earn the theme while a purchase confirmation is open.
    return JSON.parse(localStorage.getItem(key))?.unlocked?.includes('starry-sky');
  },
  grant() {
    if (purchasedSky) return;
    purchasedSky = true;
    paintProgress();
  },
  use: () => change({ theme: 'starry-sky' }),
  acknowledge(ids) {
    const next = acknowledge(data, ids);
    if (next !== data && raw === localStorage.getItem(key)) persist(next);
  },
});
submitPending(data, GamesChestCoins);
render();
GamesChestWelcome.mount({
  game: 'morris',
  destination: $('settings').querySelector('.settings-body'),
  getTitle: (lang) => copy[lang].welcome,
  getContent: (lang) => copy[lang].rules + ' ' +
    (boards[game.state.variant].rules.firstMill ? copy[lang].smallRules : copy[lang].intro),
});
think();
const { pwaInstall, pwaUpdate } = $('game-entry').dataset;
for (const url of [pwaInstall, pwaUpdate]) {
  const script = document.createElement('script');
  script.src = url;
  if (url === pwaUpdate) script.dataset.versionUrl = 'version.json';
  document.head.append(script);
}
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js');
