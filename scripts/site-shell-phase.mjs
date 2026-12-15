// Capture-only pixel phase stabilization. Production DOM and CSS are never changed.
// The original screenshots and read-only diagnostics remain separate evidence.
export async function shellContract(page, selector) {
  return page.locator(selector).evaluate(root => {
    const r = root.getBoundingClientRect();
    const rect = e => { if(!e.getClientRects().length)return {x:0,y:0,width:0,height:0}; const b=e.getBoundingClientRect(); return {x:b.x-r.x,y:b.y-r.y,width:b.width,height:b.height}; };
    const style = (e,pseudo) => { const s=getComputedStyle(e,pseudo); return Object.fromEntries([...s].map(k=>[k,s.getPropertyValue(k).replaceAll(location.origin,'http://visual-origin.invalid')])); };
    const siblingGap=direction=>{let e=root[direction];while(e){const b=e.getBoundingClientRect();if(b.width&&b.height)return direction==='previousElementSibling'?r.top-b.bottom:b.top-r.bottom;e=e[direction];}return null;};
    const ancestors=[];for(let e=root.parentElement;e;e=e.parentElement){const styles=style(e);for(const k of ['height','block-size','transform-origin','perspective-origin'])delete styles[k];ancestors.push({tag:e.tagName,styles});}
    return {html:root.outerHTML, x:r.x,width:r.width,height:r.height,previousGap:siblingGap('previousElementSibling'),nextGap:siblingGap('nextElementSibling'),ancestors,
      nodes:[root,...root.querySelectorAll('*')].map(e=>({tag:e.tagName,rect:rect(e),style:style(e),before:style(e,'::before'),after:style(e,'::after'),scrollWidth:e.scrollWidth,clientWidth:e.clientWidth,scrollHeight:e.scrollHeight,clientHeight:e.clientHeight}))};
  });
}

// A narrowly bounded fixed overlay remains visible at its original viewport
// coordinates. Its complete paint/DOM contract is compared, never masked.
async function fixedOverlayContract(page) {
  return page.evaluate(() => {
    const e=document.querySelector('#scrollTopBtn'),footer=document.querySelector('footer.site-footer');
    if(!e)return null;
    const s=getComputedStyle(e);
    if(s.display==='none'||s.visibility!=='visible'||Number(s.opacity)===0)return null;
    const fail=()=>{throw Error('Footer phase capture ineligible: unsupported fixed overlay');};
    if(document.querySelectorAll('#scrollTopBtn').length!==1||e.tagName!=='BUTTON'||e.parentElement!==document.body||footer.nextElementSibling!==e||e.children.length||s.position!=='fixed')fail();
    const transform=st=>st.transform!=='none'||(st.translate&&st.translate!=='none')||(st.rotate&&st.rotate!=='none')||(st.scale&&st.scale!=='none');
    for(let a=e;a;a=a.parentElement){const st=getComputedStyle(a);if(transform(st)||st.filter!=='none'||st.perspective!=='none'||st.clipPath!=='none'||st.maskImage!=='none'||(st.backdropFilter&&st.backdropFilter!=='none')||(st.zoom&&Number(st.zoom)!==1))fail();}
    const styles=st=>Object.fromEntries([...st].map(k=>[k,st.getPropertyValue(k).replaceAll(location.origin,'http://visual-origin.invalid')]));
    const pseudo={};for(const name of ['::before','::after','::first-letter','::marker']){const ps=getComputedStyle(e,name);pseudo[name]=styles(ps);if(['::before','::after','::marker'].includes(name)&&!['none','normal'].includes(ps.content))fail();}
    const letter=getComputedStyle(e,'::first-letter');if(['fontSize','fontFamily','fontWeight','fontStyle','textShadow'].some(k=>letter[k]!==s[k]))fail();
    if(s.offsetPath!=='none'||s.backgroundImage!=='none'||s.borderImageSource!=='none'||(s.webkitBoxReflect&&s.webkitBoxReflect!=='none')||s.writingMode!=='horizontal-tb')fail();
    const r=e.getBoundingClientRect();
    if(r.width<=0||r.height<=0||r.left<0||r.top<0||r.right>innerWidth||r.bottom>innerHeight||e.scrollWidth>e.clientWidth||e.scrollHeight>e.clientHeight)fail();
    for(const node of e.childNodes){if(node.nodeType===Node.TEXT_NODE&&node.textContent.trim()){const range=document.createRange();range.selectNodeContents(node);for(const t of range.getClientRects())if(t.left<r.left||t.right>r.right||t.top<r.top||t.bottom>r.bottom)fail();}}
    return {html:e.outerHTML,style:styles(s),pseudo,viewport:{width:innerWidth,height:innerHeight},rect:{x:r.x,y:r.y,width:r.width,height:r.height}};
  });
}

