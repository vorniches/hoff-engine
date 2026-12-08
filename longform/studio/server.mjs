import http from 'node:http';
import * as fs from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';

const studio = fileURLToPath(new URL('.', import.meta.url));
const root = join(studio, '..');
const port = Number(process.env.LONGFORM_PORT || 5184);
const sessions = new Map();

async function episode(id) {
  const folder = join(root, id);
  const md = await fs.readFile(join(folder, 'script.md'), 'utf8');
  const title = md.match(/^# (.+)$/m)?.[1] || id;
  const paragraphs = md.split(/\r?\n\s*\n/).map(p => p.trim())
    .filter(p => p && !/^(#|---$|<!--)/.test(p))
    .map(p => p.replace(/\s*·?\s*\[[^\]]+\]\((?:research\/|https?:\/\/)[^)]+\)/g, '').trim()).filter(Boolean);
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
    return {id:b.id, title:b.passage, text:lines.join('\n\n'), shots:b.shots};
  }) : paragraphs.map((text,i) => ({id:'paragraph-'+(i+1), title:text.split(/\s+/).slice(0,8).join(' ')+'…', text}));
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
