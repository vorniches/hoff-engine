import { createCollegeCampus } from './locations/college-campus.js';
import * as THREE from 'three';
import { createNeonSign } from './neon-props.js';
import { createActor } from './actors.js';
import * as PROPS from './props.js';
import { createUsStreet } from './locations/us-street.js';
import { createOffice } from './locations/office.js';
import { createBedroom } from './locations/bedroom.js';
import { createToyTown } from './locations/toy-town.js';
import { createStudio } from './locations/studio.js';
import { createPrintRoom } from './locations/print-room.js';
import { createCopierInterior } from './locations/copier-interior.js';
import { createFacultyOffice } from './locations/faculty-office.js';
import { createBackOffice, createBoulevard, createBungalow, createKitchen, createServiceCounter } from './locations/california.js';
import { createCopier, createLightbox, createGlowCard, createGlyphRain, createMarker, createPaperStack, createScanBar, createSheet, createStamp, createTypeCase, createWallMap } from './document-props.js';
import * as RETRO from './retro-props.js';
import { createMonkey } from './monkey.js';
import { createServerRack, createCeilingHatch, createPacket } from './office-props.js';
import { createCore } from './core.js';
import { createCar, createLicensePlate } from './vehicles.js';
import { createBackRoom } from './locations/back-room.js';
import { createPoliceOffice } from './locations/police-office.js';
import { createCanalOffice } from './locations/canal-office.js';
import { createGermanFlat } from './locations/german-flat.js';
import { createHomeOffice, createNordicStudy, createDarkRoom, createLivingRoom } from './locations/home-rooms.js';
import { createXbox360, createGamepad, createTowel, createShippingBox } from './console-props.js';
import { createWideMonitor, createTowerPC, createDeskLamp, createSnowfall, createRouter, createKeyring, createPulseLight } from './home-props.js';
import { createBlockExterior, createPcInterior } from './locations/outside.js';
import { createEngineScene } from './locations/engine-scene.js';
import { createCollegeOffice, createExecOffice, createWarehouseDock, createChipDie, createPressRoom, createMachineRoom } from './locations/nineties-rooms.js';
import { createChalkboard, createCellTable, createChipKeychain, createRollerDoor, createCartonPallet, createCpuChip, createCameraFlash, createBlanket, createOctane, createToyCowboy, createToyHat, createPiggyBank, createToyDino, createFurby, createFileServer, createPowerStrip, createTapeDrive, createTapeCartridge, createPlywood, createSleepingBag, createWasteBin } from './nineties-props.js';
import { createPhoneShop } from './locations/phone-shop.js';
import { createKeynoteHall } from './locations/keynote-hall.js';
import { createIphone, createFlask, createFloorTape, createCellOnWheels } from './keynote-props.js';
import { createOutback } from './locations/outback.js';
import { createInterstate } from './locations/interstate.js';
import { createDust, createRoadSign, createPhoneMast, createSmartphone, createStreetDirectory, createRoadMap, createWaterBottle, createStars } from './outback-props.js';
import { createPhoneFactory, createFactoryFront } from './locations/phone-factory.js';
import { createGameCase, createLcdMonitor, createOfficeKeyboard, createBanknote, createCashPile, createCashWad, createPaddedEnvelope, createUsbStick, createSimCard, createSimReader, createPhoneBox, createPizzaBox, createPizzaSlice, createCoin } from './era-props.js';
import { createConveyor, createLightRows, createRoofSign, createCrate, createPalletJack } from './factory-props.js';
import { createCandyPhone, createPhoneCover, createPhoneBattery, createMediaPlayer } from './mobile-props.js';
import { createEnforcementCamera, createTicket, createEnvelopes, createSunDisc } from './street-props.js';
import { createDeliveryVan, createHingedDoor, createMailbox, createPaperEnvelope, createPrintingCalculator, createScrewdriver, createSprinkler } from './hand-props.js';
import { Timeline } from './timeline.js';
import { SurfaceMap } from './surfaces.js';
import { compileStory } from './actions.js';
import { limbIssues, reachMisses } from './contacts.js';
import { applyLight } from './look/light.js';

import { physicalLocations, physicalProps } from './physical-catalog.js';

