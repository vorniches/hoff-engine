import { positive } from '../../engine/definitions/registry.js';
import { MAX_STRUCTURE_WIDTH } from '../limits.js';
import { layoutFor } from '../semantics.js';
import { winterBankGenerator } from '../surfaces/winter.js';
export function registerDefinitions(add){
 add('prop.parking-hoop','hoop',{width:positive},{width:1.6});
 add('structure.shelter','shelter',{width:{type:'number',minimum:3,maximum:MAX_STRUCTURE_WIDTH}},{width:11});
 add('structure.shelter','shelter',{width:{type:'number',minimum:3,maximum:MAX_STRUCTURE_WIDTH}},{width:11},{typeVersion:2,layout:p=>({...layoutFor('shelter',p),snowRoofY:2.55+.12/2+.09/2})});
 add('prop.bench','bench');
 add('prop.bench','bench',{},{},{typeVersion:2,layout:p=>{const layout=layoutFor('bench',p);return {...layout,snowSeatY:layout.seatY+layout.slatHeight/2+.035/2,snowBackY:.87+2*.15+.11/2+.025/2};}});
 add('vehicle.sedan','car',{color:{enum:['dark','plinth','blue']}},{color:'dark'});
 add('terrain.snow-bank','mound',{width:positive,height:positive,depth:positive});
 add('terrain.snow-bank','mound',{width:{type:'number',minimum:.1,maximum:200},height:{type:'number',minimum:.01,maximum:5},depth:{type:'number',minimum:.1,maximum:200}},{},{typeVersion:2,generate:winterBankGenerator});
 add('playground.swing-sandbox','swing');
 add('prop.drying-rack','rack');
}
