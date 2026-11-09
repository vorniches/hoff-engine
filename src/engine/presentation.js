import { fail } from './scene/errors.js';
/** Supported fixed-time review horizon; also bounds snowfall shader arithmetic. */
export const MAX_PRESENTATION_TIME=86400;
export function validateWeatherTime(time){
 if(!Number.isFinite(time)||time<0||time>MAX_PRESENTATION_TIME)fail('INVALID_PARAMS','/weatherTime',`Weather time must be between 0 and ${MAX_PRESENTATION_TIME} seconds`);
 return time;
}
