import{j as c}from"./jsx-runtime-B609uPQU.js";import{B as d}from"./button-DSpILJnR.js";import{c as p}from"./useRenderElement-CvB21wcK.js";/**
 * @license lucide-react v1.73.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const i={name:"download",size:24,node:[["path",{d:"M12 15V3",key:"m9g1x1"}],["path",{d:"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4",key:"ih7n3h"}],["path",{d:"m7 10 5 5 5-5",key:"brsn70"}]]};i.node;const u=p(i);function s(e){const t=String(e);return/[",\n]/.test(t)?`"${t.replaceAll('"','""')}"`:t}function h(e,t){return[t.map(n=>s(n.header)).join(","),...e.map(n=>t.map(o=>s(o.value(n))).join(","))].join(`\r
`)}function j({name:e,build:t,disabled:n=!1}){function o(){const l=new Date().toISOString().slice(0,10),r=URL.createObjectURL(new Blob([t()],{type:"text/csv;charset=utf-8"})),a=document.createElement("a");a.href=r,a.download=`${e}-${l}.csv`,a.click(),URL.revokeObjectURL(r)}return c.jsxs(d,{variant:"plain",onClick:o,disabled:n,children:[c.jsx(u,{size:18})," Export CSV"]})}export{u as D,j as E,h as b};
