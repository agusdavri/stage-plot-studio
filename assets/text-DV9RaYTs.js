function p(n){return String(n??"").replace(/[→⟶]/g,"->").replace(/[←]/g,"<-").replace(/[≥]/g,">=").replace(/[≤]/g,"<=").replace(/[Ø⌀]/g,"Ø").replace(/[“”]/g,'"').replace(/[‘’]/g,"'").replace(/\s/g,e=>e===`
`?`
`:" ").split("").filter(e=>{const r=e.charCodeAt(0);return e===`
`||r>=32&&r<=126||r>=160&&r<=255||"€–—•…".includes(e)}).join("")}export{p};