// Read-only native layout evidence for a narrow generated-arrow paint class.
// The CDP session lives with this disposable page. Chromium can briefly
// clear the automation target's pointer/hover state when a secondary session
// detaches; doing so between screenshots can reselect a responsive image.
const textPseudoSessions=new WeakMap();
function textPseudoSession(page) {
  let session=textPseudoSessions.get(page);
  if(!session) {
    session=page.context().newCDPSession(page);
    textPseudoSessions.set(page,session);
  }
  return session;
}
async function proveTextPseudos(page, requests) {
  const session=await textPseudoSession(page);
  const {root}=await session.send('DOM.getDocument');
  const {documents,strings}=await session.send('DOMSnapshot.captureSnapshot',{computedStyles:[]});
  if(documents.length!==1)return [];
  const d=documents[0], proved=[];
  for(const request of requests){
    const {nodeId}=await session.send('DOM.querySelector',{nodeId:root.nodeId,selector:request.selector});
    if(!nodeId)continue;
    const {node}=await session.send('DOM.describeNode',{nodeId,depth:1});
    const matches=(node.pseudoElements??[]).filter(x=>x.pseudoType===request.pseudo.slice(2));
    if(matches.length!==1)continue;
    const id=d.nodes.backendNodeId.indexOf(matches[0].backendNodeId);
    if(id<0)continue;
    const owner=(n)=>{while(n>=0&&n!==id)n=d.nodes.parentIndex[n];return n===id;};
    const layout=d.layout.nodeIndex.flatMap((n,k)=>owner(n)?[k]:[]);
    if(!layout.length)continue;
    const text=d.textBoxes.layoutIndex.flatMap((n,k)=>layout.includes(n)?[k]:[]);
    if(!text.length||text.some(k=>strings[d.layout.text[d.textBoxes.layoutIndex[k]]]!==request.glyph))continue;
    const rects=[...layout.map(k=>d.layout.bounds[k]),...text.map(k=>d.textBoxes.bounds[k])];
    if(rects.some(x=>x.length!==4||x.some(y=>!Number.isFinite(y))||x[2]<0||x[3]<0))continue;
    // Layout bounds include the border box and native generated text runs.
    // Surround them with a conservative four-em glyph/raster guard. Only
    // ordinary unshadowed arrows can use this, at both measured phases.
    const pad=4*request.font+2;
    const bottom=Math.max(...rects.map(x=>x[1]+x[3]))+pad;
    const clearance=request.footerTop-bottom;
    if(clearance>0)proved.push({selector:request.selector,pseudo:request.pseudo,glyph:request.glyph,font:request.font,clearance});
  }
  return proved;
}

