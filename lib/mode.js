// which place this run shows. opt = name of the shot, every shot belongs to a place
const O=typeof location!=='undefined'?(new URLSearchParams(location.search).get('opt')||''):'';
const PLACE={pond:'pond',cast:'garden',walk:'garden',s01:'garden',gard:'garden',ruth:'square',crowd:'square'};
export const OPT=O,SET=PLACE[O]||'hill';
export const POND=SET==='pond',GARDEN=SET==='garden',SQUARE=SET==='square',HILL=SET==='hill',FLAT=!HILL;
