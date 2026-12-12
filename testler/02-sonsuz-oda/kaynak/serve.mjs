import {createServer} from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
export const home=fileURLToPath(new URL('.',import.meta.url));
process.chdir(home);
export function serve(port=0,sink){
 const srv=createServer((req,res)=>{
  const url=new URL(req.url,'http://127.0.0.1');
  if(sink && req.method==='POST') return sink(req,res,url.pathname);
  const base=url.pathname==='/'?'index.html':url.pathname.slice(1);
  if(!/^(index\.html|src\/[^/]+\.js|assets\/[\w.-]+|node_modules\/three\/build\/three\.[a-z.]+js)$/.test(base)||!fs.existsSync(base)){
   res.writeHead(404);return res.end();
  }
  res.writeHead(200,{'Content-Type':({'.html':'text/html','.js':'text/javascript'})[path.extname(base)]||'application/octet-stream','Cache-Control':'no-cache'});
  fs.createReadStream(base).pipe(res);
 });
 return new Promise(ok=>srv.listen(port,'127.0.0.1',()=>ok({srv,url:'http://127.0.0.1:'+srv.address().port+'/'})));
}
if(process.argv[1]===fileURLToPath(import.meta.url)) console.log((await serve(+process.argv[2]||4182)).url);
