import { mountStoryPlayer } from 'hoff-engine/story';

// Every story lives in stories/<id>/: story.js (beats, staging) and script.json (the voice-over text of
// each beat, edited in the player and saved back through the dev server).
const modules = import.meta.glob('../stories/*/story.js');
const stories = Object.fromEntries(Object.entries(modules).map(([path, load]) => [path.split('/').at(-2), load]));

const ok = async (res) => { if (!res.ok) throw new Error(`${res.status} ${await res.text()}`); return res; };

/** Files of one story under shorts/out/<id>/, served by the dev server (scripts/lib/out-server.js). */
const output = (id) => {
  const url = (path) => `/__out/${id}/${path}`;
  const post = (path, body, type) => fetch(path, { method: 'POST', body, headers: type ? { 'content-type': type } : {} }).then(ok).then((r) => r.json());
  return {
    url,
    save: (path, blob) => fetch(url(path), { method: 'PUT', body: blob }).then(ok).then((r) => r.json()),
    remove: (path) => fetch(url(path), { method: 'DELETE' }).then(ok).then((r) => r.json()),
    read: async (path) => { const res = await fetch(url(path), { cache: 'no-store' }); return res.ok ? res : null; },
    list: async (dir) => (await fetch(url(`${dir}/`)).then(ok)).json(),
    transcribe: async (path) => (await post(`/__transcribe/${id}/${path}`)).words,
    frames: {
      begin: (meta) => post(`/__frames/${id}/begin`, JSON.stringify(meta), 'application/json'),
      frame: (i, blob) => post(`/__frames/${id}/frame`, blob, 'image/png'),
      end: () => post(`/__frames/${id}/end`),
    },
  };
};

/** The story with the voice-over text of script.json on its beats. */
async function load(id) {
  const story = (await stories[id]?.())?.default;
  if (!story) return null;
  await story.prepare?.();
  const text = await fetch(`/__script/${id}`).then(ok).then((r) => r.json());
  const vo = new Map(text.beats.map((b) => [b.id, b.vo]));
  return { ...story, beats: story.beats.map((b) => ({ ...b, vo: vo.get(b.id) ?? b.vo ?? '' })) };
}

const script = (id) => ({
  save: (beats) => fetch(`/__script/${id}`, { method: 'PUT', body: JSON.stringify({ beats }), headers: { 'content-type': 'application/json' } }).then(ok),
});

mountStoryPlayer({ fallback: 'moxie', load, output, script });

// A page reload in the middle of a take throws the take away. Vite waits for its 'beforeFullReload'
// listeners, so while a take is being recorded the reload (a source file changed) is held until the take
// is saved, then it goes ahead.
if (import.meta.hot) {
  import.meta.hot.on('vite:beforeFullReload', () => new Promise((resume) => {
    if (!window.story?.recording?.()) return resume();
    const wait = setInterval(() => { if (!window.story.recording()) { clearInterval(wait); setTimeout(resume, 1500); } }, 300);
  }));
}
