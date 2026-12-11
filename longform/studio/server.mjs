import http from 'node:http';
import * as fs from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';

const studio = fileURLToPath(new URL('.', import.meta.url));
const root = join(studio, '..');
const port = Number(process.env.LONGFORM_PORT || 5184);
const sessions = new Map();

const LINK = String.raw`\s*·?\s*\[[^\]]+\]\((?:research\/|https?:\/\/)[^)]+\)`;
const LINKS = new RegExp(LINK, 'g');
const TRAILING_LINKS = new RegExp(`(?:${LINK})+\\s*$`);

// Splits script.md into chunks and their blank-line separators, so a paragraph can be rewritten in place
// without touching the rest of the file. Spoken paragraphs are the chunks the prompter shows.
function parse(md) {
  const chunks = md.split(/(\r?\n\s*\n)/);
  const spoken = [];
  chunks.forEach((chunk, i) => {
    if (i % 2) return;
    const p = chunk.trim();
    if (!p || /^(#|---$|<!--)/.test(p)) return;
    const text = p.replace(LINKS, '').trim();
    if (text) spoken.push({ chunk: i, text });
  });
  return { chunks, spoken };
}

async function episode(id) {
  const folder = join(root, id);
  const md = await fs.readFile(join(folder, 'script.md'), 'utf8');
  const title = md.match(/^# (.+)$/m)?.[1] || id;
  const paragraphs = parse(md).spoken.map(p => p.text);
  let plan;
  try { plan = JSON.parse(await fs.readFile(join(folder, 'edit-plan.json'), 'utf8')); }
  catch (e) { if (e.code !== 'ENOENT') throw e; }
  const sequence = plan?.sequence || [];
  const mapped = sequence.length && sequence.every(b => Number.isInteger(b.scriptParagraphs) && b.scriptParagraphs > 0) &&
    sequence.reduce((n,b) => n + b.scriptParagraphs, 0) === paragraphs.length;
  let offset = 0;
  const blocks = mapped ? sequence.map(b => {
    const lines = paragraphs.slice(offset, offset + b.scriptParagraphs);
    offset += lines.length;
    const first = offset - lines.length;
    return {id:b.id, title:b.passage, text:lines.join('\n\n'), paragraphs:lines.map((text,i) => ({n:first+i, text})), shots:b.shots};
  }) : paragraphs.map((text,i) => ({id:'paragraph-'+(i+1), title:text.split(/\s+/).slice(0,8).join(' ')+'…', text, paragraphs:[{n:i, text}]}));
  return {id,title,blocks,mapped:Boolean(mapped),sequence};
}

async function body(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 32*1024*1024) throw Error('Upload too large');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

const server = http.createServer(async (req,res) => {
  const send = (code,type,data) => { res.writeHead(code,{'Content-Type':type,'Cache-Control':'no-store'}); res.end(data); };
  const json = data => send(200,'application/json',JSON.stringify(data));
  try {
    if (req.headers.host !== '127.0.0.1:'+port && req.headers.host !== 'localhost:'+port) return send(403,'text/plain','Local access only');
    const url = new URL(req.url,'http://'+req.headers.host);
    if(req.method === 'POST' && req.headers.origin !== url.origin) return send(403,'text/plain','Local origin required');
    const path = url.pathname;
    const files = {'/':'index.html','/studio.js':'studio.js','/studio.css':'studio.css'};
    if(req.method === 'GET' && Object.hasOwn(files,path)) return send(200,{'/':'text/html','/studio.js':'text/javascript','/studio.css':'text/css'}[path]+'; charset=utf-8',await fs.readFile(join(studio,files[path])));
    if(req.method === 'GET' && path === '/episodes') {
      const list = [];
      for(const d of await fs.readdir(root,{withFileTypes:true})) {
        if(!d.isDirectory() || !/^[\w-]+$/.test(d.name)) continue;
        try { const md=await fs.readFile(join(root,d.name,'script.md'),'utf8'); list.push({id:d.name,title:md.match(/^# (.+)$/m)?.[1] || d.name}); }
        catch(e) { if(e.code !== 'ENOENT') throw e; }
      }
      return json(list);
    }
    const edit = path.match(/^\/episodes\/([\w-]+)\/paragraphs\/(\d+)$/);
    if(edit && req.method === 'POST') {
      // Rewrites one spoken paragraph of script.md, keeping its trailing research links and every other byte.
      const file = join(root, edit[1], 'script.md');
      const {before, text} = JSON.parse(await body(req));
      const clean = String(text).replace(/\s*\n\s*/g, ' ').trim();
      if(!clean) return send(400,'text/plain','A paragraph cannot be empty');
      const md = await fs.readFile(file, 'utf8');
      const {chunks, spoken} = parse(md);
      const target = spoken[Number(edit[2])];
      if(!target) return send(404,'text/plain','No such paragraph');
      if(target.text !== before) return send(409,'text/plain','script.md changed on disk, reloading');
      const chunk = chunks[target.chunk];
      const lead = chunk.match(/^\s*/)[0], tail = chunk.match(/\s*$/)[0];
      const links = chunk.trim().match(TRAILING_LINKS)?.[0] ?? '';
      chunks[target.chunk] = lead + clean + links + tail;
      await fs.writeFile(file, chunks.join(''));
      return json({text: clean});
    }
    const match = path.match(/^\/episodes\/([\w-]+)(\/sessions)?$/);
    if(match && req.method === 'GET' && !match[2]) return json(await episode(match[1]));
    if(match && req.method === 'POST' && match[2]) {
      const ep=await episode(match[1]);
      const {mime}=JSON.parse(await body(req));
      const ext=mime?.startsWith('audio/mp4')?'m4a':'webm';
      const id=randomUUID();
      const folder=join(root,ep.id,'recordings',new Date().toISOString().replaceAll(':','-')+'-'+id.slice(0,8));
      await fs.mkdir(folder,{recursive:true});
      await fs.writeFile(join(folder,'script.json'),JSON.stringify(ep,null,2));
      const audio=join(folder,'voice.'+ext);
      await fs.writeFile(audio,'');
      sessions.set(id,{folder,audio,size:0});
      return json({id,folder});
    }
    const route=path.match(/^\/sessions\/([a-f0-9-]+)\/(audio|event)$/);
    if(route && req.method==='POST' && sessions.has(route[1])) {
      const session=sessions.get(route[1]);
      const data=await body(req);
      if(route[2]==='audio') {
        if(Number(url.searchParams.get('offset'))!==session.size) return send(409,'text/plain','Audio offset mismatch');
        await fs.appendFile(session.audio,data);
        session.size+=data.length;
      } else {
        const event=JSON.parse(data);
        await fs.appendFile(join(session.folder,'takes.jsonl'),JSON.stringify(event)+'\n');
        if(event.type==='stop') sessions.delete(route[1]);
      }
      return json({saved:true});
    }
    send(404,'text/plain','Not found');
  } catch(e) { send(400,'text/plain',e.message); }
});
server.listen(port,'127.0.0.1',()=>console.log('Longform studio at http://127.0.0.1:'+port));