export const LOCATIONS=physicalLocations({outback:createOutback,interstate:createInterstate,'college-campus':createCollegeCampus,'faculty-office':createFacultyOffice,'print-room':createPrintRoom,'copier-interior':createCopierInterior,'us-street':createUsStreet,office:createOffice,bedroom:createBedroom,'toy-town':createToyTown,studio:createStudio,
 'back-room':createBackRoom,'police-office':createPoliceOffice,'canal-office':createCanalOffice,'german-flat':createGermanFlat,'home-office':createHomeOffice,'nordic-study':createNordicStudy,'dark-room':createDarkRoom,'living-room':createLivingRoom,'college-office':createCollegeOffice,'exec-office':createExecOffice,'warehouse-dock':createWarehouseDock,'chip-die':createChipDie,'press-room':createPressRoom,'keynote-hall':createKeynoteHall,'machine-room':createMachineRoom,'block-exterior':createBlockExterior,'engine-scene':createEngineScene,'pc-interior':createPcInterior,'phone-shop':createPhoneShop,'phone-factory':createPhoneFactory,'factory-front':createFactoryFront,
 bungalow:createBungalow,boulevard:createBoulevard,kitchen:createKitchen,'service-counter':createServiceCounter,'back-office':createBackOffice});
export const PROP_KINDS=physicalProps({dust:createDust,roadSign:createRoadSign,phoneMast:createPhoneMast,smartphone:createSmartphone,streetDirectory:createStreetDirectory,roadMap:createRoadMap,waterBottle:createWaterBottle,stars:createStars,blanket:createBlanket,banknote:createBanknote,wallMap:createWallMap,marker:createMarker,deskPhone:RETRO.createDeskPhone,handset:RETRO.createHandset,workstation:RETRO.createWorkstation,spray:RETRO.createSpray,copier:createCopier,lightbox:createLightbox,sheet:createSheet,stamp:createStamp,typeCase:createTypeCase,scanBar:createScanBar,paperStack:createPaperStack,glyphRain:createGlyphRain,glowCard:createGlowCard,truck:PROPS.createTruck,suv:PROPS.createSUV,package:PROPS.createPackage,case:PROPS.createForensicCase,laptop:PROPS.createLaptop,phone:PROPS.createPhone,megaphone:PROPS.createMegaphone,cable:PROPS.createCable,sedan:PROPS.createSedan,car:createCar,enforcementCamera:createEnforcementCamera,ticket:createTicket,envelopes:createEnvelopes,sunDisc:createSunDisc,neonSign:createNeonSign,table:PROPS.createFoldingTable,
 deliveryVan:createDeliveryVan,hingedDoor:createHingedDoor,mailbox:createMailbox,paperEnvelope:createPaperEnvelope,printingCalculator:createPrintingCalculator,screwdriver:createScrewdriver,sprinkler:createSprinkler,licensePlate:createLicensePlate,
 cpuChip:createCpuChip,cameraFlash:createCameraFlash,chalkboard:createChalkboard,cellTable:createCellTable,chipKeychain:createChipKeychain,rollerDoor:createRollerDoor,cartonPallet:createCartonPallet,octane:createOctane,toyCowboy:createToyCowboy,toyHat:createToyHat,piggyBank:createPiggyBank,toyDino:createToyDino,furby:createFurby,fileServer:createFileServer,powerStrip:createPowerStrip,tapeDrive:createTapeDrive,tapeCartridge:createTapeCartridge,plywood:createPlywood,sleepingBag:createSleepingBag,wasteBin:createWasteBin,
 router:createRouter,keyring:createKeyring,pulseLight:createPulseLight,
 xbox360:createXbox360,gamepad:createGamepad,towel:createTowel,shippingBox:createShippingBox,
 wideMonitor:createWideMonitor,towerPC:createTowerPC,deskLamp:createDeskLamp,snowfall:createSnowfall,
 gameCase:createGameCase,lcdMonitor:createLcdMonitor,officeKeyboard:createOfficeKeyboard,cashPile:createCashPile,cashWad:createCashWad,paddedEnvelope:createPaddedEnvelope,usbStick:createUsbStick,simCard:createSimCard,simReader:createSimReader,phoneBox:createPhoneBox,pizzaBox:createPizzaBox,pizzaSlice:createPizzaSlice,coin:createCoin,
 conveyor:createConveyor,lightRows:createLightRows,roofSign:createRoofSign,crate:createCrate,palletJack:createPalletJack,
 iphone:createIphone,flask:createFlask,floorTape:createFloorTape,cellOnWheels:createCellOnWheels,
 candyPhone:createCandyPhone,mediaPlayer:createMediaPlayer,phoneCover:createPhoneCover,phoneBattery:createPhoneBattery,
 monkey:createMonkey,rack:createServerRack,hatch:createCeilingHatch,packet:createPacket,core:createCore,
 homeComputer:RETRO.createHomeComputer,crt:RETRO.createCrt,keyboard:RETRO.createKeyboard,mouse:RETRO.createMouse,modem:RETRO.createModem,printer:RETRO.createDotPrinter,
 kiosk:RETRO.createKiosk,doll:RETRO.createDoll,wallJack:RETRO.createWallJack,diskDrive:RETRO.createDiskDrive,balloon:RETRO.createBalloon,dolls:RETRO.createDollBundle,crystalBall:RETRO.createCrystalBall,chest:RETRO.createChest,mug:RETRO.createMug});

