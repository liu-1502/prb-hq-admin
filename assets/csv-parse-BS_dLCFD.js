import{c}from"./useRenderElement-CvB21wcK.js";/**
 * @license lucide-react v1.73.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const n={name:"upload",size:24,node:[["path",{d:"M12 3v12",key:"1x0j5s"}],["path",{d:"m17 8-5-5-5 5",key:"7q97r8"}],["path",{d:"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4",key:"ih7n3h"}]]};n.node;const f=c(n);function h(i){const l=[];let o=[],t="",r=!1;const a=i.replace(/^﻿/,"");for(let s=0;s<a.length;s++){const e=a[s];r?e==='"'&&a[s+1]==='"'?(t+='"',s++):e==='"'?r=!1:t+=e:e==='"'?r=!0:e===","?(o.push(t),t=""):e===`
`||e==="\r"?(e==="\r"&&a[s+1]===`
`&&s++,o.push(t),l.push(o),o=[],t=""):t+=e}return o.push(t),l.push(o),l.filter(s=>s.some(e=>e.trim()!==""))}export{f as U,h as p};