// Eligibility is deliberately fail-closed. External paint must not disappear
// from the capture when its origin shifts. Pointer events do not determine
// painted visibility; computed geometry and paint bounds are checked below.
export async function assertIndependentFooter(page, selector='footer.site-footer', fixedOverlay=false) {
  const evidence=await page.locator(selector).evaluate((root,fixedOverlay) => {
    const issues=[],boundedPseudos=[],flowShadows=[],textRequests=[];
    const label=e=>`${e.tagName.toLowerCase()}${e.id?'#'+e.id:''}${[...e.classList].map(c=>'.'+c).join('')}`;
    const original=root.getBoundingClientRect();
    // Check the union of the original and exact subpixel-shifted paint region.
    const documentY=original.y+scrollY, dy=Math.ceil(documentY)-documentY;
    const area={left:original.left, right:original.right, top:original.top+Math.min(0,dy), bottom:original.bottom+Math.max(0,dy)};
    // Playwright's DPR-1 screenshot rounds its clip to integral edges.
    // Require an additional one-pixel clearance for stationary sticky paint.
    const intersects=(r,fringe=0)=>r.left<area.right+fringe && r.right>area.left-fringe && r.top<area.bottom+fringe && r.bottom>area.top-fringe;
    const hasTransform=s=>s.transform!=='none' || (s.translate && s.translate!=='none') || (s.rotate && s.rotate!=='none') || (s.scale && s.scale!=='none');
    const normalFlow=e=>{
      for(let p=e;p;p=p.parentElement){const s=getComputedStyle(p);if(!['static','relative','sticky'].includes(s.position)||hasTransform(s)||s.perspective!=='none')return false;}
      return true;
    };
    const insideSticky=e=>{
      for(let p=e;p;p=p.parentElement)if(getComputedStyle(p).position==='sticky')return true;
      return false;
    };
    const visible=(e,s=getComputedStyle(e))=>{
      if(s.display==='none'||s.visibility!=='visible'||Number(s.opacity)===0)return false;
      for(let p=e.parentElement;p;p=p.parentElement)if(Number(getComputedStyle(p).opacity)===0 || getComputedStyle(p).display==='none')return false;
      return true;
    };
    for(let e=root.parentElement;e;e=e.parentElement){
      const s=getComputedStyle(e);
      if(hasTransform(s)||s.filter!=='none'||s.perspective!=='none'||s.clipPath!=='none'||s.maskImage!=='none'||(s.backdropFilter&&s.backdropFilter!=='none')||(e!==document.body&&e!==document.documentElement&&[s.overflowX,s.overflowY].some(x=>['hidden','clip','auto','scroll'].includes(x))))issues.push({kind:'ancestor-paint-or-clip',element:label(e)});
    }
    if(root.querySelector('canvas,video,iframe,object,embed,svg'))issues.push({kind:'unsupported-dynamic-footer-paint',element:label(root)});
    if(hasTransform(getComputedStyle(root)))issues.push({kind:'existing-footer-transform',element:label(root)});
    for(const e of [root,...root.querySelectorAll('*')]) {
      const s=getComputedStyle(e);
      for(const pseudo of ['::before','::after']) {
        const ps=getComputedStyle(e,pseudo);
        if(!['none','normal'].includes(ps.content) && ['fixed','absolute'].includes(ps.position) && ps.display!=='none') issues.push({kind:'positioned-footer-pseudo',element:label(e),pseudo});
      }
      // Out-of-flow and independently stacked descendants are not proven to
      // preserve their paint relationship under a layout-origin adjustment.
      if(e!==root && (['fixed','absolute'].includes(s.position)||s.zIndex!=='auto'))issues.push({kind:'positioned-footer-descendant',element:label(e)});
    }
    // A generated pseudo element has no reliable element rectangle API. It is
    // eligible only when an unchanged clipping ancestor proves that it cannot
    // paint in the footer's capture region; guessing offsets is not sufficient.
    const clippedAway=(e,pseudoStyle)=>{
      if(pseudoStyle.position==='fixed')return false;
      let containingBlock=pseudoStyle.position!=='absolute';
      for(let p=e;p;p=p.parentElement){
        const s=getComputedStyle(p);
        if(s.position!=='static'||hasTransform(s))containingBlock=true;
        if(containingBlock && ['hidden','clip','scroll','auto'].includes(s.overflowX) && ['hidden','clip','scroll','auto'].includes(s.overflowY) && !(parseFloat(s.overflowClipMargin)||0) && !intersects(p.getBoundingClientRect(),insideSticky(e)?1:0))return true;
      }
      return false;
    };
    // Empty, absolutely positioned decoration only. Unlike a z-index claim,
    // these bounds prove that even the union of both capture regions is untouched.
    // Unsupported geometry/paint is unknown, never assumed to be zero.
    const boundedPseudoAway=(e,ps,pseudo)=>{
      if(!(e instanceof HTMLElement)||!['""',"''"].includes(ps.content)||ps.position!=='absolute'||ps.display!=='block')return false;
      const px=v=>/^[-+]?(?:\d*\.)?\d+px$/.test(v)?Number.parseFloat(v):null;
      const es=getComputedStyle(e);
      if(es.position==='static'||es.display==='inline'||e.getClientRects().length!==1||es.writingMode!=='horizontal-tb'||es.direction!=='ltr')return false;
      if(['scroll','auto'].includes(es.overflowX)||['scroll','auto'].includes(es.overflowY)||e.scrollLeft||e.scrollTop)return false;
      for(let p=e;p;p=p.parentElement){
        const st=getComputedStyle(p);
        if(hasTransform(st)||st.perspective!=='none'||(st.zoom&&Number(st.zoom)!==1)||st.offsetPath!=='none'||st.filter!=='none')return false;
      }
      if((ps.webkitBoxReflect&&ps.webkitBoxReflect!=='none')||ps.boxShadow!=='none'||ps.textShadow!=='none'||ps.filter!=='none'||(ps.backdropFilter&&ps.backdropFilter!=='none')||ps.borderImageSource!=='none'||ps.offsetPath!=='none')return false;
      if((ps.translate&&ps.translate!=='none')||(ps.rotate&&ps.rotate!=='none')||(ps.scale&&ps.scale!=='none')||ps.perspective!=='none')return false;
      if(ps.outlineStyle!=='none'&&px(ps.outlineWidth)!==0)return false;
      if(px(ps.webkitTextStrokeWidth)!==0)return false;
      const names=['width','height','paddingLeft','paddingRight','paddingTop','paddingBottom','borderLeftWidth','borderRightWidth','borderTopWidth','borderBottomWidth','marginLeft','marginRight','marginTop','marginBottom'];
      const v=Object.fromEntries(names.map(k=>[k,px(ps[k])]));
      if(Object.values(v).some(x=>x===null))return false;
      if(!['content-box','border-box'].includes(ps.boxSizing))return false;
      let width=v.width,height=v.height;
      if(ps.boxSizing==='content-box'){
        width+=v.paddingLeft+v.paddingRight+v.borderLeftWidth+v.borderRightWidth;
        height+=v.paddingTop+v.paddingBottom+v.borderTopWidth+v.borderBottomWidth;
      }
      // Border-box minimums can enlarge an explicitly undersized CSS box.
      width=Math.max(width,v.paddingLeft+v.paddingRight+v.borderLeftWidth+v.borderRightWidth);
      height=Math.max(height,v.paddingTop+v.paddingBottom+v.borderTopWidth+v.borderBottomWidth);
      if(width<0||height<0)return false;
      const borders=['borderLeftWidth','borderRightWidth','borderTopWidth','borderBottomWidth'].map(k=>px(es[k]));
      if(borders.some(x=>x===null))return false;
      const r=e.getBoundingClientRect();
      const cb={x:r.left+borders[0],y:r.top+borders[2],width:r.width-borders[0]-borders[1],height:r.height-borders[2]-borders[3]};
      const offset=(start,end,size,total,marginStart,marginEnd)=>{
        const a=px(start),b=px(end);
        if(a===null&&start!=='auto'||b===null&&end!=='auto')return null;
        if(a!==null&&b!==null&&Math.abs(a+marginStart+size+marginEnd+b-total)>1/64)return null;
        if(a!==null)return a+marginStart;
        if(b!==null)return total-b-marginEnd-size;
        return null; // static-position dependence is not an explicit bound
      };
      const x=offset(ps.left,ps.right,width,cb.width,v.marginLeft,v.marginRight);
      const y=offset(ps.top,ps.bottom,height,cb.height,v.marginTop,v.marginBottom);
      if(x===null||y===null)return false;
      const origin=ps.transformOrigin.split(/\s+/).map(px);
      if(origin.length<2||origin.length>3||origin.some(n=>n===null)||(origin.length===3&&origin[2]!==0))return false;
      if(!['border-box','view-box'].includes(ps.transformBox))return false;
      let matrix;
      try{matrix=new DOMMatrixReadOnly(ps.transform==='none'?undefined:ps.transform);}catch{return false;}
      if(!matrix.is2D)return false;
      const corners=[[0,0],[width,0],[width,height],[0,height]].map(([xx,yy])=>{
        const p=matrix.transformPoint({x:xx-origin[0],y:yy-origin[1]});
        return {x:cb.x+x+origin[0]+p.x,y:cb.y+y+origin[1]+p.y};
      });
      if(corners.some(p=>!Number.isFinite(p.x)||!Number.isFinite(p.y)))return false;
      // Raster AA may extend beyond the geometric edge. Keep a full CSS pixel
      // safety margin (DPR=1 in this verifier), not a permissive edge tolerance.
      const bound={left:Math.min(...corners.map(p=>p.x))-1,right:Math.max(...corners.map(p=>p.x))+1,top:Math.min(...corners.map(p=>p.y))-1,bottom:Math.max(...corners.map(p=>p.y))+1};
      if(intersects(bound,insideSticky(e)?1:0))return false;
      boundedPseudos.push({element:label(e),pseudo,bound});
      return true;
    };
    // Conservative finite expansion for CSS shadows. Unknown paint syntax is
    // not treated as zero; it makes the capture ineligible.
    const shadowOutset=value=>{
      if(!value||value==='none')return 0;
      const cleaned=value.replace(/(?:rgba?|hsla?|color)\([^)]*\)/g,'');
      let maximum=0;
      for(const shadow of cleaned.split(',')){
        const terms=shadow.trim().split(/\s+/).filter(Boolean);
        if(terms.includes('inset'))continue;
        const nums=terms.map(t=>/^[-+]?(?:\d*\.)?\d+px$/.test(t)?Number.parseFloat(t):NaN);
        if(nums.length<2||nums.some(n=>!Number.isFinite(n)))return null;
        maximum=Math.max(maximum,Math.abs(nums[0])+Math.abs(nums[1])+3*Math.max(0,nums[2]||0)+Math.abs(nums[3]||0));
      }
      return maximum;
    };

    // A native, clipped inline SVG viewport can bound its descendants'
    // vector strokes even when their DOM geometry excludes stroke outsets.
    // Do not estimate those outsets, alter the SVG, or suppress other paint checks.
    const svgViewportProofs=new Map();
    const svgViewportAway=e=>{
      let viewport=e instanceof SVGSVGElement?e:e.ownerSVGElement;
      while(viewport?.ownerSVGElement)viewport=viewport.ownerSVGElement;
      if(!viewport)return false;
      if(svgViewportProofs.has(viewport))return svgViewportProofs.get(viewport);
      const prove=()=>{
        const s=getComputedStyle(viewport),r=viewport.getBoundingClientRect();
        if(viewport.ownerDocument!==document||viewport.getClientRects().length!==1
          ||!(r.width>0&&r.height>0)||!['hidden','clip'].includes(s.overflowX)
          ||!['hidden','clip'].includes(s.overflowY)
          // Chromium reports its native SVG content-box clip without an explicit zero length.
          ||!['0px','content-box','content-box 0px'].includes(s.overflowClipMargin)
          ||viewport.querySelector('foreignObject, use, svg, [popover]')
          ||intersects(r,2))return false;
        // Keep the proof in ordinary, untransformed flow. In particular do
        // not infer a viewport clip for top-layer or positioned escape cases.
        for(let p=viewport;p;p=p.parentElement){
          const st=getComputedStyle(p);
          if(!['static','relative'].includes(st.position)||hasTransform(st)
            ||st.perspective!=='none'||st.offsetPath!=='none'
            ||st.filter!=='none'||(st.backdropFilter&&st.backdropFilter!=='none')
            ||(st.webkitBoxReflect&&st.webkitBoxReflect!=='none')
            ||(st.zoom&&st.zoom!=='1')||p.matches(':modal, :popover-open, :fullscreen'))return false;
        }
        for(const child of viewport.querySelectorAll('*')){
          const cs=getComputedStyle(child);
          if(!(child instanceof SVGElement)||!['static','relative'].includes(cs.position))return false;
        }
        return true;
      };
      const away=prove();
      svgViewportProofs.set(viewport,away);
      return away;
    };
    let externalElements=0;
    for(const e of document.querySelectorAll('*')) {
      if(root.contains(e))continue;
      // Validated separately before and after capture; still present in pixels.
      if(fixedOverlay && e.id==='scrollTopBtn')continue;
      const s=getComputedStyle(e);
      // A hidden host may have a visibility:visible pseudo or descendant.
      if(s.display==='none'||Number(s.opacity)===0)continue;
      const ancestor=e.contains(root), stickyOwner=insideSticky(e), fringe=stickyOwner?1:0;
      for(const pseudo of ['::before','::after']){
        const ps=getComputedStyle(e,pseudo);
        if(!['none','normal'].includes(ps.content)&&ps.display!=='none'&&ps.visibility==='visible'&&Number(ps.opacity)!==0&&!clippedAway(e,ps)&&!boundedPseudoAway(e,ps,pseudo)) {
          // A narrow class remains eligible only with read-only CDP evidence.
          const simpleArrow=ps.content==='"→"'||ps.content==='"←"';
          const font=parseFloat(ps.fontSize), host=getComputedStyle(e);
          const matrix=new DOMMatrixReadOnly(ps.transform==='none'?undefined:ps.transform);
          const noEffects=st=>st.filter==='none'&&st.backdropFilter==='none'&&st.clipPath==='none'&&st.maskImage==='none'&&st.mixBlendMode==='normal'&&st.webkitBoxReflect==='none'&&st.offsetPath==='none'&&st.zoom==='1';
          const normalAncestors=()=>{for(let a=e;a;a=a.parentElement)if(!noEffects(getComputedStyle(a)))return false;return true;};
          if(simpleArrow&&document.fonts.size===0&&e instanceof HTMLElement&&host?.position==='relative'&&normalFlow(e)&&!stickyOwner&&normalAncestors()
            &&ps.position==='absolute'&&ps.display==='flex'&&ps.alignItems==='center'&&ps.justifyContent==='center'
            &&ps.direction==='ltr'&&ps.writingMode==='horizontal-tb'&&ps.textTransform==='none'&&ps.backgroundImage==='none'&&ps.textShadow==='none'&&ps.boxShadow==='none'&&ps.borderImageSource==='none'
            &&ps.textDecorationLine==='none'&&ps.textEmphasisStyle==='none'&&ps.outlineStyle==='none'&&ps.webkitTextStrokeWidth==='0px'
            &&ps.translate==='none'&&ps.rotate==='none'&&ps.scale==='none'&&matrix.is2D&&matrix.a===1&&matrix.b===0&&matrix.c===0&&matrix.d===1
            &&noEffects(ps)&&Number.isFinite(font)&&font>0&&font<=32){
            const steps=[];
            for(let a=e;a!==document.documentElement;a=a.parentElement){if(!a?.parentElement)break;steps.unshift(':nth-child('+([...a.parentElement.children].indexOf(a)+1)+')');}
            if(steps.length){textRequests.push({selector:':root > '+steps.join(' > '),pseudo,glyph:ps.content.slice(1,-1),font,footerTop:area.top+scrollY});continue;}
          }
          issues.push({kind:'unbounded-external-pseudo',element:label(e),pseudo});
        }
      }
      if(!visible(e,s))continue;
      if(s.webkitBoxReflect&&s.webkitBoxReflect!=='none')issues.push({kind:'external-reflection',element:label(e)});
      const letter=getComputedStyle(e,'::first-letter'),marker=getComputedStyle(e,'::marker');
      if(['fontSize','fontFamily','fontWeight','fontStyle','textShadow'].some(k=>letter[k]!==s[k])||!['normal','none'].includes(marker.content))issues.push({kind:'unsupported-external-text-pseudo',element:label(e)});
      for(const node of e.childNodes){
        if(node.nodeType!==Node.TEXT_NODE||!node.textContent.trim())continue;
        const range=document.createRange();range.selectNodeContents(node);
        const inkMargin=2*(parseFloat(s.fontSize)||16);
        for(const r of range.getClientRects())if(intersects({left:r.left-inkMargin,right:r.right+inkMargin,top:r.top-inkMargin,bottom:r.bottom+inkMargin},fringe))issues.push({kind:'external-text-paint-near-footer',element:label(e)});
      }
      if(ancestor)continue;
      externalElements++;
      const box=shadowOutset(s.boxShadow),text=shadowOutset(s.textShadow);
      if(box===null||text===null||(stickyOwner&&s.borderImageSource!=='none')||s.filter!=='none'||(s.backdropFilter&&s.backdropFilter!=='none')||(e instanceof SVGElement && s.stroke!=='none' && Number(s.strokeOpacity)!==0 && !svgViewportAway(e))) {
        issues.push({kind:'unbounded-external-paint',element:label(e)});continue;
      }
      const outline=s.outlineStyle==='none'?0:Math.max(0,parseFloat(s.outlineWidth)||0)+Math.max(0,parseFloat(s.outlineOffset)||0);
      const outset=Math.max(box,text,outline,parseFloat(s.webkitTextStrokeWidth)||0);
      for(const r of e.getClientRects()) {
        if(intersects({left:r.left-outset,right:r.right+outset,top:r.top-outset,bottom:r.bottom+outset},fringe)) {
          // A flow/sticky card's static box shadow is NOT masked or ignored.
          // Its owner and every flow/sticky ancestor must translate by the exact
          // permitted dy, with unchanged styles/sizes, in verifyScene below.
          // Only shadow overlap is eligible; its real border box must be outside.
          const shadowOnly=!intersects(r,fringe)&&box>0&&text===0&&outline===0&&!(parseFloat(s.webkitTextStrokeWidth)||0)&&e instanceof HTMLElement&&normalFlow(e);
          if(shadowOnly)flowShadows.push({element:label(e),boxShadow:s.boxShadow,borderRadius:s.borderRadius,width:r.width,relativeLeft:r.left-original.left,bottomGap:original.top-r.bottom,stickyOwner,rect:{x:r.x,y:r.y,width:r.width,height:r.height}});
          else issues.push({kind:'external-paint-overlap',element:label(e)});
          break;
        }
      }
    }
    return {eligible:issues.length===0,externalElements,boundedPseudos,boundedSvgViewports:[...svgViewportProofs.values()].filter(Boolean).length,flowShadows,issues,textRequests};
  },fixedOverlay);
  if(evidence.eligible&&evidence.textRequests.length){
    let proof=[];
    try{proof=await proveTextPseudos(page,evidence.textRequests);}catch{/* fail closed on missing native evidence */}
    if(proof.length!==evidence.textRequests.length){
      evidence.eligible=false;
      evidence.issues.push({kind:'unproven-external-pseudo-text-bounds',requests:evidence.textRequests.length,proved:proof.length});
    }else evidence.boundedTextPseudos=proof;
  }
  delete evidence.textRequests;
  if(!evidence.eligible)throw Error(`Footer phase capture ineligible: ${JSON.stringify(evidence.issues)}`);
  return evidence;
}