/**
 * Several locations in one world, for a story that cuts between places. `sets` maps a set name to
 * {location, at:[x, z], ry, options}; each set is built by its location builder and moved to `at`, far
 * enough from the others that their lights and shadows do not reach each other. Anchors keep their
 * names (they must be unique across sets; `prefix` renames those of one set) and move with their set. The light of the first set is the
 * default; stories switch light per shot with `looks`. The player lights only the set the camera is in
 * (see `setLights` in player.js); a location may name its sun's `shadowMap` size. Each set keeps its own
 * ambience (`sets[name].ambience`); the cue sheet plays it while the camera is in that set.
 */
export function composeSets(sets,locations=LOCATIONS){
 const scene=new THREE.Scene(),anchors={},doors={},parts={};let light=null;
 for(const [name,spec] of Object.entries(sets)){
  const build=locations[spec.location];if(!build)throw new Error(`Unknown location "${spec.location}" for set "${name}"`);
  const loc=build(spec.options??{}),[ax,az]=spec.at??[0,0];
  // `ry` turns a set about its own origin (the far side of a street built from a second block).
  const ry=spec.ry??0,cos=Math.cos(ry),sin=Math.sin(ry);
  const group=new THREE.Group();group.name=name;group.position.set(ax,0,az);group.rotation.y=ry;
  for(const child of [...loc.scene.children])group.add(child);
  scene.add(group);
  // `prefix` renames the anchors of a set, so one location can stand twice (the same room by day and by night).
  for(const [own,a] of Object.entries(loc.anchors??{})){
   const key=(spec.prefix??'')+own;
   if(anchors[key])throw new Error(`Anchor "${key}" of set "${name}" is already defined by another set`);
   anchors[key]={...a,p:[ax+a.p[0]*cos+a.p[1]*sin,az-a.p[0]*sin+a.p[1]*cos],...(a.ry!==undefined?{ry:a.ry+ry}:{})};
  }
  for(const [id,door] of Object.entries(loc.doors??{})){
   if(doors[id])throw new Error(`Door "${id}" is already defined by another set`);
   doors[id]=door;
  }
  parts[name]={...loc,at:[ax,az],group};light??=loc.light;
 }
 // A set may animate parts of itself (fans, lamps) as a function of story time.
 return {scene,light,anchors,doors,sets:parts,ambience:{beds:[],extras:[]},update(t){for(const part of Object.values(parts))part.update?.(t);}};
}

/** World box of visible meshes, ignoring the drawn outline shells. */
export function preciseBox(root){root.updateMatrixWorld(true);const b=new THREE.Box3(),v=new THREE.Vector3();root.traverse(n=>{if(!n.isMesh||n.userData.outline)return;const pos=n.geometry.attributes.position;for(let i=0;i<pos.count;i++)b.expandByPoint(n.getVertexPosition(i,v).applyMatrix4(n.matrixWorld));});return b;}

