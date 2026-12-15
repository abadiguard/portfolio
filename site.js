(function(){
  "use strict";
  var introStateKey="homeHeroIntroComplete";
  var navEntries=performance.getEntriesByType?performance.getEntriesByType("navigation"):[];
  if(navEntries.length&&navEntries[0].type==="reload"){
    try{sessionStorage.removeItem(introStateKey)}catch(e){}
  }
  var hero=document.querySelector(".hero[data-animated-intro]");
  if(!hero)return;
  var title=hero.querySelector("h1");
  var lines=title?title.querySelectorAll(".hero-title-line"):[];
  var paragraph=hero.querySelector(".mid p");
  var arrow=hero.querySelector(".arrow");
  if(!title||lines.length!==3||!paragraph||!arrow)return;
  var reduceMotion=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var started=false;
  var autoStartTimer=null;
  var completed=false;
  var touchStartY=null;
  var pendingScroll=0;
  function saveFinalState(){try{sessionStorage.setItem(introStateKey,"1")}catch(e){}}
  document.addEventListener("click",function(event){
    var link=event.target.closest&&event.target.closest("a[href]");
    if(!link)return;
    try{var target=new URL(link.href,window.location.href);if(target.origin===window.location.origin&&target.pathname!==window.location.pathname)saveFinalState()}catch(e){}
  },true);
  function showFinalState(){
    lines[0].textContent="LET’S DESIGN";
    lines[1].textContent="FOR REAL";
    lines[2].textContent="";
    hero.classList.add("copy-reveal","copy-visible","arrow-reveal","intro-ready");
    completed=true;
    pendingScroll=0;
    window.removeEventListener("wheel",onWheel);
    window.removeEventListener("touchstart",onTouchStart);
    window.removeEventListener("touchmove",onTouchMove);
    window.removeEventListener("keydown",onKey);
  }
  window.addEventListener("pageshow",function(event){
    if(event.persisted){saveFinalState();showFinalState();}
  });
  if(window.location.hash&&window.location.hash!=="#home"){showFinalState();return}
  try{if(sessionStorage.getItem(introStateKey)==="1"){showFinalState();return}}catch(e){}
  function liftHeroToArrow(){
    // Preserve the frame height while the mobile intro releases its viewport lock.
    hero.style.minHeight=hero.getBoundingClientRect().height+"px";
    pendingScroll=0;
    var origin=window.scrollY;
    var viewport=window.visualViewport;
    var bottom=viewport?viewport.height+viewport.offsetTop:window.innerHeight;
    var arrowBottom=arrow.getBoundingClientRect().bottom;
    var distance=Math.max(96,arrowBottom+24-bottom);
    if(matchMedia('(max-width: 768px)').matches){
      // Reveal only the missing part; never let the next section enter the viewport.
      var missing=Math.max(0,arrowBottom-bottom);
      var available=Math.max(0,hero.getBoundingClientRect().bottom-bottom);
      distance=missing>0?Math.min(missing+10,available):0;
    }
    var target=Math.max(origin,Math.min(origin+distance,document.documentElement.scrollHeight-window.innerHeight));
    if(target-origin<1){window.setTimeout(releaseScroll,780);return}
    var startedAt=performance.now();
    function advance(now){
      if(document.querySelector(".site-menu[open]")){releaseScroll();return}
      var progress=Math.min(1,(now-startedAt)/1400);
      var eased=progress*progress*(3-2*progress);
      window.scrollTo({top:origin+(target-origin)*eased,behavior:"instant"});
      if(progress<1)requestAnimationFrame(advance);else releaseScroll();
    }
    requestAnimationFrame(advance);
  }
  function revealArrow(){
    hero.classList.add("arrow-reveal");
    if(reduceMotion){releaseScroll();return}
    arrow.classList.add("draw-reveal");
    arrow.style.setProperty("--d","0s");
    requestAnimationFrame(function(){
      arrow.classList.add("in");
      window.setTimeout(liftHeroToArrow,220);
    });
  }
  function finish(){
    hero.classList.add("copy-reveal");
    requestAnimationFrame(function(){requestAnimationFrame(function(){
      hero.classList.add("copy-visible");
      // Give the paragraph and menu their entrance before drawing the arrow.
      window.setTimeout(revealArrow,950);
    })});
  }
  function begin(){
    if(started)return;
    if(autoStartTimer!==null){clearTimeout(autoStartTimer);autoStartTimer=null;}
    started=true;saveFinalState();
    if(reduceMotion){showFinalState();releaseScroll();return;}
    var caret=document.createElement("span");caret.className="hero-caret";
    caret.setAttribute("aria-hidden","true");title.classList.add("is-typing");
    // The replacement is centered from the start; no legacy erase-alignment
    // offsets are needed now that the old headline is not rendered.
    title.style.width="";
    caret.style.cssText="position:absolute;margin:0;pointer-events:none;visibility:visible";
    title.style.position="relative";title.appendChild(caret);
    function placeCaret(element){
      var rect;
      var text=element.firstChild;
      if(text&&text.nodeType===3&&text.textContent.length){
        var range=document.createRange();range.selectNodeContents(element);
        var rects=range.getClientRects();rect=rects[rects.length-1];
      }
      var base=title.getBoundingClientRect();
      var font=parseFloat(getComputedStyle(element).fontSize);
      if(rect){caret.style.left=(rect.right-base.left)+"px";caret.style.top=(rect.top-base.top+font*.13)+"px";}
      else{
        var lineRect=element.getBoundingClientRect();
        caret.style.left=(lineRect.left-base.left+parseFloat(getComputedStyle(element).paddingLeft||0))+"px";
        caret.style.top=(lineRect.top-base.top+font*.13)+"px";
      }
    }
    function typeReplacement(){
      var letters=[];
      function makeWord(value, collect){
        var box=document.createElement('span');
        box.className='hero-typed-word';
        Array.from(value).forEach(function(character){
          var letter=document.createElement('span');
          letter.className='hero-typed-letter';
          letter.textContent=character;
          letter.style.visibility='hidden';
          box.appendChild(letter);
          if(collect) letters.push(letter);
        });
        return box;
      }
      lines[0].textContent='';
      lines[0].style.textAlign='center';
      lines[0].appendChild(makeWord('LET’S MAKE', true));
      lines[1].textContent='';
      lines[1].style.textAlign='center';
      var phrase=document.createElement('span');
      phrase.className='hero-phrase';
      phrase.style.display='inline-flex';
      phrase.style.alignItems='baseline';
      phrase.style.whiteSpace='nowrap';
      var themWord=makeWord('THEM', true);
      var phraseSpace=document.createElement('span');
      phraseSpace.style.display='inline-block';
      phraseSpace.style.width='.28em';
      var replacementSlot=makeWord('USE', true);
      replacementSlot.style.display='inline-block';
      replacementSlot.style.textAlign='left';
      var measure=document.createElement('span');
      var lineStyle=getComputedStyle(lines[1]);
      measure.textContent='LOVE IT';
      measure.style.position='absolute';
      measure.style.visibility='hidden';
      measure.style.whiteSpace='nowrap';
      measure.style.font=lineStyle.font;
      measure.style.letterSpacing=lineStyle.letterSpacing;
      document.body.appendChild(measure);
      var fontSize=parseFloat(lineStyle.fontSize)||72;
      replacementSlot.style.width=(measure.getBoundingClientRect().width/fontSize)+'em';
      measure.remove();
      phrase.appendChild(themWord);
      phrase.appendChild(phraseSpace);
      phrase.appendChild(replacementSlot);
      lines[1].appendChild(phrase);
      // Start at the first character position; the caret is outside text flow.
      title.appendChild(caret);
      placeCaret(lines[0]);
      var i=0;
      var timer=setInterval(function(){
        var letter=letters[i++];letter.style.visibility="visible";placeCaret(letter);
        if(i>=letters.length){
          clearInterval(timer);
          // Let the first phrase settle for two caret blinks, then replace
          // only USE with LOVE IT at the same endpoint.
          title.appendChild(caret);
          var settledLetters=replacementSlot.querySelectorAll('.hero-typed-letter');
          placeCaret(settledLetters[settledLetters.length-1] || replacementSlot);
          setTimeout(function(){
            var oldLetters=Array.from(replacementSlot.querySelectorAll('.hero-typed-letter'));
            var eraseIndex=oldLetters.length-1;
            var eraseTimer=setInterval(function(){
              if(eraseIndex<0){
                clearInterval(eraseTimer);
                replacementSlot.textContent='';
                caret.style.visibility='visible';
                caret.style.animation='none';
                void caret.offsetWidth;
                caret.style.animation='';
                var replacementLetters=[];
                Array.from('LOVE IT').forEach(function(character){
                  if(character===' '){ replacementSlot.appendChild(document.createTextNode(' ')); return; }
                  var next=document.createElement('span');
                  next.className='hero-typed-letter';
                  next.textContent=character;
                  next.style.visibility='hidden';
                  replacementSlot.appendChild(next);
                  replacementLetters.push(next);
                });
                var replaceIndex=0;
                var replaceTimer=setInterval(function(){
                  var next=replacementLetters[replaceIndex++];
                  if(next){ next.style.visibility='visible'; placeCaret(next); }
                  if(replaceIndex>=replacementLetters.length){
                    clearInterval(replaceTimer);
                    caret.remove();
                    title.classList.remove('is-typing');
                    setTimeout(finish,550);
                  }
                },76);
                return;
              }
              oldLetters[eraseIndex].style.visibility='hidden';
              placeCaret(oldLetters[Math.max(0,eraseIndex)]);
              eraseIndex--;
            },90);
          },1050);
        }
      },76);
    }
    typeReplacement();
  }
  function releaseScroll(){
    if(completed)return;completed=true;
    hero.classList.add("intro-ready");
    saveFinalState();
    window.removeEventListener("wheel",onWheel);window.removeEventListener("touchstart",onTouchStart);window.removeEventListener("touchmove",onTouchMove);window.removeEventListener("keydown",onKey);
    if(pendingScroll&&!document.querySelector(".site-menu[open]")&&!window.location.hash)window.scrollBy({top:pendingScroll,behavior:"smooth"});
  }
  function onWheel(event){if(completed||event.target.closest?.(".site-menu"))return;event.preventDefault();if(!started)pendingScroll=event.deltaY||120;begin()}
  function onKey(event){
    if(["ArrowDown","PageDown"," "].indexOf(event.key)===-1)return;
    var target=event.target;
    if(event.altKey||event.ctrlKey||event.metaKey||(target&&target.closest&&target.closest("a,button,input,textarea,select,[contenteditable='true'],[role='button'],[role='combobox'],[role='listbox'],[role='option']")))return;
    event.preventDefault();if(!started)pendingScroll=event.key==="ArrowDown"?100:Math.round(window.innerHeight*.8);begin();
  }
  function onTouchStart(event){touchStartY=event.touches&&event.touches.length?event.touches[0].clientY:null}
  function onTouchMove(event){
    if(completed||event.target.closest?.(".site-menu")||touchStartY===null||!event.touches||!event.touches.length)return;
    var delta=event.touches[0].clientY-touchStartY;
    event.preventDefault();
    if(!started&&Math.abs(delta)>8){pendingScroll=-delta;begin()}
  }
  window.addEventListener("wheel",onWheel,{passive:false});
  window.addEventListener("touchstart",onTouchStart,{passive:true});
  window.addEventListener("touchmove",onTouchMove,{passive:false});
  window.addEventListener("keydown",onKey);
  // Let the logo arrive first, then start typing after a very short beat.
  autoStartTimer=setTimeout(function(){if(!started&&!completed)begin();},180);
})();