async function snapshotScene(page) {
  return page.evaluateHandle(()=>[...document.querySelectorAll('*')].map(element=>{
    const s=getComputedStyle(element),r=element.getBoundingClientRect();
    let normalFlow=true,stickyRoot=null;
    for(let p=element;p;p=p.parentElement){const st=getComputedStyle(p);if(st.position==='sticky')stickyRoot=p;if(!['static','relative','sticky'].includes(st.position)||st.transform!=='none'||st.perspective!=='none'||(st.translate&&st.translate!=='none')||(st.rotate&&st.rotate!=='none')||(st.scale&&st.scale!=='none'))normalFlow=false;}
    return {element,normalFlow,stickyRoot,text:element.textContent,style:Object.fromEntries([...s].map(k=>[k,s.getPropertyValue(k)])),rect:{x:r.x+scrollX,y:r.y+scrollY,vx:r.x,vy:r.y,width:r.width,height:r.height},hasBox:element.getClientRects().length>0};
  }));
}
async function verifyScene(page,scene,dy,allowStationarySticky=false) {
  return page.evaluate(({scene,dy,allowStationarySticky})=>{
    const near=(a,b)=>Math.abs(a-b)<1e-6,issues=[];
    if(document.querySelectorAll('*').length!==scene.length)return ['DOM inventory changed'];
    // A sticky subtree may stay in the viewport while the document moves.
    // Every member must be rigid in that same coordinate system. Independent
    // paint proof before and after the shift is required by the caller.
    const stationaryGroups=new Map();
    if(allowStationarySticky&&dy!==0)for(const old of scene){
      if(!old.stickyRoot)continue;
      const e=old.element,r=e.getBoundingClientRect(),a=old.rect;
      const supported=e.isConnected&&old.normalFlow
        && !e.shadowRoot && !String(e.tagName).includes('-')
        && !['IMG','VIDEO','AUDIO','CANVAS','IFRAME','OBJECT','EMBED','SVG'].includes(String(e.tagName).toUpperCase());
      const exact=!old.hasBox?e.getClientRects().length===0:
        near(r.x,a.vx)&&near(r.y,a.vy)&&near(r.width,a.width)&&near(r.height,a.height);
      stationaryGroups.set(old.stickyRoot,(stationaryGroups.get(old.stickyRoot)??true)&&supported&&exact);
    }
    for(const old of scene){
      const e=old.element;if(!e.isConnected){issues.push('Element removed');continue;}
      if(e.textContent!==old.text)issues.push(e.tagName+' text changed');
      const s=getComputedStyle(e),now=Object.fromEntries([...s].map(k=>[k,s.getPropertyValue(k)])),prior={...old.style};
      const ancestor=e===document.body||e===document.documentElement;
      if(ancestor)for(const k of ['height','block-size','transform-origin','perspective-origin']){delete now[k];delete prior[k];}
      if(e===document.body)for(const k of ['padding-top','padding-block-start']){delete now[k];delete prior[k];}
      if(JSON.stringify(now)!==JSON.stringify(prior))issues.push(e.tagName+' computed styles changed');
      if(!old.hasBox)continue;
      const r=e.getBoundingClientRect(),a=old.rect;
      if(!near(r.width,a.width)||!(near(r.height,a.height)||(ancestor&&near(r.height,a.height+dy))))issues.push(e.tagName+' size changed');
      if(!near(r.x+scrollX,a.x))issues.push(e.tagName+' horizontal position changed');
      const moved=near(r.y+scrollY,a.y+dy),stationary=near(r.y+scrollY,a.y)||near(r.y,a.vy);
      const provenSticky=stationaryGroups.get(old.stickyRoot)===true;
      if(old.normalFlow&&!ancestor&&!moved&&!provenSticky)issues.push(e.tagName+' normal flow did not move by exact dy');
      if(!moved&&!stationary&&!provenSticky)issues.push(e.tagName+' did not translate rigidly');
    }
    return issues.slice(0,20);
  },{scene,dy,allowStationarySticky});
}

