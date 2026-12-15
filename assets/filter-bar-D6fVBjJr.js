import{r as i,j as e}from"./jsx-runtime-B609uPQU.js";import{b as m,d as o,I as l}from"./input-DrTqiJO6.js";import{c as x}from"./useRenderElement-C4Jwk4m1.js";/**
 * @license lucide-react v1.73.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const n={name:"search",size:24,node:[["path",{d:"m21 21-4.34-4.34",key:"14j7rj"}],["circle",{cx:"11",cy:"11",r:"8",key:"4ej97u"}]]};n.node;const p=x(n);function f({children:r}){const t=i.Children.toArray(r);return e.jsx("div",{className:"-mx-1 mb-3 -mt-1 flex flex-wrap items-center gap-3 overflow-hidden px-1 py-1",children:t.map((a,s)=>e.jsx("div",{className:"relative flex items-center has-[>.ml-auto]:ml-auto",children:a},s))})}function j({value:r,onChange:t,placeholder:a,minWidth:s="16rem"}){return e.jsxs(m,{className:"max-w-full text-sm",style:{width:`max(${s}, calc(${a.length}ch + 4.5rem + 2px))`},children:[e.jsx(o,{children:e.jsx(p,{})}),e.jsx(l,{type:"search",value:r,onChange:c=>t(c.target.value),placeholder:a,"aria-label":a})]})}export{f as F,j as S,p as a};