/** Build the location, cast and props of a story into one world. */
export function buildWorld(story,{locations=LOCATIONS,propKinds=PROP_KINDS,location=null}={}){
 // `story.locationOptions` go to the location builder (for example the office's `back`).
 location??=story.sets?composeSets(story.sets,locations):locations[story.location]?.(story.locationOptions??{});
 if(!location)throw new Error(`Unknown location "${story.location}"`);
 const scene=location.scene;
 // Light: the location names its default hour; a story may pick another preset and override parts of it.
 const lightPreset=story.light?.preset??location.light??'midday';
 const {preset:_,...lightOverrides}=story.light??{};
 const light=applyLight(scene,null,lightPreset,lightOverrides);
 const surfaces=new SurfaceMap();surfaces.addStatic(scene);
 const actors={},props={};
 for(const [aid,spec] of Object.entries(story.cast??{})){const a=createActor({id:aid,...spec});actors[aid]=a;scene.add(a.root);}
 for(const [pid,spec] of Object.entries(story.props??{})){
  if(!propKinds[spec.kind])throw new Error(`Unknown prop kind "${spec.kind}" for "${pid}"`);
  const p=propKinds[spec.kind](spec.options??{});props[pid]=p;scene.add(p.root);
  p.root.traverse(n=>{if(n.isMesh&&n.userData.support)surfaces.addDynamic(n,pid);});
  // Props resting on a support sit on their lowest point, wherever their origin is.
  p.localBounds=new THREE.Box3().setFromObject(p.root,true);
  p.restOffset??=-preciseBox(p.root).min.y;
 }
 const world={scene,location,actors,props,surfaces,light,lightPreset,lightOverrides};
 story.setup?.(world);
 return world;
}

const COARSE=.05,FINE=.01,NEAREST=.1,FARTHEST=1.8,SAMPLE=1/15;

/**
 * Compile a story into a Timeline, solving every `approach` first (two passes, see below).
 * For each approach, in time order: the target must rest (not held, not in flight, not moving) for
 * the whole stay. Stand-off distances along the approach heading are tried from near to far; the
 * first one where, at every sampled time of the walk in and the stay, no limb of the actor enters a prop and every
 * reached socket is within reach wins. If the nearest clear stand-off is already out of reach, or no
 * stand-off is clear, the story is rejected: the pose does not fit the prop.
 */
