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
    lines[0].textContent="LET’S MAKE";
    lines[1].textContent="THEM LOVE IT";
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
    caret.style.cssText="position:absolute;margin:0;pointer-events:none;visibility:hidden";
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
      if(rect){caret.style.left=(rect.right-base.left)+"px";caret.style.top=(rect.top-base.top+font*.02)+"px";}
      else{
        var lineRect=element.getBoundingClientRect();
        caret.style.left=(lineRect.left-base.left+parseFloat(getComputedStyle(element).paddingLeft||0))+"px";
        caret.style.top=(lineRect.top-base.top+font*.02)+"px";
      }
    }
    function typeReplacement(){
      function buildLine(line, value){
        line.textContent='';
        line.style.textAlign='center';
        return Array.from(value).map(function(character){
          var letter=document.createElement('span');
          letter.className='hero-typed-letter';
          letter.textContent=character===' '?'\u00a0':character;
          letter.style.display='none';
          line.appendChild(letter);
          return letter;
        });
      }
      function reveal(letter){
        letter.style.display='inline';
        placeCaret(letter);
        caret.style.visibility='visible';
      }
      function hide(letter){
        letter.style.display='none';
      }
      function caretAtEnd(line, chars){
        for(var index=chars.length-1;index>=0;index--){
          if(chars[index].style.display!=='none'){
            placeCaret(chars[index]);
            return;
          }
        }
        placeCaret(line);
      }
      var first=buildLine(lines[0],'LET’S MAKE');
      var second=buildLine(lines[1],'THEM USE IT');
      var typingQueue=first.concat(second);
      title.appendChild(caret);
      var typeIndex=0;
      var typingTimer=setInterval(function(){
        reveal(typingQueue[typeIndex++]);
        if(typeIndex>=typingQueue.length){
          clearInterval(typingTimer);
          // Keep the complete centered sentence visible for two caret blinks.
          caretAtEnd(lines[1],second);
          setTimeout(function(){
            var eraseIndex=second.length-1;
            var eraseTimer=setInterval(function(){
              // Remove USE IT, leaving the original space after THEM.
              if(eraseIndex<=4){
                clearInterval(eraseTimer);
                caret.style.animation='none';
                void caret.offsetWidth;
                caret.style.animation='';
                caretAtEnd(lines[1],second);
                setTimeout(function(){
                  var replacement=Array.from('LOVE IT').map(function(character){
                    var letter=document.createElement('span');
                    letter.className='hero-typed-letter';
                    letter.textContent=character===' '?'\u00a0':character;
                    letter.style.display='none';
                    lines[1].appendChild(letter);
                    return letter;
                  });
                  var replaceIndex=0;
                  var replaceTimer=setInterval(function(){
                    reveal(replacement[replaceIndex++]);
                    if(replaceIndex>=replacement.length){
                      clearInterval(replaceTimer);
                      caret.remove();
                      title.classList.remove('is-typing');
                      setTimeout(finish,550);
                    }
                  },76);
                },0);
                return;
              }
              hide(second[eraseIndex--]);
              caretAtEnd(lines[1],second);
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
      var measuredToolsWidth=tools.getBoundingClientRect().width;
      var toolsWidth=measuredToolsWidth+"px";
      footer.style.setProperty("--built-using-width",toolsWidth);
      // The tool row is hidden on the FAQ/footer layout. Never push its
      // zero-width measurement into the FAQ content column.
      if(qaContent){
        if(measuredToolsWidth>0)qaContent.style.setProperty("--built-using-width",toolsWidth);
        else qaContent.style.removeProperty("--built-using-width");
      }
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

// Footer legal links share the same native dialog/backdrop behavior as the filter modal.
(function(){
  "use strict";
  var links=document.querySelectorAll('[data-legal-dialog]');
  if(!links.length||!("HTMLDialogElement" in window))return;
  var content={
    accessibility:{
      title:'Accessibility Statement',
      html:'<p>I am committed to ensuring digital accessibility for people with disabilities. I continually improve the user experience for everyone and apply the relevant accessibility standards.</p><h3>Accessibility Status &amp; Exemption</h3><p>This website is designed with the Web Content Accessibility Guidelines (WCAG) 2.1 Level AA and Israeli Standard (IS 5568) in mind, incorporating semantic HTML, sufficient color contrast, and keyboard navigation. Please note that under the Israeli Equal Rights for Persons with Disabilities Regulations, this business is currently exempt from mandatory technological accessibility adjustments (due to annual business turnover). Nevertheless, I strive to provide an accessible experience for all users and will gladly address any specific accessibility needs upon request.</p><h3>Feedback &amp; Contact</h3><p>If you encounter any accessibility barriers or require assistance, please contact me (Liat) via email at <a href="mailto:liat@abadiguard.com">liat@abadiguard.com</a>.</p><h3>Last Updated</h3><p>December 2026</p>'
    },
    privacy:{
      title:'Privacy Policy',
      html:'<p>I respect your privacy and am committed to protecting any personal information you share with me, in accordance with applicable privacy laws, including the Israeli Protection of Privacy Law (Amendment 13).</p><h3>Information Collection &amp; Cookies</h3><p>This is an informational website. I do not use tracking cookies, behavioral analytics tools, or advertising pixels to collect personally identifiable browsing data. Any selections you make during the interactive assessment flow on this site are processed locally in your browser and are not stored or transmitted to a server.</p><h3>Scheduling &amp; Third-Party Services</h3><p>If you choose to schedule a meeting at the end of the flow, you will be directed to Google Calendar, where you voluntarily provide your details (such as your name and email address) to book the session. That scheduling process is subject to Google’s Privacy Policy, and I use the details you provide solely to coordinate and hold our meeting.</p><h3>Data Sharing &amp; Security</h3><p>I do not sell, trade, or share your personal information with third parties, except for essential hosting and infrastructure providers required to operate the website. This site is secured with SSL encryption.</p><h3>Your Rights &amp; Contact</h3><p>You have the right to review, correct, or request the deletion of any personal information you have submitted by contacting me (Liat) via email at <a href="mailto:liat@abadiguard.com">liat@abadiguard.com</a>.</p><h3>Last Updated</h3><p>December 2026</p>'
    }
  };
  var dialog=document.createElement('dialog');
  dialog.className='legal-dialog';
  dialog.setAttribute('aria-modal','true');
  dialog.setAttribute('aria-labelledby','legal-dialog-title');
  dialog.innerHTML='<div class="legal-dialog-panel"><header class="legal-dialog-head"><h2 id="legal-dialog-title"></h2><button class="legal-dialog-close" type="button" aria-label="Close dialog"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m3 3 10 10M13 3 3 13" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg></button></header><div class="legal-dialog-body" tabindex="0"></div></div>';
  document.body.appendChild(dialog);
  var title=dialog.querySelector('#legal-dialog-title');
  var body=dialog.querySelector('.legal-dialog-body');
  var closeButton=dialog.querySelector('.legal-dialog-close');
  var closeTimer=null;
  function close(){
    if(!dialog.open)return;
    dialog.classList.add('is-closing');
    clearTimeout(closeTimer);
    closeTimer=setTimeout(function(){
      dialog.classList.remove('is-closing');
      if(dialog.open)dialog.close();
      document.body.classList.remove('legal-dialog-open');
    },180);
  }
  function open(kind,trigger){
    var item=content[kind];
    if(!item)return;
    clearTimeout(closeTimer);
    title.textContent=item.title;
    title.id='legal-dialog-title';
    body.innerHTML=item.html;
    if(!dialog.open)dialog.showModal();
    document.body.classList.add('legal-dialog-open');
    body.scrollTop=0;
    closeButton.focus({preventScroll:true});
    dialog._returnFocus=trigger||null;
  }
  links.forEach(function(link){
    link.addEventListener('click',function(event){
      event.preventDefault();
      open(link.getAttribute('data-legal-dialog'),link);
    });
  });
  closeButton.addEventListener('click',close);
  dialog.addEventListener('click',function(event){if(event.target===dialog)close();});
  dialog.addEventListener('cancel',function(event){event.preventDefault();close();});
  dialog.addEventListener('close',function(){
    document.body.classList.remove('legal-dialog-open');
    if(dialog._returnFocus&&document.contains(dialog._returnFocus))dialog._returnFocus.focus({preventScroll:true});
  });
})();