export async function capturePhaseStableFooter(page, options={}) {
  const selector='footer.site-footer';
  const locator=page.locator(selector);
  if(await locator.count()!==1) throw Error('Expected exactly one footer');
  const overlay=await fixedOverlayContract(page);
  const eligibility=await assertIndependentFooter(page,selector,Boolean(overlay));
  const original=await shellContract(page,selector);
  const scene=await snapshotScene(page);
  // Adjust layout BEFORE rasterization, not a compositor transform of an
  // already rasterized footer. The original page source is restored afterward.
  // No diagnostic crop values or post-processing of images is used.
  const saved=await locator.evaluate(e=>{
    const body=document.body, bs=getComputedStyle(body);
    if(bs.display!=='block'||bs.writingMode!=='horizontal-tb'||bs.transform!=='none'||bs.position!=='static')throw Error('Footer phase capture ineligible: unsupported body layout');
    const style=body.getAttribute('style');
    const r=e.getBoundingClientRect(), y=r.y+scrollY,dy=Math.ceil(y)-y;
    const padding=Number.parseFloat(bs.paddingTop);
    if(!Number.isFinite(padding))throw Error('Footer phase capture ineligible: invalid body padding');
    body.style.setProperty('padding-top',`${padding+dy}px`,'important');
    return {style,dy,y};
  });
  let bytes,failure,canonicalOverlay;
  try {
    eligibility.after=await assertIndependentFooter(page,selector,Boolean(overlay));
    // Ordinary moving shadows still participate in both pixels and the
    // structural contract. A sticky shadow touching either crop is never
    // removed/masked or admitted via the stationary alternative.
    const allowStationarySticky=!eligibility.flowShadows.some(s=>s.stickyOwner)
      &&!eligibility.after.flowShadows.some(s=>s.stickyOwner);
    const sceneIssues=await verifyScene(page,scene,saved.dy,allowStationarySticky);
    if(sceneIssues.length)throw Error('Page paint changed: '+sceneIssues.join('; '));
    eligibility.flowShadowProof='paint-participants-move-exact-dy-styles-sizes-unchanged';
    const shifted=await shellContract(page,selector);
    if(shifted.html!==original.html)throw Error('Footer DOM changed during capture');
    if(shifted.width!==original.width||shifted.height!==original.height||JSON.stringify(shifted.nodes.map(n=>n.rect))!==JSON.stringify(original.nodes.map(n=>n.rect)))throw Error('Phase stabilization changed footer layout');
    for(let i=0;i<original.nodes.length;i++)for(const kind of ['style','before','after']){
      const a={...original.nodes[i][kind]},b={...shifted.nodes[i][kind]};
      if(JSON.stringify(a)!==JSON.stringify(b))throw Error('Phase stabilization changed footer computed styles');
    }
    if(shifted.previousGap!==original.previousGap||(!overlay&&shifted.nextGap!==original.nextGap))throw Error('Footer outside spacing changed');
    for(let i=0;i<original.ancestors.length;i++){
      const a={...original.ancestors[i].styles},b={...shifted.ancestors[i].styles};
      if(original.ancestors[i].tag==='BODY')for(const k of ['padding-top','padding-block-start']){delete a[k];delete b[k];}
      if(JSON.stringify(a)!==JSON.stringify(b))throw Error('Ancestor paint changed');
    }
    const documentY=await locator.evaluate(e=>e.getBoundingClientRect().y+scrollY);
    if(Math.abs(documentY-saved.y-saved.dy)>1e-6)throw Error('Footer moved by more than the phase adjustment');
    if(Math.abs(documentY-Math.round(documentY))>1e-6)throw Error('Footer phase did not stabilize to integer origin');
    bytes=await locator.screenshot({...options,animations:'disabled'});
    if(overlay){
      if(JSON.stringify(await fixedOverlayContract(page))!==JSON.stringify(overlay))throw Error('Fixed overlay viewport or paint changed');
      canonicalOverlay=await locator.evaluate(e=>{const r=e.getBoundingClientRect(),b=document.querySelector('#scrollTopBtn').getBoundingClientRect();return {footerViewportY:r.y,gap:b.top-r.bottom};});
      if(Math.abs(canonicalOverlay.footerViewportY-Math.round(canonicalOverlay.footerViewportY))>1e-6)throw Error('Canonical footer viewport phase is fractional');
    }
  } catch(error) {
    failure=error;
  } finally {
    await page.evaluate(s=>{if(s===null)document.body.removeAttribute('style');else document.body.setAttribute('style',s);},saved.style);
  }
  const restoredSceneIssues=await verifyScene(page,scene,0);
  await scene.dispose();
  if(overlay&&JSON.stringify(await fixedOverlayContract(page))!==JSON.stringify(overlay))throw Error('Fixed overlay restoration failed');
  if(restoredSceneIssues.length)throw new Error('Scene restoration failed: '+restoredSceneIssues.join('; '),failure?{cause:failure}:undefined);
  const restored=await shellContract(page,selector);
  if(JSON.stringify(original)!==JSON.stringify(restored)) throw Error('Footer capture changed original contract');
  if(failure)throw Error('Footer phase capture ineligible: '+failure.message);
  return {bytes,contract:{...original,...(overlay?{nextGap:canonicalOverlay.gap,fixedOverlay:{...overlay,...canonicalOverlay}}:{}),flowShadows:eligibility.flowShadows.map(({rect,...paint})=>paint)},translationY:saved.dy,eligibility};
}
