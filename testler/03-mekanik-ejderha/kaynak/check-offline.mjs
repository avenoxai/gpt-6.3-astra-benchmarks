import {chromium} from 'playwright-core';
const browser=await chromium.launch({executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--use-angle=metal','--ignore-gpu-blocklist','--enable-webgl']});
try{
  const p=await browser.newPage({viewport:{width:1280,height:720},offline:true});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.toString()));
  p.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())});
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('external request')});
  await p.goto(new URL('Daybreak.html',import.meta.url).href);
  await p.waitForFunction(()=>window.READY&&window.state?.spread===0);
  await p.mouse.move(218,306);
  await p.waitForTimeout(760);
  const report={before:await p.evaluate(()=>window.state)};
  await p.mouse.click(218,306);
  await p.waitForFunction(()=>window.state.rise>.995&&window.state.spread>.999);
  report.open=await p.evaluate(()=>window.state);
  await p.screenshot({path:'checks/offline.png'});
  await p.waitForFunction(()=>window.state.a>15&&window.state.rise===0&&window.state.spread===0);
  report.reset=await p.evaluate(()=>window.state);
  await p.keyboard.press('Space');
  await p.waitForFunction(()=>window.state.a<1);
  report.replay=await p.evaluate(()=>window.state);report.errors=errors;
  console.log(JSON.stringify(report,null,2));
  if(errors.length)throw Error('offline test failed')
}finally{await browser.close()}
