import { parseScene } from '../scene/serialization.js';

export function canonical(value) {
 const input=parseScene(value);
 const encode=v=>v===null||typeof v!=='object'?JSON.stringify(v):Array.isArray(v)?`[${v.map(encode).join(',')}]`:`{${Object.keys(v).sort().map(k=>`${JSON.stringify(k)}:${encode(v[k])}`).join(',')}}`;
 return encode(input);
}
export async function fingerprint(value) {
 const bytes=new TextEncoder().encode(canonical(value));
 const digest=await globalThis.crypto.subtle.digest('SHA-256',bytes);
 return [...new Uint8Array(digest)].map(n=>n.toString(16).padStart(2,'0')).join('');
}
