/** A complete mid-1990s desktop, authored as independently addressable catalogue props.
 * Local +Z faces the seated operator; their right is +X. `at` is the tabletop centre.
 */
export const DESKTOP_1994 = Object.freeze({width:.95,depth:.95});
export function desktopSetup({id,at,ry=0,desk=DESKTOP_1994,screens={},state={screen:'run',typed:999},busy=.5}={}){
 if(typeof id!=='string'||!id||!Array.isArray(at)||at.length!==3||!at.every(Number.isFinite)||!Number.isFinite(ry))throw new TypeError('Desktop setup requires an id, a finite tabletop position and heading');
 if(!Number.isFinite(desk.width)||!Number.isFinite(desk.depth)||desk.width<DESKTOP_1994.width||desk.depth<DESKTOP_1994.depth)throw new RangeError('Desktop setup requires a tabletop area at least 0.95 m wide and 0.95 m deep');
 const c=Math.cos(ry),s=Math.sin(ry);
 const point=([x,y,z])=>[at[0]+c*x+s*z,at[1]+y,at[2]-s*x+c*z];
 const place=(p,set={})=>[{do:'place',p:point(p),ry,set}];
 const props={
  [id]:{kind:'crt',options:{housing:'sparc',style:'dos',screens}},
  [id+'Box']:{kind:'towerPC',options:{model:'beige'}},
  [id+'Keys']:{kind:'keyboard'},[id+'Mouse']:{kind:'mouse',options:{cable:false}},
  [id+'KeyLead']:{kind:'cable',options:{radius:.002,color:'#8b8576',sound:null}},
  [id+'MouseLead']:{kind:'cable',options:{radius:.002,color:'#8b8576',sound:null}},
 };
 const lead=(from,to,via)=>[{do:'set',state:{from,to,via:via.map(point)}}];
 const actions={
  [id]:place([0,0,-.04],state),[id+'Box']:place([-.37,0,-.20],{busy,open:0}),
  [id+'Keys']:place([0,0,.25]),[id+'Mouse']:place([.32,0,.25]),
  [id+'KeyLead']:lead(id+'Keys.port',id+'Box.keyboard',[[.10,.009,.11],[.275,.005,.08],[.275,.005,-.468],[-.34,.005,-.468],[-.34,.10,-.45]]),
  [id+'MouseLead']:lead(id+'Mouse.port',id+'Box.mouse',[[.34,.006,.12],[.35,.005,-.462],[-.40,.005,-.462],[-.40,.075,-.45]]),
 };
 return {props,actions};
}
