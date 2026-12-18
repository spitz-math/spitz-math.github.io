// shared mock: script.google.com -> nested frame on n-test-script.googleusercontent.com (like Apps Script)
module.exports = async function mock(page, state) {
  await page.route(/script\.google\.com|googleusercontent\.com/, async r => {
    const req = r.request(), u = new URL(req.url());
    if (u.hostname === 'script.google.com' && req.method() === 'GET')
      return r.fulfill({ contentType: 'text/html', body: `<iframe src="https://n-test-0lu-script.googleusercontent.com/b${u.search}"></iframe>` });
    if (u.pathname === '/b') {
      const m = state.hello(u.searchParams.get('nonce'), u.searchParams.get('mode'));
      const o = JSON.stringify(u.searchParams.get('origin'));
      return r.fulfill({ contentType: 'text/html', body: `<script>window.top.postMessage(${JSON.stringify(m)},${o});try{if(window.top.opener)window.top.opener.postMessage(${JSON.stringify(m)},${o})}catch(e){}if(${!!m.ok})window.addEventListener('message',async ev=>{const q=ev.data;if(ev.origin!==${o}||!q||q.type!=='spitz-profile-call'||q.nonce!==${JSON.stringify(m.nonce)})return;try{const res=await (await fetch('/api',{method:'POST',body:JSON.stringify(q.req)})).json();if(res.__drop)return;ev.source.postMessage({type:'spitz-profile-reply',nonce:q.nonce,id:q.id,res},${o})}catch(e){}})</script>` });
    }
    if (u.pathname === '/api') {
      const out = await state.api(JSON.parse(req.postData()));
      if (out === 'ABORT') return r.abort();
      return r.fulfill({ contentType: 'application/json', body: JSON.stringify(out) });
    }
    return r.abort();
  });
};