(function(){
  "use strict";

  document.querySelectorAll(".site-foot").forEach(function(footer){
    var tools=footer.querySelector(".built-using");
    if(!tools)return;
    var qaContent=document.querySelector(".qa-content");
    var syncFooterWidth=function(){
      var toolsWidth=tools.getBoundingClientRect().width+"px";
      footer.style.setProperty("--built-using-width",toolsWidth);
      if(qaContent)qaContent.style.setProperty("--built-using-width",toolsWidth);
    };
    syncFooterWidth();
    if("ResizeObserver" in window)new ResizeObserver(syncFooterWidth).observe(tools);
    window.addEventListener("resize",syncFooterWidth,{passive:true});
  });

  var sourceLogo=document.querySelector("a.logo");
  if(!sourceLogo)return;

  var strip=document.createElement("div");
  strip.className="scroll-logo-strip";
  strip.setAttribute("aria-hidden","true");

  var stickyLogo=sourceLogo.cloneNode(true);
  stickyLogo.classList.add("scroll-logo-link");
  stickyLogo.setAttribute("tabindex","-1");
  strip.appendChild(stickyLogo);
  document.body.appendChild(strip);

  var pagePath=window.location.pathname.replace(/\/+$/, "");
  var isHomePage=pagePath===""||pagePath.endsWith("/index.html");
  if(isHomePage){
    stickyLogo.addEventListener("click",function(event){
      if(!active)return;
      event.preventDefault();
      var reduceMotion=window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.scrollTo({top:0,behavior:reduceMotion?"auto":"smooth"});
    });
  }

  var stickySvg=stickyLogo.querySelector(".logo-svg");
  var active=false;
  var framePending=false;
  var startHeight=0;
  var startLogoY=0;
  var startLogoWidth=160.71429;
  var finalLogoWidth=109.28571;
  var finalHeight=64;
  var finalLogoY=32;

  function measure(){
    var scrollY=window.scrollY||0;
    var logoRect=sourceLogo.getBoundingClientRect();
    startLogoWidth=logoRect.width||160.71429;
    startLogoY=logoRect.top+scrollY+logoRect.height/2;

    var safeTop=parseFloat(getComputedStyle(document.documentElement).paddingTop)||0;
    finalHeight=64+safeTop;
    finalLogoY=finalHeight/2;

    var sourceHeader=sourceLogo.closest("header");
    if(sourceHeader){
      startHeight=sourceHeader.getBoundingClientRect().bottom+scrollY;
    }else{
      // The homepage has no separate logo header, so use the same logo-plus-clearance area.
      startHeight=startLogoY+logoRect.height/2+60;
    }
    startHeight=Math.max(startHeight,finalHeight);
  }

  function setProgress(scrollY){
    var travel=Math.max(1,startHeight-finalHeight);
    var progress=Math.max(0,Math.min(1,scrollY/travel));
    if(window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches)progress=1;

    strip.style.height=(startHeight-(startHeight-finalHeight)*progress)+"px";
    stickyLogo.style.top=(startLogoY+(finalLogoY-startLogoY)*progress)+"px";
    stickySvg.style.width=(startLogoWidth+(finalLogoWidth-startLogoWidth)*progress)+"px";
    strip.style.boxShadow="0 1px 5px rgba(36,39,45,"+(0.06*progress)+")";
  }

  function updateStrip(){
    framePending=false;
    var scrollY=Math.max(0,window.scrollY||0);
    var shouldBeActive=scrollY>0;
    if(shouldBeActive&&!active){
      measure();
      sourceLogo.classList.add("is-scroll-replaced");
      strip.classList.add("is-visible");
      strip.setAttribute("aria-hidden","false");
      stickyLogo.removeAttribute("tabindex");
      active=true;
    }else if(!shouldBeActive&&active){
      strip.classList.remove("is-visible");
      strip.setAttribute("aria-hidden","true");
      stickyLogo.setAttribute("tabindex","-1");
      sourceLogo.classList.remove("is-scroll-replaced");
      active=false;
    }
    if(active)setProgress(scrollY);
  }

  function queueUpdate(){
    if(framePending)return;
    framePending=true;
    window.requestAnimationFrame(updateStrip);
  }

  window.addEventListener("scroll",queueUpdate,{passive:true});
  window.addEventListener("resize",function(){
    measure();
    queueUpdate();
  },{passive:true});

  measure();
  if(window.scrollY>0){
    active=true;
    sourceLogo.classList.add("is-scroll-replaced");
    strip.classList.add("is-visible");
    strip.setAttribute("aria-hidden","false");
    stickyLogo.removeAttribute("tabindex");
    setProgress(window.scrollY);
  }
})();

