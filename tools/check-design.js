// Design check: renders every page at desktop (1280px) and phone (390px) width and compares it,
// pixel by pixel, with the screenshots of the final mockup in reference/screens.
// Pages are checked as users see them, with the JavaScript running on fresh (sample) data.
// Run from the project folder:  npm run check
// Refresh the screenshots (only when the design itself is meant to change):  npm run check:update
const {chromium}=require('playwright');
const fs=require('fs');const path=require('path');
const root=path.resolve(__dirname,'..');const refDir=path.join(root,'reference','screens');
const update=process.argv.includes('--update');
// Each page and the reference screenshot it must match. subject.html shows any subject by id,
// so it is checked with Physics against the Physics page's reference.
const pages=[['index.html','index'],['subjects.html','subjects'],['add-subject.html','add-subject'],
  ['subject-mathematics.html','subject-mathematics'],['subject-physics.html','subject-physics'],['subject-chemistry.html','subject-chemistry'],
  ['subject.html?id=phys','subject-physics'],['revise.html','revise'],['preferences.html','preferences']];
const sizes=[{name:'desktop',width:1280,height:900,mobile:false},{name:'phone',width:390,height:844,mobile:true}];

async function capture(browser,file,size){
  const ctx=await browser.newContext({viewport:{width:size.width,height:size.height},deviceScaleFactor:2,isMobile:size.mobile,hasTouch:size.mobile});
  // The sample data is laid out around today; check it on the mockup's own day.
  await ctx.clock.setFixedTime(new Date('2026-10-28T12:00:00'));
  const page=await ctx.newPage();const errors=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('requestfailed',r=>errors.push('could not load '+r.url()));
  const [name,query]=file.split('?');
  await page.goto('file://'+path.join(root,name)+(query?'?'+query:''),{waitUntil:'networkidle'});
  // Let fonts load and the page settle before capturing.
  await page.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))});
  await page.waitForTimeout(300);
  // The phone tab bar is fixed to the screen; pin it to the page bottom so a full-page capture shows it once.
  if(size.mobile)await page.addStyleTag({content:'body{position:relative}.bottom{position:absolute!important}'});
  const shot=await page.screenshot({fullPage:true});
  const scrollWidth=await page.evaluate(()=>document.documentElement.scrollWidth);
  await ctx.close();
  return {shot,scrollWidth,errors};
}

const compare=(page,ref,shot)=>page.evaluate(async([a,b])=>{
  const load=s=>new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.src=s});const [x,y]=await Promise.all([load(a),load(b)]);
  if(x.width!==y.width||x.height!==y.height)return `different size: ${y.width}x${y.height}, expected ${x.width}x${x.height}`;
  const px=i=>{const c=document.createElement('canvas');c.width=i.width;c.height=i.height;const t=c.getContext('2d');t.drawImage(i,0,0);return t.getImageData(0,0,i.width,i.height).data};
  const da=px(x),db=px(y);let d=0;for(let k=0;k<da.length;k+=4)if(da[k]!==db[k]||da[k+1]!==db[k+1]||da[k+2]!==db[k+2])d++;
  return d?`${d} pixels differ`:'match';
},['data:image/png;base64,'+fs.readFileSync(ref).toString('base64'),'data:image/png;base64,'+shot.toString('base64')]);

(async()=>{
  const browser=await chromium.launch();const cmp=await browser.newPage();let failed=0;
  for(const size of sizes)for(const [file,refName] of pages){
    const ref=path.join(refDir,`${refName}-${size.name}.png`);
    let {shot,scrollWidth,errors}=await capture(browser,file,size);
    let result;
    if(update||!fs.existsSync(ref)){
      if(file.includes('?'))continue;
      fs.writeFileSync(ref,shot);result='reference saved';
    }else{
      result=await compare(cmp,ref,shot);
      // Text edges are occasionally rasterised differently between loads. A real design change fails both attempts.
      if(result!=='match'){({shot,scrollWidth,errors}=await capture(browser,file,size));const second=await compare(cmp,ref,shot);if(second==='match')result='match';else result=second;}
    }
    if(scrollWidth>size.width)result+=`, scrolls sideways (${scrollWidth}px)`;
    if(errors.length)result+=', '+errors.join('; ');
    const ok=result==='match'||result==='reference saved';if(!ok)failed++;
    console.log(`${ok?'ok  ':'FAIL'} ${size.name.padEnd(8)}${file.padEnd(26)}${result}`);
  }
  await browser.close();
  console.log(failed?`\n${failed} check(s) failed`:'\nAll pages match the final design.');
  process.exit(failed?1:0);
})();
