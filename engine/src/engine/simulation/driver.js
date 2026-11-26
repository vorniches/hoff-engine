import { fail } from '../scene/errors.js';

/** Driven by the existing viewer loop. Wall-clock bookkeeping never enters a checkpoint. */
export class SimulationDriver {
 constructor(runtime){this.runtime=runtime;this.last=null;this.backlog=0;this.pending=false;this.speed=1;this.diagnostic=null;this.closed=false;this.pendingWork=Promise.resolve();}
 controls(){const s=this.runtime.inspectSimulation();return {instanceToken:s.instanceToken,expectedRevision:s.controlRevision};}
 setSpeed(value){if(!Number.isFinite(value)||value<.25||value>4)fail('INVALID_PARAMS','/speed','Driver speed must be between 0.25 and 4');this.speed=value;}
 resetClock(){this.last=null;this.backlog=0;}
 async suspend(reason='hidden-tab',details={}){this.resetClock();this.diagnostic={code:reason==='wall-time-gap'?'SIMULATION_LAG':'SIMULATION_SUSPENDED',reason,...details};await this.pendingWork;if(this.runtime.inspectSimulation().lifecycle==='running')await this.runtime.pause(this.controls());}
 frame(time){
  if(!Number.isFinite(time))fail('INVALID_PARAMS','/wallTime','Driver wall time must be finite');
  if(this.closed||this.runtime.inspectSimulation().lifecycle!=='running'){this.resetClock();return 1;}
  const tickMs=this.runtime.exportScenario().rules.tickMs;
  if(this.last===null){this.last=time;return 1;}
  const gap=Math.max(0,time-this.last);this.last=time;
  if(gap>1000||this.backlog+gap*this.speed>50*tickMs){void this.suspend('wall-time-gap',{gapMs:gap}).catch(e=>this.runtime.presentationFault(e));return 1;}
  this.backlog+=gap*this.speed;
  if(!this.pending&&this.backlog>=tickMs){
   const count=Math.min(8,Math.floor(this.backlog/tickMs));this.pending=true;
   this.pendingWork=(async()=>{for(let i=0;i<count&&!this.closed;i++){if(this.runtime.inspectSimulation().lifecycle!=='running')break;await this.runtime.realtimeTick(this.controls());this.backlog=Math.max(0,this.backlog-tickMs);}})().catch(error=>{this.diagnostic={code:'DRIVER_FAILED',message:error.message};if(['STALE_INSTANCE','STALE_REVISION','INVALID_TRANSITION','DISPOSED_RUNTIME'].includes(error.errors?.[0]?.code)){this.resetClock();return;}if(!this.closed&&this.runtime.inspectSimulation().lifecycle!=='faulted')this.runtime.executionFault(error);}).finally(()=>{this.pending=false;});
  }
  return Math.min(1,this.backlog/tickMs);
 }
 diagnostics(){return {speed:this.speed,pending:this.pending,backlogMs:this.backlog,diagnostic:this.diagnostic};}
 dispose(){this.closed=true;this.resetClock();}
}