(function(){
  "use strict";

  const trigger=document.createElement("button");
  trigger.type="button";
  trigger.className="site-menu-trigger";
  trigger.setAttribute("aria-label","Open navigation");
  trigger.setAttribute("aria-haspopup","dialog");
  trigger.setAttribute("aria-controls","site-menu");
  trigger.setAttribute("aria-expanded","false");
  trigger.innerHTML='<img src="site-assets/menu-hamburger.svg" width="54" height="54" alt="">';

  const menu=document.createElement("dialog");
  menu.className="site-menu";
  menu.id="site-menu";
  menu.setAttribute("aria-label","Site navigation");
  menu.innerHTML=`
    <button type="button" class="site-menu-close" aria-label="Close navigation" autofocus>
      <img src="site-assets/menu-close.svg" width="12" height="12" alt="">
    </button>
    <nav aria-label="Main navigation">
      <a href="https://www.abadiguard.com/#home">Home</a>
      <a href="https://www.abadiguard.com/#work">Case studies</a>
      <a href="${location.protocol === 'file:' ? 'deconstructed.html' : '/notes'}">Notes on UX</a>
      <a href="faq.html">Questions, answered</a>
      <a href="https://www.abadiguard.com/#contact">Are we a good fit?</a>
    </nav>`;
  document.body.append(trigger,menu);

  const reducedMotion=window.matchMedia("(prefers-reduced-motion: reduce)");
  let closing=false;

  function slide(from,to,duration){
    if(reducedMotion.matches)return Promise.resolve();
    return menu.animate(
      [{transform:from},{transform:to}],
      {duration,easing:"cubic-bezier(.25,.75,.25,1)",fill:"both"}
    ).finished;
  }

  async function closeMenu(){
    if(closing||!menu.open)return;
    closing=true;
    const start=getComputedStyle(menu).transform;
    menu.getAnimations().forEach(animation=>animation.cancel());
    await slide(start,"translateX(-100%)",260);
    menu.close();
    menu.getAnimations().forEach(animation=>animation.cancel());
    trigger.setAttribute("aria-expanded","false");
    closing=false;
  }

  trigger.addEventListener("click",function(){
    if(menu.open)return;
    menu.showModal();
    trigger.setAttribute("aria-expanded","true");
    slide("translateX(-100%)","translateX(0)",320).catch(()=>{});
  });
  menu.querySelector(".site-menu-close").addEventListener("click",closeMenu);
  menu.addEventListener("cancel",function(event){
    event.preventDefault();
    closeMenu();
  });
  function getDestination(link){
    const target=new URL(link.href);
    if(!target.hash||target.origin!==location.origin||target.search!==location.search)return null;
    const normalize=path=>path.replace(/\/index\.html$/,"/");
    if(normalize(target.pathname)!==normalize(location.pathname))return null;
    try{return document.getElementById(decodeURIComponent(target.hash.slice(1)))}
    catch(error){return null}
  }

  function navigateWithinPage(link,destination){
    if(location.hash!==link.hash)history.pushState(null,"",link.hash);
    if(!destination.hasAttribute("tabindex"))destination.tabIndex=-1;
    const useDefault=document.dispatchEvent(new CustomEvent("site:elevator",{
      cancelable:true,detail:destination
    }));
    if(useDefault){
      destination.scrollIntoView({behavior:reducedMotion.matches?"instant":"smooth"});
      destination.focus({preventScroll:true});
    }
  }

  function plainClick(event){
    return !event.defaultPrevented&&event.button===0&&
      !event.metaKey&&!event.ctrlKey&&!event.shiftKey&&!event.altKey;
  }

  document.addEventListener("click",function(event){
    if(!plainClick(event))return;
    const link=event.target.closest?.("a[href]");
    if(!link||link.hasAttribute("download")||(link.target&&link.target!=="_self"))return;
    const destination=getDestination(link);
    if(!destination)return;
    event.preventDefault();
    navigateWithinPage(link,destination);
  });

  menu.addEventListener("click",async function(event){
    if(event.target===menu){
      const bounds=menu.getBoundingClientRect();
      if(event.clientX<bounds.left||event.clientX>=bounds.right)closeMenu();
      return;
    }
    const link=event.target.closest("a");
    if(!link||!plainClick(event))return;
    event.preventDefault();
    if(closing)return;
    await closeMenu();

    const destination=getDestination(link);
    if(destination)navigateWithinPage(link,destination);
    else window.location.assign(link.href);
  });
})();

