import{j as o}from"./index-B0XgRmbS.js";import{B as x}from"./button-DwqNrEYU.js";import{a as w}from"./tooltip-Q6c64LUP.js";import{c as a,a as k}from"./useRenderElement-COzkwiOF.js";import{R as f}from"./rotate-ccw-clock-D6n9uRuq.js";import{P as g}from"./pencil-ez0jN0Ll.js";/**
 * @license lucide-react v1.73.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const d={name:"archive-arrow-up",size:24,node:[["rect",{width:"20",height:"5",x:"2",y:"3",rx:"1",key:"1wp1u1"}],["path",{d:"M4 8v11a2 2 0 0 0 2 2h2",key:"tvwodi"}],["path",{d:"M20 8v11a2 2 0 0 1-2 2h-2",key:"1gkqxj"}],["path",{d:"m9 15 3-3 3 3",key:"1pd0qc"}],["path",{d:"M12 12v9",key:"192myk"}]],aliases:["archive-restore"]};d.node;const z=a(d);/**
 * @license lucide-react v1.73.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const h={name:"archive",size:24,node:[["rect",{width:"20",height:"5",x:"2",y:"3",rx:"1",key:"1wp1u1"}],["path",{d:"M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8",key:"1s80jp"}],["path",{d:"M10 12h4",key:"a56b0p"}]]};h.node;const _=a(h);/**
 * @license lucide-react v1.73.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const p={name:"chef-hat",size:24,node:[["path",{d:"M10 11v5",key:"urfl79"}],["path",{d:"M14 11v5",key:"w9lfkh"}],["path",{d:"M6 12.65c0-.457-.316-.844-.727-1.041A4 4 0 017.52 4.034a1.53 1.53 0 001.367-.547 4 4 0 016.225 0 1.53 1.53 0 001.367.547 4 4 0 012.248 7.575c-.411.197-.727.584-.727 1.04V19a2 2 0 01-2 2H8a2 2 0 01-2-2z",key:"1dq1bt"}],["path",{d:"M6 16h12",key:"u522kt"}]]};p.node;const M=a(p);/**
 * @license lucide-react v1.73.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const y={name:"eye",size:24,node:[["path",{d:"M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0",key:"1nclc0"}],["circle",{cx:"12",cy:"12",r:"3",key:"1v7zrd"}]]};y.node;const b=a(y);/**
 * @license lucide-react v1.73.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const m={name:"messages-square",size:24,node:[["path",{d:"M16 10a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 14.286V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z",key:"1n2ejm"}],["path",{d:"M20 9a2 2 0 0 1 2 2v10.286a.71.71 0 0 1-1.212.502l-2.202-2.202A2 2 0 0 0 17.172 19H10a2 2 0 0 1-2-2v-1",key:"1qfcsi"}]]};m.node;const A=a(m);/**
 * @license lucide-react v1.73.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const v={name:"pause",size:24,node:[["rect",{x:"14",y:"3",width:"5",height:"18",rx:"1",key:"kaeet6"}],["rect",{x:"5",y:"3",width:"5",height:"18",rx:"1",key:"1wsw3u"}]]};v.node;const j=a(v);/**
 * @license lucide-react v1.73.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const l={name:"play",size:24,node:[["path",{d:"M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z",key:"10ikf1"}]]};l.node;const R=a(l),C={review:null,view:b,edit:g,archive:_,restore:z,history:f,conversation:A,pause:j,resume:R,recipes:M},D={review:"Review",view:"View",edit:"Edit",archive:"Archive",restore:"Restore",history:"History",conversation:"Conversation",pause:"Pause",resume:"Resume",recipes:"Recipes"},q=new Set(["edit","archive","restore"]);function E({kind:e,label:r=D[e],className:u,...s}){const n=C[e],t=q.has(e),i=e==="view",c=o.jsxs(x,{variant:e==="review"?"primary":"plain",size:"compact",className:k("gap-1.5 px-2.5",e!=="review"&&"hover:bg-accent-tint-97 active:bg-accent-tint-95 data-popup-open:bg-accent-tint-97",e==="archive"&&"border-error-line text-error-text hover:bg-error-bg-soft active:bg-error-bg-soft",t&&"size-8 px-0 max-sm:in-data-[layout=cards]:w-auto max-sm:in-data-[layout=cards]:px-2.5",i&&"sm:in-data-[layout=cards]:size-8 sm:in-data-[layout=cards]:px-0",u),"aria-label":t||i?s["aria-label"]??r:s["aria-label"],...s,children:[n!==null&&o.jsx(n,{size:16,"aria-hidden":"true"}),o.jsx("span",{className:t?"hidden max-sm:in-data-[layout=cards]:inline":i?"sm:in-data-[layout=cards]:hidden":void 0,children:r})]});return t?o.jsx(w,{content:r,children:c}):c}export{E as R};
