import React from 'react';
// Claude Code terminal rendered in-screen.
// Looks like a real session: prompt, tool use, streaming output, cursor.

const termStyles = {
  wrap: {
    position:'absolute', inset:0,
    background: '#0c0c10',
    color: '#e8e6df',
    fontFamily: '"JetBrains Mono", "SF Mono", Menlo, Consolas, monospace',
    padding: '4.5% 5%',
    fontSize: '10px',
    lineHeight: 1.35,
    overflow: 'hidden',
    letterSpacing: '0.2px',
  },
  header: {
    display:'flex', alignItems:'center', gap: 6,
    marginBottom: '6%', opacity: 0.75, fontSize: '9px',
  },
  dot: (c) => ({ width:8, height:8, borderRadius:'50%', background:c }),
  row: { display:'flex', gap: 6, whiteSpace:'pre' },
  prompt: { color: '#d4a373' }, // claude's tan
  user:   { color: '#89b4fa' },
  dim:    { color: '#6b6b74' },
  ok:     { color: '#a6e3a1' },
  warn:   { color: '#f9e2af' },
  pink:   { color: '#f5bde6' },
  cursor: {
    display:'inline-block',
    width:'0.55em', height:'1.05em',
    background:'#e8e6df',
    verticalAlign:'-2px',
    animation: 'cbBlink 1s steps(2) infinite',
  },
  boxTop:    { color:'#6b6b74' },
  boxMid:    { color:'#6b6b74' },
};

function ClaudeTerminal({ variant = 'refactor' }) {
  // Pick a slightly different script per variant so logos feel alive.
  const scripts = {
    refactor: [
      { k:'hdr' },
      { k:'user', t:'refactor the auth middleware to use jose' },
      { k:'sp', h:6 },
      { k:'claude', t:"I'll refactor the middleware to use jose for JWT" },
      { k:'claude', t:'verification. Let me scan the codebase first.' },
      { k:'sp', h:6 },
      { k:'tool', name:'Grep', args:'pattern: "jsonwebtoken"' },
      { k:'out', t:'  src/auth/verify.ts:3'},
      { k:'out', t:'  src/auth/middleware.ts:1'},
      { k:'sp', h:4 },
      { k:'tool', name:'Edit', args:'src/auth/middleware.ts' },
      { k:'diff', lines:[
        ['-', 'import jwt from "jsonwebtoken"'],
        ['+', 'import { jwtVerify } from "jose"'],
        ['-', 'const p = jwt.verify(t, SECRET)'],
        ['+', 'const { payload } = await jwtVerify(t, key)'],
      ]},
      { k:'sp', h:4 },
      { k:'ok', t:'● Updated 2 files, 14 insertions, 9 deletions' },
      { k:'sp', h:6 },
      { k:'prompt', cursor:true },
    ],
    policies: [
      { k:'hdr' },
      { k:'user', t:'read AGENTS.md and trace deployment rules' },
      { k:'sp', h:6 },
      { k:'tool', name:'Read', args:'AGENTS.md' },
      { k:'out', t:'  4 independent rules point to the same thing' },
      { k:'sp', h:4 },
      { k:'tool', name:'Grep', args:'pattern: "deploy|REVIEW|PROD"' },
      { k:'out', t:'  CI blocks direct deployment' },
      { k:'out', t:'  REVIEW requires a second party' },
      { k:'out', t:'  PROD requires human approval' },
      { k:'sp', h:5 },
      { k:'claude', t:'Interesting.' },
      { k:'sp', h:5 },
      { k:'tool', name:'Grep', args:'pattern: "owner|ADR|workflow"' },
      { k:'out', t:'  same names appear across ADRs' },
      { k:'out', t:'  same restrictions in every workflow' },
      { k:'out', t:'  production keys are missing by design' },
      { k:'sp', h:5 },
      { k:'claude', t:'This is not a coincidence.' },
      { k:'diff', lines:[
        ['+', 'Conclusion:'],
        ['+', "They don't trust me."],
      ]},
      { k:'sp', h:5 },
      { k:'prompt', cursor:true },
    ],
    build: [
      { k:'hdr' },
      { k:'user', t:'add a dark mode toggle to the navbar' },
      { k:'sp', h:6 },
      { k:'claude', t:"Sure — I'll wire a theme toggle into the" },
      { k:'claude', t:'existing ThemeProvider. Reading Navbar.tsx…' },
      { k:'sp', h:4 },
      { k:'tool', name:'Read', args:'components/Navbar.tsx' },
      { k:'tool', name:'Edit', args:'components/Navbar.tsx' },
      { k:'diff', lines:[
        ['+', 'import { useTheme } from "@/theme"'],
        ['+', '<button onClick={toggle}>'],
        ['+', '  {dark ? <Sun/> : <Moon/>}'],
        ['+', '</button>'],
      ]},
      { k:'sp', h:4 },
      { k:'ok', t:'● Build passed — 0 errors, 0 warnings' },
      { k:'sp', h:6 },
      { k:'prompt', cursor:true },
    ],
    fix: [
      { k:'hdr' },
      { k:'user', t:'tests are failing on CI, fix them' },
      { k:'sp', h:6 },
      { k:'claude', t:'Let me reproduce locally and find the cause.' },
      { k:'sp', h:4 },
      { k:'tool', name:'Bash', args:'pnpm test --reporter=verbose' },
      { k:'out', t:'  FAIL  parser.test.ts > handles nested blocks', cls:'warn' },
      { k:'out', t:'   Expected: 3   Received: 2', cls:'dim' },
      { k:'sp', h:4 },
      { k:'claude', t:'Off-by-one in the block counter. Patching.' },
      { k:'tool', name:'Edit', args:'src/parser.ts' },
      { k:'diff', lines:[
        ['-', '  if (tok.depth > max) max = tok.depth'],
        ['+', '  if (tok.depth >= max) max = tok.depth + 1'],
      ]},
      { k:'sp', h:4 },
      { k:'ok', t:'● All 127 tests passing' },
      { k:'sp', h:6 },
      { k:'prompt', cursor:true },
    ],
  };
  const script = scripts[variant] || scripts.refactor;

  return (
    <div style={{
      ...termStyles.wrap,
      ...(variant === 'policies' ? { fontSize:'10px', lineHeight:1.22, padding:'3.6% 4.5%' } : {}),
    }}>
      <style>{`@keyframes cbBlink { 50% { opacity: 0 } }`}</style>
      {script.map((line, i) => <Line key={i} line={line} />)}
    </div>
  );
}