(function(){
  "use strict";
  var page=document.querySelector("body.case-study");
  if(!page||!window.IntersectionObserver||!window.matchMedia||window.matchMedia("(prefers-reduced-motion: reduce)").matches)return;

  document.documentElement.classList.add("js");
  var observer=new IntersectionObserver(function(entries){
    entries.forEach(function(entry){
      if(entry.isIntersecting){
        entry.target.classList.add("in");
        observer.unobserve(entry.target);
      }
    });
  },{threshold:.12,rootMargin:"0px 0px -6% 0px"});

  function reveal(selector,step,base){
    page.querySelectorAll(selector).forEach(function(element,index){
      element.classList.add("rv");
      element.style.setProperty("--d",((base||0)+index*(step||0))+"s");
      observer.observe(element);
    });
  }

  reveal(".case-study__header .logo",0,0);
  reveal(".case-study__client",0,.04);
  reveal(".case-study__label",.12,.08);
  reveal(".case-study__hero h1",0,.2);
  reveal(".case-study__intro",0,.32);
  reveal(".case-study__summary",0,.42);
  reveal(".case-study__image-section",.08,.08);
  reveal(".case-study__content-section :is(h1,h2)",0,.08);
  reveal(".case-study__body",0,.2);
  reveal(".case-study__feature-copy :is(h1,h2)",0,.08);
  reveal(".case-study__feature-copy p",0,.2);
  reveal(".case-study__feature-media, .lexense-flow__viewport",0,.3);
  reveal(".case-study__calendar-copy :is(h1,h2)",0,.08);
  reveal(".case-study__calendar-copy p",0,.2);
  reveal(".case-study__calendar-media",0,.3);
  reveal(".case-study__results-arrow",0,.04);
  reveal(".case-study__results-section > :is(h1,h2)",0,.14);
  reveal(".case-study__results-item",.12,.25);
  reveal(".case-study__results-nav-link",.12,.15);
})();

