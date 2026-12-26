// Painted light: named moments of the day, and mixtures of them.
import * as T from '../vendor/three.module.js';
import {U} from './glsl.js';
import {S as SKY} from './sky.js';
import {hex,lerp,clamp} from './m.js';
export const LOOK={
 day:{day:1,zen:['#2f76d2',1],mid:['#78b4ec',1],hor:['#d6e8f0',1],key:['#ffe4b8',1.60],sky:['#a4c0f4',.82],gnd:['#8f8a5c',.62],rim:['#fff0d0',1.7],fill:['#ffe0c4',.17],sg:['#ffd890',.25],mg:['#8080a0',0],mist:['#e8f0f4',1],cl:['#ffffff',1.05],cs:['#a8bce0',.95],ce:['#fff4e0',.6],sun:[193,37],moon:[20,-40],star:0,sunI:1,moonI:0,haze:.0005,fog:[3,5,.003],cloud:.72,lamp:0},
 warm:{day:1,zen:['#4a7fc8',1],mid:['#a9bfe0',1],hor:['#ffe0b0',1],key:['#ffc278',1.85],sky:['#a8b4e6',.72],gnd:['#a08458',.62],rim:['#ffd9a0',2.0],fill:['#ffd0a8',.16],sg:['#ffb060',.35],mg:['#8080a0',0],mist:['#ffe6c4',1],cl:['#fff0d8',1.1],cs:['#a8a4d0',.9],ce:['#ffdca0',.9],sun:[236,24],moon:[20,-40],star:0,sunI:1,moonI:0,haze:.0007,fog:[3,5,.004],cloud:.6,lamp:.1},
 // blue hour: the sun is gone, a warm stripe is left in the west, the lamps are on, a big moon comes up
 blue:{day:.40,zen:['#14235e',1],mid:['#3d4f9e',1],hor:['#e58a78',.92],key:['#b9c2ff',.62],sky:['#6476cc',.70],gnd:['#4a4270',.52],rim:['#ffb08a',1.5],fill:['#b9b0ff',.34],sg:['#ff7a50',.30],mg:['#93a4ff',.16],mist:['#6a62a0',.9],cl:['#d79ab8',.75],cs:['#3a3f80',.85],ce:['#ff9a80',.8],sun:[250,-5],moon:[60,16],star:.55,sunI:0,moonI:.85,haze:.0016,fog:[4,5,.006],cloud:.55,lamp:1},
 night:{day:0,zen:['#060a2a',1],mid:['#131d58',1],hor:['#3a4090',1],key:['#8fb2ff',1.15],sky:['#4458b8',.30],gnd:['#1d2656',.30],rim:['#b8ccff',1.15],fill:['#a9bcff',.47],sg:['#000000',0],mg:['#7f94ff',.26],mist:['#3a4590',.62],cl:['#aab8f4',.42],cs:['#1b2458',.62],ce:['#dfe6ff',.85],sun:[169,-20],moon:[2,12.5],star:1,sunI:0,moonI:1,haze:.0019,fog:[3,6,.0045],cloud:.30,lamp:1}};
const KC=['zen','mid','hor','key','sky','gnd','rim','fill','sg','mg','mist','cl','cs','ce'],KN=['day','star','sunI','moonI','haze','cloud','lamp'];
const lin=L=>{const o={};for(const k of KC)o[k]=hex(...L[k]);for(const k of KN)o[k]=L[k];o.sun=L.sun;o.moon=L.moon;o.fog=L.fog;return o;};
export const mixLook=(a,b,u)=>{const A=a.lin?a:lin(a),C=b.lin?b:lin(b),o={lin:1};u=clamp(u);for(const k of KC)o[k]=A[k].map((v,i)=>lerp(v,C[k][i],u));for(const k of KN)o[k]=lerp(A[k],C[k],u);for(const k of ['sun','moon','fog'])o[k]=A[k].map((v,i)=>lerp(v,C[k][i],u));return o;};
const dir=(az,el)=>{az*=Math.PI/180;el*=Math.PI/180;return new T.Vector3(Math.sin(az)*Math.cos(el),Math.sin(el),-Math.cos(az)*Math.cos(el));};
const UN={zen:'uZen',mid:'uMid',hor:'uHor',key:'uKeyCol',sky:'uSkyAmb',gnd:'uGndAmb',rim:'uRim',fill:'uFillC',sg:'uSunGlow',mg:'uMoonGlow',mist:'uMistCol'},UK={cl:'uCLit',cs:'uCSh',ce:'uCEdge'};
export function setLight(L,o={}){const l=L.lin?L:lin(L);for(const k in UN)U[UN[k]].value.set(...l[k]);for(const k in UK)SKY[UK[k]].value.set(...l[k]);U.uDay.value=l.day;const s=dir(...l.sun),m=dir(...l.moon);U.uSunDir.value.copy(s);U.uMoonDir.value.copy(m);U.uKeyDir.value.copy(o.key?dir(...o.key):l.sun[1]>1?s:m).normalize();SKY.uStar.value=l.star;SKY.uSunI.value=l.sunI;SKY.uMoonI.value=l.moonI;SKY.uCloud.value=l.cloud;U.uHaze.value=l.haze;U.uMist.value.set(...l.fog);U.uLampOn.value=l.lamp;return l;}