export function createTimeline(story,world,{log=null}={}){
 const resolved={};
 const compile=()=>{const c=compileStory(story,world.location,resolved);return {...c,timeline:new Timeline({...story,tracks:c.tracks},world)};};
 let {approaches,timeline}=compile();
 // Approaches can depend on each other (a handover needs both sides in place), so the whole set is
 // solved twice: the second pass sees every other approach already resolved.
 for(let pass=0;pass<2;pass++){
 if(pass){({approaches,timeline}=compile());}
 for(const request of [...approaches].sort((a,b)=>a.t-b.t)){
  const {key,actor,target}=request,name=`approach ${actor} -> ${target} at ${request.t.toFixed(2)}s`;
  if(!world.actors[actor])throw new Error(`${name}: only actors can approach`);
  const prop=world.props[target];if(!prop)throw new Error(`${name}: unknown prop "${target}"`);
  // Who holds the target at time t: the first actor up its attachment chain (a stack resting on the ground has none).
  const holder=(tl,t)=>{let id=target;for(let guard=0;guard<8;guard++){const tr=tl.transformAt(id,t),to=tr?.attach?.to?.split('.')[0];if(!to)return null;if(world.actors[to])return to;id=to;}return null;};
  const centerAt=t=>{timeline.evaluate(t);if(!prop.root.visible||holder(timeline,t)||timeline.flags[target]?.airborne)throw new Error(`${name}: the target must rest in view, not be held or in flight`);return preciseBox(prop.root).getCenter(new THREE.Vector3());};
  const center=centerAt(request.t);
  timeline.evaluate(request.t);const start=world.actors[actor].root.position.clone();
  // The stay ends at the actor's next move, or when someone else takes the target away.
  let takenAt=Infinity;for(let t=request.t;t<request.end;t+=.05){const by=holder(timeline,t);if(by&&by!==actor){takenAt=t;break;}}
  const ry=request.ry??Math.atan2(center.x-start.x,center.z-start.z),dir=[Math.sin(ry),Math.cos(ry)];
  const at=d=>({p:[center.x-dir[0]*d,center.z-dir[1]*d],ry});
  // Within the stay, hands that are told to grip must reach; on the way in they need not.
  const trial=d=>{
   resolved[key]=at(d);const c=compile(),r=c.approaches.find(x=>x.key===key);
   let inside=0,miss=0,worstInside=null,worstMiss=null;
   // Arriving after the next action was due pushes that action back: the stand-off does not fit the timing.
   const due=request.nextAt??Infinity;
   if(r.arrive>due+1e-6)return {d,inside:Infinity,miss,worstInside:{t:r.arrive,against:`arrival after the next action at ${due.toFixed(2)}s`,amount:Infinity},worstMiss,c,r};
   // The walk in counts too: a swinging arm must not pass through what stands along the way.
   // Same frame grid as checkStory, so what the solver accepts the check does not reject.
   for(let t=Math.ceil(r.t/SAMPLE-1e-6)*SAMPLE;t<Math.max(r.arrive+1e-3,Math.min(r.end,takenAt))-1e-6;t+=SAMPLE){
    c.timeline.evaluate(t);
    for(const i of limbIssues(c.timeline,actor,t))if(i.amount>inside){inside=i.amount;worstInside=i;}
    if(inside)break; // blocked: no need to look further
    if(t>=r.arrive)for(const i of reachMisses(c.timeline,actor,t))if(i.amount>miss){miss=i.amount;worstMiss=i;}
   }
   return {d,inside,miss,worstInside,worstMiss,c,r};
  };
  let clear=null,lastBlocked=NEAREST-COARSE,blocked=null;
  // Second pass: if the first answer is still clear and one step closer is still blocked, it stands.
  const prev=pass&&resolved[key]?.standoff;
  if(prev){const near=trial(prev-FINE);if(near.inside){const here=trial(prev);if(!here.inside&&!here.miss){resolved[key]={...at(prev),standoff:prev};({timeline}=compile());continue;}}}
  for(let d=NEAREST;d<=FARTHEST+1e-6;d+=COARSE){const r=trial(d);if(!r.inside){clear=r;break;}lastBlocked=d;blocked=r;}
  // First pass: keep a best guess so the approaches that depend on this one have something to work with.
  log?.({pass,key,clear:clear&&{d:clear.d,miss:clear.miss,worstMiss:clear.worstMiss},blocked:blocked?.worstInside});
  const fail=message=>{if(pass)throw new Error(`${name}: ${message}`);resolved[key]={...at(clear?.d??.7),standoff:clear?.d??.7};};
  if(!clear){fail(`no stand-off up to ${FARTHEST} m keeps the limbs out of props`);continue;}
  for(let d=lastBlocked+FINE;d<clear.d-1e-6;d+=FINE){const r=trial(d);if(!r.inside){clear=r;break;}blocked=r;}
  if(clear.miss){
   const m=clear.worstMiss,b=blocked?.worstInside;
   fail(`at the nearest clear stand-off (${clear.d.toFixed(2)} m) hand ${m.against} misses by ${m.amount.toFixed(3)} m at ${m.t.toFixed(2)}s`+(b?`; closer in, ${b.against} enters by ${b.amount.toFixed(3)} m at ${b.t.toFixed(2)}s`:''));
   continue;
  }
  resolved[key]={...at(clear.d),standoff:clear.d};
  ({timeline}=compile());
  // The target must stay put during the stay, until the actor takes it.
  timeline.evaluate(request.t);const rest=prop.root.getWorldPosition(new THREE.Vector3());
  for(let t=request.t;t<Math.min(clear.r.end,takenAt);t+=.1){
   if(holder(timeline,t))break;
   timeline.evaluate(t);const moved=prop.root.getWorldPosition(new THREE.Vector3()).distanceTo(rest);
   if(moved>.01)throw new Error(`${name}: the target moves ${moved.toFixed(2)} m at ${t.toFixed(2)}s, during the stay`);
  }
 }
 }
 timeline.approaches=Object.entries(resolved).map(([key,r])=>({key,standoff:+r.standoff.toFixed(3),p:r.p.map(v=>+v.toFixed(3)),ry:+r.ry.toFixed(3)}));
 timeline.enableMotion();
 return timeline;
}
