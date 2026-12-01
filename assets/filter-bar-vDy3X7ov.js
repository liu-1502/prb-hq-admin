import{r as n,j as e}from"./index-B0XgRmbS.js";import{a as i,c as o,I as m}from"./input-BN94jHfP.js";import{c as p}from"./useRenderElement-COzkwiOF.js";/**
 * @license lucide-react v1.73.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const c={name:"search",size:24,node:[["path",{d:"m21 21-4.34-4.34",key:"14j7rj"}],["circle",{cx:"11",cy:"11",r:"8",key:"4ej97u"}]]};c.node;const l=p(c);function d({children:r}){const t=n.Children.toArray(r);return e.jsx("div",{className:"mb-4 flex flex-wrap items-center gap-3",children:t.map((a,s)=>e.jsxs(n.Fragment,{children:[s>0&&e.jsx("span",{"aria-hidden":"true",className:"h-6 w-px self-center bg-line-hair max-sm:hidden"}),a]},s))})}function j({children:r}){return e.jsx("div",{className:"flex flex-wrap items-center gap-3",children:r})}function f({value:r,onChange:t,placeholder:a}){return e.jsxs(i,{className:"w-64",children:[e.jsx(o,{children:e.jsx(l,{})}),e.jsx(m,{type:"search",value:r,onChange:s=>t(s.target.value),placeholder:a,"aria-label":a})]})}export{d as F,f as S,j as a};