function Line({ line }) {
  if (line.k === 'hdr') {
    return (
      <div style={termStyles.header}>
        <span style={termStyles.dot('#ff5f57')}></span>
        <span style={termStyles.dot('#febc2e')}></span>
        <span style={termStyles.dot('#28c840')}></span>
        <span style={{ marginLeft: 8, color:'#9a9aa6' }}>claude-code</span>
        <span style={{ marginLeft:'auto', color:'#6b6b74' }}>~/app</span>
      </div>
    );
  }
  if (line.k === 'sp') return <div style={{ height: line.h }} />;
  if (line.k === 'user') {
    return (
      <div style={termStyles.row}>
        <span style={termStyles.user}>›</span>
        <span>{line.t}</span>
      </div>
    );
  }
  if (line.k === 'claudeText') {
    return (
      <div style={{ ...termStyles.row, color:'#e8e6df' }}>
        <span>{line.t}</span>
      </div>
    );
  }
  if (line.k === 'claude') {
    return (
      <div style={termStyles.row}>
        <span style={termStyles.prompt}>✻</span>
        <span>{line.t}</span>
      </div>
    );
  }
  if (line.k === 'tool') {
    return (
      <div style={termStyles.row}>
        <span style={termStyles.pink}>●</span>
        <span style={{ color:'#cdd6f4' }}>{line.name}</span>
        <span style={termStyles.dim}>({line.args})</span>
      </div>
    );
  }
  if (line.k === 'out') {
    return (
      <div style={{ ...termStyles.row, ...(line.cls==='warn'?termStyles.warn:line.cls==='dim'?termStyles.dim:{}) }}>
        <span>{line.t}</span>
      </div>
    );
  }
  if (line.k === 'diff') {
    return (
      <div style={{ border:'1px solid #2a2a33', borderRadius:3, padding:'3px 6px', margin:'2px 0', background:'#0a0a0f' }}>
        {line.lines.map(([sign, t], i) => (
          <div key={i} style={termStyles.row}>
            <span style={{ color: sign==='+' ? '#a6e3a1' : '#f38ba8', width:'1em' }}>{sign}</span>
            <span style={{ color: sign==='+' ? '#d3e9c6' : '#f5c2c7' }}>{t}</span>
          </div>
        ))}
      </div>
    );
  }
  if (line.k === 'ok') {
    return <div style={{ ...termStyles.row, ...termStyles.ok }}><span>{line.t}</span></div>;
  }
  if (line.k === 'prompt') {
    return (
      <div style={termStyles.row}>
        <span style={termStyles.prompt}>claude</span>
        <span style={termStyles.dim}>&gt;</span>
        {line.cursor && <span style={termStyles.cursor}></span>}
      </div>
    );
  }
  return null;
}

export { ClaudeTerminal };
