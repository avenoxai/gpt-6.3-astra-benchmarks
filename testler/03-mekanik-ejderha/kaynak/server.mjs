import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
export const root = fileURLToPath(new URL('.',import.meta.url));
export function serve(port=0) {
  return new Promise((resolve,reject)=>{
    const s=http.createServer((req,res)=>{
      const p=decodeURIComponent(req.url.split('?')[0]);
      const f=path.resolve(root,'.'+(p==='/'?'/index.html':p));
      if(p==='/favicon.ico'){res.writeHead(204);res.end();return}
      if(!f.startsWith(root)||!fs.existsSync(f)||!fs.statSync(f).isFile()){ res.writeHead(404); res.end();return }
      res.writeHead(200,{'content-type':({'.js':'text/javascript','.html':'text/html','.json':'application/json'})[path.extname(f)]||'application/octet-stream','cache-control':'no-store'});
      fs.createReadStream(f).pipe(res)
    }).on('error',reject).listen(port,'127.0.0.1',()=>resolve(s))
  })
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const s=await serve(Number(process.env.PORT||4163));console.log('http://127.0.0.1:'+s.address().port)
}