(function(){
  "use strict";
  var rail=document.querySelector("#case-cards");
  var dots=document.querySelector(".case-dots");
  if(!rail||!dots)return;
  var cards=Array.prototype.slice.call(rail.querySelectorAll(".card"));
  if(!cards.length)return;
  var isCarousel=window.matchMedia("(max-width: 1214px)");
  var buttons=cards.map(function(card,index){
    var button=document.createElement("button");
    button.type="button";
    button.setAttribute("aria-label","Show case study "+(index+1)+" of "+cards.length);
    button.addEventListener("click",function(){
      rail.scrollTo({left:card.offsetLeft-cards[0].offsetLeft,behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"});
    });
    dots.appendChild(button);
    return button;
  });
  dots.hidden=false;
  var frame;
  function setActive(){
    clearTimeout(frame);
    if(!isCarousel.matches){dots.hidden=true;return}
    dots.hidden=false;
    var railLeft=rail.getBoundingClientRect().left;
    var activeIndex=0;
    var nearest=Infinity;
    cards.forEach(function(card,index){
      var distance=Math.abs(card.getBoundingClientRect().left-railLeft);
      if(distance<nearest){nearest=distance;activeIndex=index}
    });
    var railRight=railLeft+rail.clientWidth;
    var fullyVisible=cards.reduce(function(indices,card,index){
      var bounds=card.getBoundingClientRect();
      if(bounds.left>=railLeft-1&&bounds.right<=railRight+1)indices.push(index);
      return indices;
    },[]);
    var active=fullyVisible.length?fullyVisible:[activeIndex];
    buttons.forEach(function(button,index){
      if(active.indexOf(index)!==-1)button.setAttribute("aria-current","true");
      else button.removeAttribute("aria-current");
    });
    var pair=fullyVisible.length===2&&fullyVisible[1]===fullyVisible[0]+1;
    dots.classList.toggle("is-pair",pair);
    buttons.forEach(function(button,index){
      button.classList.toggle("is-pair-start",pair&&index===fullyVisible[0]);
    });
  }
  rail.addEventListener("scroll",function(){
    clearTimeout(frame);
    frame=setTimeout(setActive,100);
  },{passive:true});
  window.addEventListener("resize",setActive,{passive:true});
  isCarousel.addEventListener?isCarousel.addEventListener("change",setActive):isCarousel.addListener(setActive);
  setActive();
})();

// Case study pages can be navigated in sequence with the left and right arrow keys.
(function(){
  if(!document.body.classList.contains("case-study"))return;
  document.addEventListener("keydown",function(event){
    if(event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return;
    var target=event.target;
    if(target instanceof HTMLElement&&(target.isContentEditable||/^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test(target.tagName)||target.getAttribute("role")==="textbox"))return;
    var relation=event.key==="ArrowLeft"?"prev":event.key==="ArrowRight"?"next":null;
    if(!relation)return;
    var link=document.querySelector('.case-study__results-nav a[rel="'+relation+'"]');
    if(link){event.preventDefault();window.location.assign(link.href);}
  });
})();

(function(){
  var hero=document.querySelector('.hero-intro');
  var proof=document.querySelector('.proof');
  if(!hero||!proof||!window.IntersectionObserver||!matchMedia('(max-width: 768px)').matches||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  proof.classList.add('mobile-proof-fade');
  var observer,readiness;
  function reveal(){
    var rect=proof.getBoundingClientRect();
    var viewport=window.visualViewport;
    var bottom=viewport?viewport.height+viewport.offsetTop:window.innerHeight;
    if(rect.top>=bottom||rect.bottom<=0)return;
    proof.classList.add('mobile-proof-visible');
    observer.disconnect();
    readiness.disconnect();
    removeEventListener('scroll',reveal);
    removeEventListener('resize',reveal);
    if(window.visualViewport){visualViewport.removeEventListener('scroll',reveal);visualViewport.removeEventListener('resize',reveal);}
  }
  observer=new IntersectionObserver(reveal,{threshold:[0,.01]});
  readiness=new MutationObserver(reveal);
  observer.observe(proof);
  readiness.observe(hero,{attributes:true,attributeFilter:['class']});
  addEventListener('scroll',reveal,{passive:true});
  addEventListener('resize',reveal);
  if(window.visualViewport){visualViewport.addEventListener('scroll',reveal,{passive:true});visualViewport.addEventListener('resize',reveal);}
  reveal();
})();

// Local-file previews resolve the public homepage URL to this local website copy.
(function(){
  if(location.protocol!=='file:')return;
  function localize(){
    var base=new URL('.',location.href);
    if(location.pathname.indexOf('/match-flow/')!==-1)base=new URL('../',base);
    document.querySelectorAll('a[href^="https://www.abadiguard.com/"]').forEach(function(link){
      var url=new URL(link.href);link.href=new URL((url.pathname==='/'?'index.html':url.pathname.slice(1))+url.search+url.hash,base).href;
    });
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',localize);else localize();
})();

(function(){
  "use strict";
  if(!document.body.classList.contains('case-study'))return;
  var mobile=matchMedia('(max-width:719.98px)');
  var key='abadiguard-case-desktop-note-dismissed';
  var preview=new URLSearchParams(location.search).has('mobile-note-preview');
  var dismissed=false;
  try{dismissed=localStorage.getItem(key)==='1';}catch(error){}
  if(!mobile.matches||dismissed&&!preview)return;
  var shell=document.createElement('aside');
  shell.className='case-mobile-note-shell';shell.setAttribute('aria-label','A note about viewing this case study');
  shell.innerHTML='<div class="case-mobile-note"><img alt="" width="120" height="112"><p>Hey! Just popping in to say this reads<br>much better on desktop</p><button type="button">Got it</button></div>';
  shell.querySelector('img').src=new URL('match-flow/assets/character-2.svg',document.baseURI).href;
  document.body.append(shell);
  var closed=false;
  function close(remember){
    if(closed)return;closed=true;
    if(remember&&!preview)try{localStorage.setItem(key,'1');}catch(error){}
    shell.classList.remove('is-open');
    setTimeout(function(){shell.remove();},700);
  }
  shell.querySelector('button').addEventListener('click',function(){close(true);});
  mobile.addEventListener('change',function(event){if(!event.matches)close(false);});
  setTimeout(function(){
    if(closed)return;
    shell.classList.add('is-open');
  },2500);
})();
