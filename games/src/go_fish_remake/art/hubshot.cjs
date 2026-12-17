const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1920,height:1080}});
 await p.goto('file:///tmp/gf_tools/go_fish_trench_v9_mult.html');await p.waitForTimeout(2500);
 await p.addStyleTag({content:'.rk-over,#sz-back,.sz-back,.sz-fs,[class*=fshint],a{display:none!important}'});
 await p.waitForTimeout(300);
 await p.locator('#fh-canvas').screenshot({path:'/tmp/gf_tools/hub_scene.png'}); await b.close();})();
