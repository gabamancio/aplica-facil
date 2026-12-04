// Medicao independente com Node.js, NAO substitui nem simula k6.
// Executa um lote de 50 logins simultaneos em uma instancia isolada da API.
const { spawn } = require('node:child_process');
const { mkdtempSync, rmSync } = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const temp = mkdtempSync(path.join(os.tmpdir(), 'aplica-bench-'));
const port = 38000 + Math.floor(Math.random() * 12000);
const base = `http://127.0.0.1:${port}`;
const server = spawn(process.execPath, [path.join(__dirname,'../backend/server.js')], {
  env: { ...process.env, PORT: String(port), DATA_FILE: path.join(temp,'dados.json') }, stdio: ['ignore','pipe','pipe']
});
async function post(route, body) { return fetch(base+route, { method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body) }); }
async function main() {
  await new Promise((resolve,reject)=>{ server.stdout.on('data', c => { if(String(c).includes('no ar'))resolve(); });server.on('exit',code=>reject(new Error(`Servidor encerrou ${code}`)));setTimeout(()=>reject(new Error('Timeout ao iniciar')),8000);});
  const user = { nome:'Teste Isolado de Carga',telefone:'79999009002',pin:'741852' };
  const registered = await post('/auth/cadastrar',user);
  assert.equal(registered.status,201);
  const n = Number(process.env.BENCH_CLIENTS || 50);
  const start = performance.now();
  const results = await Promise.all(Array.from({length:n},async()=>{
    const begin=performance.now();
    try {const r=await post('/auth/entrar',{telefone:user.telefone,pin:user.pin});return {status:r.status,ms:performance.now()-begin};}
    catch(err){return {status:0,ms:performance.now()-begin,error:String(err)};}
  }));
  const duration = performance.now()-start;
  const times=results.map(r=>r.ms).sort((a,b)=>a-b);
  const count=results.filter(r=>r.status===200).length;
  const metrics={ferramenta:'Node.js fetch - benchmark simples, nao k6',cenario:'50 logins HTTP disparados simultaneamente contra servidor local isolado',data:new Date().toISOString(),requisicoes:n,sucesso_http_200:count,falhas:n-count,taxa_erro_percentual:Number(((n-count)/n*100).toFixed(2)),latencia_media_ms:Number((times.reduce((a,b)=>a+b,0)/n).toFixed(2)),latencia_p95_ms:Number(times[Math.ceil(.95*n)-1].toFixed(2)),duracao_total_segundos:Number((duration/1000).toFixed(2)),throughput_aproximado_req_seg:Number((n/(duration/1000)).toFixed(2)),nota:'Lote de requisicoes simultaneas sem ramp-up, nao reproduz o cenario k6 de 65 segundos nem comprova escalabilidade.'};
  fs.mkdirSync(path.join(__dirname,'../relatorios'),{recursive:true});
  fs.writeFileSync(path.join(__dirname,'../relatorios/benchmark-node.json'),JSON.stringify(metrics,null,2));
  console.log(JSON.stringify(metrics,null,2));
  assert.equal(count,n,'Nem todos os logins foram aprovados');
}
main().catch(err=>{console.error(err);process.exitCode=1;}).finally(()=>{server.kill();rmSync(temp,{force:true,recursive:true});});
