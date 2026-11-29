const {chromium}=require('playwright');const jobs=require(process.argv[2]);
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1920,height:1080}});
for(const [h,f] of jobs){await p.goto('file://'+h);await p.waitForTimeout(500);await p.screenshot({path:f})}await b.close()})();
