/* ============================================================
   YS — Game Music Portfolio
   ============================================================ */
(function(){
'use strict';

let lang='zh';
let audioEl=null,audioCtx=null,audioSrc=null,analyzer=null;
let vizId=null,playlist=[],idx=-1,playing=false;

const $=s=>document.querySelector(s);
const t=(zh,en)=>lang==='zh'?zh:en;
const fmt=s=>{const m=Math.floor(s/60),sec=Math.floor(s%60);return m+':'+sec.toString().padStart(2,'0')};

// ---- Data ----
const D=()=>window.PORTFOLIO_DATA||null;

// ---- Lang ----
$('#langBtn').onclick=function(){
    lang=lang==='zh'?'en':'zh';
    this.querySelectorAll('.opt').forEach(o=>o.classList.toggle('on',o.dataset.l===lang));
    document.querySelectorAll('[data-zh][data-en]').forEach(el=>{
        el.textContent = t(el.dataset.zh, el.dataset.en);
    });
    render();
};

// ---- Hero Viz ----
function heroViz(){
    const c=$('#heroViz');if(!c)return;
    const ctx=c.getContext('2d');let bars=[],t=0;
    function resize(){
        const dpr=Math.min(window.devicePixelRatio||1,2);
        c.width=window.innerWidth*dpr;c.height=window.innerHeight*dpr;
        c.style.width=window.innerWidth+'px';c.style.height=window.innerHeight+'px';
        ctx.setTransform(1,0,0,1,0,0);ctx.scale(dpr,dpr);
        const W=window.innerWidth,H=window.innerHeight,count=Math.floor(W/14);
        bars=Array.from({length:count},()=>({h:15+Math.random()*H*.45,ph:Math.random()*Math.PI*2,sp:.006+Math.random()*.018}));
    }
    resize();window.addEventListener('resize',resize);
    (function draw(){t+=.016;const W=window.innerWidth,H=window.innerHeight;ctx.clearRect(0,0,W,H);
        bars.forEach((b,i)=>{const x=(i/bars.length)*W,h=b.h+Math.sin(t*b.sp+b.ph)*b.h*.25,y=H/2-h/2,a=.06+Math.abs(Math.sin(t*b.sp+b.ph))*.07;
            const g=ctx.createLinearGradient(x,0,x,W);g.addColorStop(0,'rgba(212,148,106,0)');g.addColorStop(.45,`rgba(212,148,106,${a})`);g.addColorStop(.5,`rgba(200,120,80,${a*1.2})`);g.addColorStop(.55,`rgba(212,148,106,${a})`);g.addColorStop(1,'rgba(212,148,106,0)');
            ctx.fillStyle=g;ctx.fillRect(x-1.5,y,3,h);
            ctx.strokeStyle=`rgba(212,148,106,${a*.25})`;ctx.lineWidth=.5;ctx.beginPath();ctx.moveTo(x-2,H/2);ctx.lineTo(x+2,H/2);ctx.stroke();
        });
        requestAnimationFrame(draw);
    })();
}

// ---- Render ----
const $$=(s,p)=>[...(p||document).querySelectorAll(s)];
function render(){
    const d=D();if(!d?.works)return;
    const videos=(d.works.video||[]).map(w=>({...w,type:'video'}));
    const audios=(d.works.audio||[]).map(w=>({...w,type:'audio'}));
    const all=[...videos,...audios];
    $('#works').innerHTML=all.map((w,i)=>`
        <article class="work">
            <div class="work-media" data-play data-idx="${i}" data-type="${w.type}">
                ${w.poster?`<img src="${w.poster}" alt="${t(w.title_zh,w.title)}" loading="${i<2?'eager':'lazy'}">`:''}
                <div class="play-overlay"><span>▶</span></div>
                <span class="work-dur">${w.duration||''}</span>
            </div>
            <div class="work-body">
                <span class="work-num">${String(i+1).padStart(2,'0')}</span>
                <span class="work-cat">${t(w.category_zh,w.category)}</span>
                <h2 class="work-title">${t(w.title_zh,w.title)}</h2>
                <p class="work-desc">${t(w.description_zh,w.description_en)}</p>
                <div class="work-tags">${(t(w.tech_zh,w.tech)).split('·').map(s=>s.trim()).filter(Boolean).map(tg=>`<span class="work-tag">${tg}</span>`).join('')}</div>
            </div>
        </article>
    `).join('');

    $$('[data-play]').forEach(el=>{el.onclick=()=>{
        const i=parseInt(el.dataset.idx);
        const audios=d.works.audio||[],videos=d.works.video||[];
        if(el.dataset.type==='audio'){const ai=all.filter((_,j)=>j<=i&&all[j].type==='audio').length-1;openAudio(audios,ai)}
        else{const vi=all.filter((_,j)=>j<=i&&all[j].type==='video').length-1;openVideo(videos,vi)}
    }});
}

// ---- Audio ----
function openAudio(list,i){playlist=list;idx=i;load(i);$('#audioModal').classList.add('open');document.body.style.overflow='hidden'}
function closeAudio(){stopAudio();$('#audioModal').classList.remove('open');document.body.style.overflow=''}
function load(i){
    const tr=playlist[i];if(!tr)return;stopAudio();
    audioEl=new Audio(tr.file);audioEl.preload='auto';
    $('#audioCat').textContent=t(tr.category_zh,tr.category);
    $('#audioTitle').textContent=t(tr.title_zh,tr.title);
    $('#audioDesc').textContent=t(tr.description_zh,tr.description_en);
    $('#audioTech').textContent=t(tr.tech_zh,tr.tech);
    setupCtx();
    audioEl.onloadedmetadata=()=>$('#apDur').textContent=fmt(audioEl.duration);
    audioEl.ontimeupdate=()=>{const p=(audioEl.currentTime/audioEl.duration)*100||0;$('#apFill').style.width=p+'%';$('#apCur').textContent=fmt(audioEl.currentTime)};
    audioEl.onplay=()=>{playing=true;$('#apPlay').textContent='⏸';startViz()};
    audioEl.onpause=()=>{playing=false;$('#apPlay').textContent='▶';stopViz()};
    audioEl.onended=()=>{playing=false;$('#apPlay').textContent='▶';$('#apFill').style.width='0%';$('#apCur').textContent='0:00';stopViz();if(idx<playlist.length-1){idx++;load(idx);audioEl.play()}};
}
function setupCtx(){try{if(!audioCtx)audioCtx=new(window.AudioContext||window.webkitAudioContext)();if(audioSrc){audioSrc.disconnect();audioSrc=null}audioSrc=audioCtx.createMediaElementSource(audioEl);analyzer=audioCtx.createAnalyser();analyzer.fftSize=256;audioSrc.connect(analyzer);analyzer.connect(audioCtx.destination)}catch(e){analyzer=null}}
function startViz(){
    if(!analyzer)return;const c=$('#audioViz');if(!c)return;
    const ctx=c.getContext('2d'),r=c.parentElement.getBoundingClientRect();
    c.width=r.width*2;c.height=168;c.style.width=r.width+'px';c.style.height='84px';
    ctx.setTransform(1,0,0,1,0,0);ctx.scale(2,1);
    const buf=analyzer.frequencyBinCount,d=new Uint8Array(buf);
    (function draw(){vizId=requestAnimationFrame(draw);analyzer.getByteFrequencyData(d);const W=r.width,H=168,bw=(W/buf)*2.5;ctx.clearRect(0,0,W,H);const g=ctx.createLinearGradient(0,H,0,0);g.addColorStop(0,'rgba(212,148,106,.05)');g.addColorStop(.5,'rgba(212,148,106,.3)');g.addColorStop(1,'rgba(212,148,106,.45)');ctx.fillStyle=g;for(let i=0;i<buf;i++){const bh=(d[i]/255)*H*.85;ctx.fillRect(i*bw,(H-bh)/2,bw-1,bh)}})();
}
function stopViz(){if(vizId){cancelAnimationFrame(vizId);vizId=null}const c=$('#audioViz');if(c)c.getContext('2d').clearRect(0,0,c.width,c.height)}
function stopAudio(){stopViz();if(audioEl){audioEl.pause();audioEl.src='';audioEl=null}if(audioSrc){audioSrc.disconnect();audioSrc=null}playing=false}
function togglePlay(){if(!audioEl)return;playing?audioEl.pause():audioEl.play().catch(()=>{})}
function prev(){if(idx>0){idx--;load(idx);if(playing)audioEl.play()}}
function next(){if(idx<playlist.length-1){idx++;load(idx);if(playing)audioEl.play()}}
$('#apPlay').onclick=togglePlay;$('#apPrev').onclick=prev;$('#apNext').onclick=next;
$('#apBar').onclick=function(e){if(!audioEl)return;const r=this.getBoundingClientRect();audioEl.currentTime=(e.clientX-r.left)/r.width*audioEl.duration};
$('#apVol').oninput=function(){if(audioEl)audioEl.volume=this.value/100};
$('#audioX').onclick=closeAudio;$('#audioBg').onclick=closeAudio;
document.addEventListener('keydown',e=>{if(!$('#audioModal').classList.contains('open'))return;if(e.key==='Escape')closeAudio();if(e.key===' '){e.preventDefault();togglePlay()}});

// ---- Video ----
function openVideo(list,i){const w=list[i];if(!w)return;$('#videoCat').textContent=t(w.category_zh,w.category);$('#videoTitle').textContent=t(w.title_zh,w.title);$('#videoDesc').textContent=t(w.description_zh,w.description_en);$('#videoTech').textContent=t(w.tech_zh,w.tech);const v=$('#videoEl');v.innerHTML=`<source src="${w.file}" type="video/mp4">`;v.load();$('#videoModal').classList.add('open');document.body.style.overflow='hidden';v.play().catch(()=>{})}
function closeVideo(){const v=$('#videoEl');v.pause();v.innerHTML='';$('#videoModal').classList.remove('open');document.body.style.overflow=''}
$('#videoX').onclick=closeVideo;$('#videoBg').onclick=closeVideo;
document.addEventListener('keydown',e=>{if(!$('#videoModal').classList.contains('open'))return;if(e.key==='Escape')closeVideo()});

heroViz();
render();
})();
