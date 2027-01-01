/* Arithmetic only. No eval or Function. Shared by the site and offline copy. */
(function(global){
  function evaluate(source){
    const text=String(source).replaceAll('×','*').replaceAll('÷','/').replaceAll('−','-').replaceAll(',','.');
    if(text.length>512) throw Error('Operación demasiado larga');
    const tokens=[]; let i=0;
    while(i<text.length){
      if(/\s/.test(text[i])){i++;continue}
      const n=text.slice(i).match(/^(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?/);
      if(n){tokens.push(Number(n[0]));i+=n[0].length;continue}
      if('+-*/()'.includes(text[i])){tokens.push(text[i++]);continue}
      throw Error('Carácter no válido');
    }
    let p=0;
    function atom(){
      const t=tokens[p++];
      if(typeof t==='number') return t;
      if(t==='+'||t==='-') return (t==='-'?-1:1)*atom();
      if(t==='('){const v=expr();if(tokens[p++]!==')')throw Error('Falta cerrar paréntesis');return v}
      throw Error('Número esperado');
    }
    function term(){let v=atom();while(tokens[p]==='*'||tokens[p]==='/'){const op=tokens[p++],r=atom();if(op==='/'&&r===0)throw Error('No se puede dividir entre cero');v=op==='*'?v*r:v/r}return v}
    function expr(){let v=term();while(tokens[p]==='+'||tokens[p]==='-'){const op=tokens[p++],r=term();v=op==='+'?v+r:v-r}return v}
    const result=expr();
    if(p!==tokens.length||!Number.isFinite(result))throw Error('Operación no válida');
    return Number(result.toPrecision(14));
  }
  global.CronoCalculate=evaluate;
  if(typeof document==='undefined')return;
  const root=document.getElementById('tool-calculadora');
  if(!root)return;
  const input=root.querySelector('[data-expr]'),out=root.querySelector('output');
  function calc(){try{const result=evaluate(input.value);input.value=String(result);out.textContent=String(result)}catch(e){out.textContent=e.message||'Operación no válida'}}
  root.querySelectorAll('[data-key]').forEach(b=>b.onclick=()=>{
    const k=b.dataset.key;
    if(k==='=')calc();
    else if(k==='C'){input.value='';out.textContent=''}
    else if(k==='⌫')input.value=input.value.slice(0,-1);
    else if(input.value.length<512)input.value+=k;
  });
  input.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();calc()}});
})(globalThis);
