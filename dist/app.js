import {APP_VERSION,fresh,validate,replay,encode,decode,normalizePlayer,encodePlayer,decodePlayer,buildingStages,buildingPosition,moveBuilding,completeBuilding,chooseBuildingGender,formatPlayerText,chooseBuildingBranch,normalizeProfile,raceTypes,raceDivisionDetails,allowsMultipleRaceDivisions,selectedRaceDivisionIds,raceDisplay,selectRace,thoughtLimitMaximum,THOUGHT_LIMIT_GIFT_BONUS,grantThoughtGift,identityTraits,identityTraitLevels,raceModifierThoughtCost,raceDivisionThoughtCost,identityStatDefinitions,IDENTITY_STAT_MIN,IDENTITY_STAT_MAX,IDENTITY_STAT_STEP_COST,MYSTIC_PROPOSAL_MAX_LENGTH,mysticSampleDefinitions,mysticThoughtCost,magicNodes,canUseMagic,canAwakenAuthority,overloreLimits,monadDefinitions,MONAD_COST} from './engine.mjs';
const $=s=>document.querySelector(s),esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),uid=()=>crypto.randomUUID(),clone=x=>JSON.parse(JSON.stringify(x));
const displayText=value=>esc(formatPlayerText(value,save?.build));
const forest='https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=1400&q=85';
const sample={schema:1,id:'gallim-forest-v1',title:'여우비와 커튼월',description:'잊혀진 숲에서 시작되는, 오직 당신만의 이야기.',start:'arrival',scenes:[{id:'arrival',title:'낯선 숲의 입구',body:'눈을 뜨자, 이름 모를 숲이 당신을 감싸고 있습니다.\n젖은 흙의 향기와 멀리서 들려오는 작은 종소리.\n\n발치에는 두 갈래 길이 놓여 있습니다.\n한쪽은 희미한 빛이, 다른 쪽은 깊은 안개가 이끕니다.\n\n당신은 어디로 향하겠습니까?',image:forest,choices:[{id:'follow-light',label:'희미한 빛을 따라간다',description:'나뭇잎 사이로 따스한 빛이 스며듭니다.',target:'clearing',effect:'glow',delta:1,min:0},{id:'enter-mist',label:'안개 속으로 걸어간다',description:'알 수 없는 속삭임이 당신을 부릅니다.',target:'mist',effect:'fade',delta:2,min:0}]},{id:'clearing',title:'빛이 머무는 자리',body:'숲이 열리고, 작은 공터가 나타납니다.\n오래된 우물 위에 은빛 열쇠가 놓여 있습니다.\n\n열쇠를 쥐자 마음속에 잊고 있던 용기가 차오릅니다.',image:forest,choices:[{id:'take-key',label:'열쇠를 들고 문을 찾는다',description:'당신의 다음 이야기가 기다립니다.',target:'ending',effect:'glow',delta:2,min:0}]},{id:'mist',title:'안개 너머의 목소리',body:'안개 속에서 작은 그림자가 다가옵니다.\n“길을 잃었니? 아니면, 길을 찾으러 왔니?”\n\n그 목소리를 따라 한 걸음 더 내딛습니다.',image:forest,choices:[{id:'trust-voice',label:'목소리를 믿고 따라간다',description:'두려움 너머로 한 걸음.',target:'ending',effect:'shake',delta:1,min:0}]},{id:'ending',title:'새로운 시작',body:'마침내 숲의 끝에 도착했습니다.\n뒤돌아보니 당신이 걸어온 길에 작은 꽃들이 피어 있습니다.\n\n어떤 선택도 헛되지 않았습니다.\n이제, 당신만의 이야기를 써 내려갈 차례입니다.',image:forest,choices:[]}]};
function testThemesEnabled(){
 return document.documentElement?.getAttribute?.('data-release-channel')==='test';
}
const storagePrefix=testThemesEnabled()?'sunshower.test.':'';
const projectStorageKey=storagePrefix+'gallim.project';
const playerSaveKey=()=>storagePrefix+'gallim.save.'+project.id;
const standalone=!!window.GALLIM_PROJECT;let storageOK=true,project;
try{project=validate(standalone?window.GALLIM_PROJECT:JSON.parse(localStorage.getItem(projectStorageKey)))}catch{project=clone(sample)}
project.title='여우비와 커튼월';
if(project.id===sample.id)project.scenes.forEach(scene=>{scene.image='';});
let nameCompositionActive=false;
let renderedBuildingScene=null;
let customSection=null;
let thoughtGiftPresentation=null,thoughtGiftTimer=null;
let thoughtHelperLayer=null,thoughtHelperMarkup='',thoughtHelperParent=null;
let cardThemePickerOpen=false;
let portraitUploadToken=0,portraitProcessing=false;
let screen='start',playerTab='building',loreQuery='';let mode='play',selected=project.start,selectedChoice=null,save=fresh(),anim='',busy=false;
function toast(t){$('#toast').textContent=formatPlayerText(t,save?.build);$('#toast').classList.add('show');clearTimeout(window.toastTimer);window.toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),3500)}
function put(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch{storageOK=false;toast('브라우저 저장 공간이 부족해요. 파일이나 세이브 코드로 보관해 주세요.');return false}}
function loadSave(){try{save=JSON.parse(localStorage.getItem(playerSaveKey()))||fresh();const r=replay(project,save);save={...normalizePlayer(save),history:r.history};if(r.warning)toast(r.warning)}catch{save=normalizePlayer()}}loadSave();save=normalizePlayer(save);
const settingsKey=storagePrefix+'sunshower.preferences.v1';
const perkCatalog=()=>[{code:'MagiAca3rd',id:'birth-after-end',name:'끝 이후의 탄생일'},...(project.perkCodes||[])];
const magicIsRealTrack={title:'Magic is Real',src:'assets/magic-is-real.m4a',source:'슈테른블뤼헨'};
let candlesLit=true;
const defaultBgm={
 title:'Sunshower',
 src:'assets/sunshower-bgm.m4a',
 themeId:'rain'
};
// Theme IDs are stable save keys; unlock predicates read player progress, not preferences.
const themeChoices=[{id:'rain',name:'수사관 사무실의 유리창',englishName:"Curtain Wall of Investigator's Room",unlockLabel:'기본 해금',note:'수사관은 내려다본다. 그 눈은 비정한 여우비와 달리 따뜻하다.',preview:'office-window',unlock:()=>true,presentation:{symbolTone:'white',background:rainWeather,touch:rainImpact,transition:prismTransition}},{
 id:'acrylic-sky',
 name:'아크릴 하늘',
 englishName:'Acrylic Sky',
 unlockLabel:'이걸 가지고 있단 건 네가 쵸작자.',
 note:'꿈을 꾸는 새우.',
 preview:'acrylic-sky',
 unlock:player=>player.perks.includes('acrylic-sky'),
 presentation:{symbolTone:'black',background:acrylicSkyWeather,touch:acrylicTouchImpact,transition:prismTransition}
},{
 id:'life-continues',
 name:'삶은 끝나지 않는다',
 englishName:'Life is unsevered',
 unlockLabel:'인연 컴플리트: 팔디아',
 note:'생명을 끊어내어 삶을 접목한다.',
 preview:'life-continues',
 unlock:(player,work)=>characterBondComplete(player,work,'paldia','팔디아'),
 presentation:{symbolTone:'white',background:lifeContinuesWeather,touch:lifeTouchImpact,transition:prismTransition}
},{
 id:'childhood-abyss',
 name:'유년기의 깊은 웅덩이',
 englishName:'The Abyss of Childhood',
 unlockLabel:'인연 컴플리트:',
 unlockGlitch:['미래','루티아나'],
 note:'겪는 법을 배워나가는 과정이다.',
 preview:'childhood-abyss',
 unlock:(player,work)=>characterBondComplete(player,work,'mirae','미래'),
 presentation:{symbolTone:'white',background:childhoodAbyssWeather,touch:abyssTouchImpact,transition:prismTransition}
},{
 id:'last-radio',
 name:'종말이 오는 그날까지도',
 englishName:'Till the Our End Arrives',
 unlockLabel:'인연 컴플리트: 나비',
 note:'오늘도 마지막 날까지.',
 preview:'last-radio',
 unlock:(player,work)=>characterBondComplete(player,work,'nabi','나비'),
 presentation:{symbolTone:'white',background:lastRadioWeather,touch:lastRadioTouchImpact,transition:prismTransition}
},{
 id:'velvet-train',
 name:'비록 후회될지라도 바라건대',
 englishName:'Though I may regret it, still I wish',
 unlockLabel:'좀 앞서 아르카디아를 찾아온 이들을 위하여',
 note:'행복하기를.',
 preview:'velvet-train',
 unlock:player=>player.perks.includes('velvet-train'),
 presentation:{symbolTone:'white',background:velvetTrainWeather,touch:velvetTrainTouchImpact,transition:prismTransition}
},{
 id:'cafe-sterna',
 name:'카페 슈테른',
 englishName:'Cafi le Sterna',
 unlockLabel:'카페 슈테른을 방문하여 해금',
 note:'별과 꽃과 메이드와 그대.',
 preview:'cafe-sterna',
 unlock:player=>player.events.includes('cafe-sterna-visit'),
 presentation:{
  symbolTone:'white',background:cafeSternaWeather,touch:cafeSternaTouchImpact,transition:prismTransition,
  bgm:magicIsRealTrack
 }
},{
 id:'birth-after-end',name:'끝 이후의 탄생일',englishName:'Birth after end',
 unlockLabel:'선택의 끝 이후의 12월 25일을 기념하며',note:'행복한 축복절 되길.',preview:'birth-after-end',
 unlock:player=>player.perks.includes('birth-after-end'),
 presentation:{symbolTone:'white',background:birthdayWeather,touch:birthdayTouchImpact,transition:prismTransition,bgm:magicIsRealTrack}
},{
 id:'chronia',name:'시간을 달리는 소녀들',englishName:'Girls running through time',
 unlockLabel:'Chronia의 프로듀서 되기',note:'저무는 해, 오늘의 구름, 그리고 내일의 달.',preview:'chronia',
 hidden:!testThemesEnabled(),unlock:()=>false,
 presentation:{symbolTone:'white',background:chroniaWeather,touch:chroniaTouchImpact,transition:prismTransition,
  bgm:{title:'Moirai',source:'Chronia',src:'assets/chronia/moirai.m4a'}}
}];
function characterBondComplete(player,work,id,name){
 const bonds=Array.isArray(work.bonds)?work.bonds:[];
 const bond=bonds.find(bond=>bond?.id===id||bond?.name===name);
 return !!(bond&&player.bonds.includes(bond.id)&&Array.isArray(bond.events)&&bond.events.length&&
  bond.events.every(event=>typeof event?.id==='string'&&player.events.includes(event.id)));
}
function themeUnlocked(theme){
 return !!theme&&!theme.hidden&&(testThemesEnabled()||!theme.unlock||theme.unlock(save,project)===true);
}
const cardThemes=[
 {id:'glass',name:'유리 명함'},
 {id:'archive',name:'수사 기록'},
 {id:'noir',name:'모노그램'}
];
function repairCardTheme(){
 const profile=save.build.profile;
 if(themeUnlocked(cardThemes.find(theme=>theme.id===profile.cardTheme)))return false;
 profile.cardTheme=cardThemes[0].id;
 return true;
}
function activeTheme(){return themeChoices.find(theme=>theme.id===preferences.theme&&themeUnlocked(theme))||themeChoices[0]}
function themeTouchImpact(event){return activeTheme().presentation.touch(event)}
function themeTransition(commit){return activeTheme().presentation.transition(commit)}
function normalizePreferences(value){return {theme:themeChoices.some(t=>t.id===value?.theme)?value.theme:'rain',volume:typeof value?.volume==='number'&&Number.isFinite(value.volume)?Math.max(0,Math.min(100,Math.round(value.volume))):60,muted:value?.muted===true,bgmPaused:value?.bgmPaused===true}}
function readPreferences(){try{return normalizePreferences(JSON.parse(localStorage.getItem(settingsKey)))}catch{return normalizePreferences()}}
let preferences=readPreferences();
const bgmAudio=$('audio[data-bgm][src]');
function themeBgm(theme=activeTheme()){
 const track=theme.presentation.bgm;
 if(!track?.src||!track.title||track.src===defaultBgm.src)return defaultBgm;
 return {...track,themeId:track.themeId??theme.id};
}
function syncBgmTrack(theme){
 const {src}=themeBgm(theme);
 if(!bgmAudio||bgmAudio.getAttribute('src')===src)return;
 bgmAudio.src=src;
 bgmAudio.load();
 syncBgmPlayback();
}
function bgmDuration(){
 const duration=bgmAudio?.duration;
 return Number.isFinite(duration)&&duration>0?duration:0;
}
function bgmTime(seconds){
 const elapsed=Math.floor(Math.max(0,seconds));
 return Math.floor(elapsed/60)+':'+String(elapsed%60).padStart(2,'0');
}
function updateBgmTimeline(){
 const seek=$('#bgmSeek');
 if(!seek||!bgmAudio)return;
 const duration=bgmDuration(),elapsed=Math.min(bgmAudio.currentTime,duration);
 seek.disabled=duration===0;
 seek.max=String(duration||1);
 seek.value=String(elapsed);
 seek.style.setProperty('--bgm-fill',duration?100*elapsed/duration+'%':'0%');
 seek.setAttribute('aria-valuetext',bgmTime(elapsed)+(duration?' / '+bgmTime(duration):''));
 $('#bgmElapsed').textContent=bgmTime(elapsed);
 $('#bgmDuration').textContent=duration?bgmTime(duration):'–:––';
}
function seekBgm(value){
 const duration=bgmDuration(),seconds=Number(value);
 if(!duration||!Number.isFinite(seconds))return;
 bgmAudio.currentTime=Math.max(0,Math.min(duration,seconds));
 updateBgmTimeline();
}
function isBgmPlaying(){
 return !!bgmAudio&&!bgmAudio.paused&&!preferences.bgmPaused;
}
function bgmPlaybackLabel(){
 return isBgmPlaying()?'배경음악 중단':'배경음악 재생';
}
function updateBgmPlaybackButton(){
 const button=$('#bgmPlayback');
 if(!button)return;
 button.setAttribute('aria-label',bgmPlaybackLabel());
 button.dataset.playing=String(isBgmPlaying());
}
function syncBgmPlayback(){
 if(!bgmAudio)return;
 if(preferences.bgmPaused){
  if(!bgmAudio.paused)bgmAudio.pause();
 }else if(bgmAudio.paused){
  void bgmAudio.play().catch(updateBgmPlaybackButton);
 }
}
function toggleBgmPlayback(){
 if(!bgmAudio)return;
 preferences.bgmPaused=isBgmPlaying();
 savePreferences();
 syncBgmPlayback();
 updateBgmPlaybackButton();
}
function applyPreferences(){const theme=activeTheme();if(preferences.theme!==theme.id){preferences.theme=theme.id;put(settingsKey,preferences)}document.documentElement?.setAttribute?.('data-theme',preferences.theme);document.documentElement?.setAttribute?.('data-symbol-tone',theme.presentation.symbolTone==='black'?'black':'white');document.querySelectorAll('audio[data-bgm]').forEach(audio=>{audio.volume=preferences.volume/100;audio.muted=preferences.muted});syncBgmTrack(theme)}
function savePreferences(){put(settingsKey,preferences);applyPreferences()}
function setBgmVolume(value){if(String(value).trim()===''||!Number.isFinite(Number(value)))return;preferences.volume=Math.max(0,Math.min(100,Math.round(Number(value))));savePreferences();const output=$('#bgmVolumeValue');if(output)output.textContent=preferences.volume+'%';$('#bgmVolume')?.style.setProperty('--bgm-fill',preferences.volume+'%')}
function settingsButton(extra=''){return `<button class="settings-toggle ${extra}" data-action="settings" aria-label="설정 열기" aria-haspopup="dialog"><span aria-hidden="true">⚙</span><span>설정</span></button>`}
function themeUnlockLabel(theme){
 const label=esc(theme.unlockLabel||'해금 조건 미정');
 if(!theme.unlockGlitch)return label;
 const [first,second]=theme.unlockGlitch;
 return `${label} <span class="theme-condition-glitch" role="img" aria-label="이름 판독 불가"><span aria-hidden="true">${esc(first)}</span><span aria-hidden="true">${esc(second)}</span><span class="theme-condition-noise" aria-hidden="true"></span></span>`;
}
// Static preview only: never call live background/effect renderers inside a namecard.
function themeNamecard(theme){const selected=preferences.theme===theme.id,unlocked=themeUnlocked(theme);return `<button data-action="set-theme" data-id="${esc(theme.id)}" data-preview="${esc(theme.preview||'default')}" class="theme-option theme-namecard ${selected?'selected':''}" ${unlocked?'':'disabled aria-disabled="true"'} aria-pressed="${selected}"><span class="theme-card-art" aria-hidden="true"><span class="theme-card-city"></span><span class="theme-card-glass"></span><span class="theme-card-frame"></span></span><span class="theme-card-copy"><small class="theme-card-kicker">${esc(theme.englishName||theme.name)}</small><strong>${esc(theme.name)}</strong><small class="theme-card-condition">${themeUnlockLabel(theme)}</small><small class="theme-card-note">${esc(theme.note)}</small></span><span class="theme-card-status">${selected?'<span aria-hidden="true">✓</span> 적용 중':unlocked?'선택':'잠김'}</span></button>`}
function bgmSettingsUI(){
 if(!bgmAudio)return '';
 const track=themeBgm(),duration=bgmDuration(),elapsed=Math.min(bgmAudio.currentTime,duration);
 const themeName=track.source??themeChoices.find(theme=>theme.id===track.themeId)?.name;
 return `<section class="settings-section bgm-section"><h3>배경음악</h3>
  <div class="bgm-player" data-bgm-theme="${esc(track.themeId)}"${track.themeId==='cafe-sterna'?` data-period="${cafeSternaSessionPeriod}"`:''}>
   <div class="bgm-player-track">
    <div class="bgm-player-details">
     <strong>${esc(track.title)}</strong>
     ${themeName?`<span class="bgm-player-theme">${esc(themeName)}</span>`:''}
    </div>
    <button type="button" id="bgmPlayback" class="bgm-player-play" data-action="toggle-bgm-playback" data-playing="${isBgmPlaying()}" aria-label="${bgmPlaybackLabel()}"><span class="bgm-play-icon" aria-hidden="true"></span></button>
   </div>
   <input id="bgmSeek" type="range" min="0" max="${duration||1}" step="0.1" value="${elapsed}" style="--bgm-fill:${duration?100*elapsed/duration:0}%" aria-label="배경음악 재생 위치" aria-valuetext="${bgmTime(elapsed)}${duration?' / '+bgmTime(duration):''}" ${duration?'':'disabled'}>
   <div class="bgm-player-times"><span id="bgmElapsed">${bgmTime(elapsed)}</span><span id="bgmDuration">${duration?bgmTime(duration):'–:––'}</span></div>
   <div class="bgm-player-volume">
    <button type="button" id="bgmMute" class="mute-button" data-action="toggle-bgm" aria-pressed="${preferences.muted}">${preferences.muted?'음소거 해제':'음소거'}</button>
    <input id="bgmVolume" type="range" min="0" max="100" step="1" value="${preferences.volume}" style="--bgm-fill:${preferences.volume}%" aria-label="배경음악 볼륨">
    <output id="bgmVolumeValue" for="bgmVolume">${preferences.volume}%</output>
   </div>
  </div>
 </section>`;
}
function settingsUI(){modal(`<div class="settings-heading"><div><span class="eyebrow">PREFERENCES</span><h2>설정</h2></div><button class="quiet" data-action="close" aria-label="설정 닫기">✕</button></div><section class="settings-section"><h3>테마</h3><div class="theme-options" role="group" aria-label="화면 테마">${themeChoices.filter(theme=>!theme.hidden).map(themeNamecard).join('')}</div></section>${bgmSettingsUI()}<section class="settings-section credits-section"><h3>크레딧</h3><p class="credit-title">여우비와 커튼월<small>Sunshower & Curtain Wall</small></p><dl><div><dt>기획 · 이야기 · 이미지 제공</dt><dd>아크릴새우(AcrylicShrimp)</dd></div><div><dt>개발 지원</dt><dd>OpenAI Codex</dd></div></dl><details><summary>사용 서체</summary><p>Cormorant Garamond · Gowun Batang · Hahmlet · Noto Sans KR · Song Myung<br>Google Fonts · SIL Open Font License</p></details></section><section class="settings-section settings-reset-section"><h3>사이트 데이터</h3><p>현재 작품의 프로필·사진·플레이 기록·수집품·특전·설정과 쿠키를 삭제합니다. 필요한 기록은 먼저 세이브 코드로 보관해 주세요.</p><button type="button" class="settings-reset-button" data-action="reset-site-data">쿠키 및 플레이 데이터 삭제</button></section>`);$('#modal').classList.add('settings-dialog')}
function clearVisibleSiteCookies(){const names=(document.cookie||'').split(';').map(cookie=>cookie.split('=')[0].trim()).filter(Boolean),location=window.location,paths=new Set(['/']),parts=(location?.pathname||'/').split('/').filter(Boolean);let path='';for(const part of parts){path+='/'+part;paths.add(path);paths.add(path+'/')}const host=location?.hostname,domains=host?['',host,'.'+host]:[''];for(const name of names)for(const cookiePath of paths)for(const domain of domains){document.cookie=name+'=; Max-Age=0; expires=Thu, 01 Jan 1970 00:00:00 GMT; path='+cookiePath+(domain?'; domain='+domain:'')+(location?.protocol==='https:'?'; Secure':'')}}
function resetCurrentSiteData(){if(busy)return;if(!confirm('현재 작품의 프로필, 사진, 플레이 기록, 수집품, 특전, 설정과 쿠키를 삭제할까요? 저장한 세이브 코드가 없으면 복구할 수 없습니다.'))return;const keys=[playerSaveKey(),settingsKey];let failed=false;for(const key of keys){try{localStorage.removeItem(key)}catch{failed=true}try{window.sessionStorage?.removeItem(key)}catch{failed=true}}try{if(!testThemesEnabled())clearVisibleSiteCookies()}catch{failed=true}portraitUploadToken++;portraitProcessing=false;if(thoughtGiftPresentation)finishThoughtGiftPresentation(thoughtGiftPresentation);clearTimeout(thoughtGiftTimer);thoughtGiftTimer=null;endAllRippleHolds();clearTimeout(drawerCloseTimer);drawerCloseTimer=null;$('#modal').close();$('#modal').classList.remove('navigation-dialog','drawer-closing','settings-dialog','customization-dialog');save=normalizePlayer();preferences=normalizePreferences();screen='start';playerTab='building';customSection=null;cardThemePickerOpen=false;loreQuery='';anim='';nameCompositionActive=false;storageOK=!failed;render();syncBgmPlayback();toast(failed?'일부 데이터를 삭제하지 못했어요. 브라우저의 사이트 데이터 설정을 확인해 주세요.':'쿠키와 플레이 데이터를 삭제했어요.')}
function restoreUI(){modal('<h2>저장한 데이터 불러오기</h2><p>프로필과 진행 기록을 복원합니다.</p><textarea id="playerInput" class="data-code" aria-label="불러올 플레이 데이터" placeholder="저장한 플레이 코드를 붙여 넣으세요"></textarea><div class="actions"><button data-action="close">닫기</button><button class="primary" data-action="player-restore">불러오기</button></div>')}
applyPreferences();
const sget=()=>project.scenes.find(s=>s.id===selected)||project.scenes[0];
const safeImage=url=>typeof url==='string'&&(/^(https?:\/\/|data:image\/(png|jpeg|webp);base64,)/i.test(url))?url:'';
function persist(){repairCardTheme();if(!standalone)put(projectStorageKey,project);put(playerSaveKey(),save)}
function download(data,name,type){const u=URL.createObjectURL(new Blob([data],{type})),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),3000)}
function options(current){return project.scenes.map(s=>`<option value="${esc(s.id)}" ${s.id===current?'selected':''}>${displayText(s.title)}</option>`).join('')}
function story(s,play=false){const state=play?replay(project,save):null;return `<article class="story ${anim}" id="story"><div class="cover rain-cover">${safeImage(s.image)?`<img src="${esc(safeImage(s.image))}" alt="${displayText(s.title)}" onerror="this.style.visibility='hidden'">`:''}<span class="cover-label">${displayText(project.title)}</span></div><div class="storybody"><div class="chapter">CHAPTER ${String(project.scenes.indexOf(s)+1).padStart(2,'0')} &nbsp; · &nbsp; YOUR STORY BEGINS</div><h2>${displayText(s.title)}</h2><div class="prose">${displayText(s.body)}</div>${s.choices.length?`<div class="choose-label">당신의 선택은?</div>${s.choices.map((c,i)=>`<button class="choice ${!play&&selectedChoice===c.id?'selected':''}" data-action="${play?'choose':'select-choice'}" data-id="${esc(c.id)}" ${play&&(busy||state.score<c.min)?'disabled':''}><span class="letter">${String.fromCharCode(65+i)}</span><span><strong>${displayText(c.label)}</strong><small>${displayText(c.description||'')}${play&&c.min>state.score?' · 용기 '+c.min+' 필요':''}</small></span><span class="arrow">↗</span></button>`).join('')}`:`<div class="end"><strong>이야기의 한 페이지를 완성했어요.</strong><p class="hint">${play?'당신의 여정을 기록으로 간직하세요.':'선택지를 추가하면 이야기를 이어갈 수 있어요.'}</p>${play?'<button class="primary" data-action="records">나의 여정 보기 ↗</button>':''}</div>`}<div class="storyfooter"><span>SUNSHOWER & CURTAIN WALL</span><span>✧ &nbsp; 모든 선택에는 이야기가 있어요</span></div></div></article>`}
function field(label,key,value,kind='input',extra=''){return `<label class="field">${label}<${kind} data-field="${key}" ${extra}>${kind==='textarea'?esc(value):kind==='select'?value:''}${kind==='input'?'':`</${kind}>`}</label>`.replace(kind==='input'?`data-field="${key}" `:'\0',kind==='input'?`value="${esc(value)}" data-field="${key}" `:'\0')}
function inspector(){const s=sget(),c=s.choices.find(x=>x.id===selectedChoice);return `<div class="paneltitle">${c?'선택지 설정':'장면 설정'} <span style="color:#9aa58e">⚙</span></div>${c?`<button class="quiet smallbtn" data-action="select-scene" data-id="${esc(s.id)}">← 장면 설정으로</button>${field('선택지 제목','label',c.label)}${field('보조 설명','description',c.description)}${field('다음 장면','target',options(c.target),'select')}<div class="sectionlabel">선택 효과</div><div class="segment">${[['none','없음'],['glow','발광'],['fade','페이드'],['shake','흔들림']].map(([v,l])=>`<button data-action="effect" data-id="${v}" class="${c.effect===v?'active':''}">${l}</button>`).join('')}</div><button class="smallbtn" style="margin-top:10px;width:100%" data-action="preview-effect">✧ 효과 미리보기</button><div class="row">${field('용기 증감','delta',c.delta,'input','type="number" min="-9999" max="9999"')}${field('필요한 용기','min',c.min,'input','type="number" min="0" max="9999"')}</div><p class="hint">용기 조건을 만족해야 선택할 수 있어요. 증감 값은 선택 후 적용돼요.</p><div class="sectionlabel">고유 ID · 자동 유지</div><p class="id">${esc(c.id)}</p><button class="smallbtn danger" data-action="delete-choice">선택지 삭제</button>`:`${field('장면 제목','title',s.title)}${field('이야기 본문','body',s.body,'textarea')}<div class="sectionlabel">장면 이미지</div>${field('이미지 주소 (HTTPS)','image',s.image||'')}<div class="row"><button class="smallbtn" data-action="upload-image">↑ 이미지 업로드</button><button class="smallbtn" data-action="clear-image">이미지 지우기</button></div><div class="sectionlabel">이야기 연결</div><div class="row"><button class="smallbtn" data-action="add-choice">＋ 선택지 추가</button><button class="smallbtn" data-action="start">${project.start===s.id?'✓ 시작 장면':'시작으로 지정'}</button></div><p class="hint">미리보기의 선택지를 눌러 다음 장면과 효과를 설정하세요.</p><div class="sectionlabel">고유 ID · 자동 유지</div><p class="id">${esc(s.id)}</p><div class="row"><button class="smallbtn" data-action="move-up">↑ 위로</button><button class="smallbtn" data-action="move-down">↓ 아래로</button><button class="smallbtn danger" data-action="delete-scene">삭제</button></div>`}<div class="sectionlabel">플레이어 빌딩</div><p class="hint">${(project.stats||[]).map(d=>displayText(d.name)+' ('+d.min+'–'+d.max+')').join('<br>')||'스탯 항목을 추가해 주세요.'}</p><button class="smallbtn" data-action="add-stat">＋ 빌딩 스탯 추가</button><div class="sectionlabel">작품 정보</div>${field('작품 제목','projectTitle',project.title)}<div class="effect-note">✧ <span>문구와 배치를 수정해도 고유 ID는 유지돼요. 기존 플레이 기록을 이어갈 수 있어요.</span></div>`}
function weather(){return activeTheme().presentation.background()}
function acrylicSkyWeather(){
 return '<div class="weather-world acrylic-sky-world" aria-hidden="true"></div>';
}
function lifeContinuesWeather(){
 return '<div class="weather-world life-continues-world" aria-hidden="true"><i></i><i></i></div>';
}
function childhoodAbyssWeather(){
 const stars=Array.from({length:19},(_,i)=>
  `<i class="abyss-ambient-star" style="--x:${4+i*37%93}%;--y:${5+i*19%90}%;--size:${5+i*7%15}px;--cycle:${4+i%5}s;--delay:${-i*1.17}s"></i>`
 ).join('');
 const rings=Array.from({length:7},(_,i)=>
  `<i class="abyss-ambient-ring" style="--x:${7+i*29%86}%;--y:${18+i*23%77}%;--size:${104+i*19%125}px;--cycle:${7+i%4}s;--delay:${-i*1.53}s"></i>`
 ).join('');
 return `<div class="weather-world childhood-abyss-world" aria-hidden="true"><div class="abyss-ambient-particles">${stars+rings}</div></div>`;
}
function radioWave(){
 return '<svg class="radio-wave" viewBox="0 0 160 44" fill="none"><path class="radio-wave-baseline" d="M0 22H160"/><path class="radio-wave-trace" d="M0 22H20L25 20L31 25L36 17L42 28L47 13L52 34L57 7L63 38L69 16L75 28L81 19L86 24H91L97 17L103 29L108 11L114 33L120 16L126 26L132 20L138 23L144 22H160"/></svg>';
}
function lastRadioWeather(){
 const drops=Array.from({length:26},(_,i)=>
  `<i style="--x:${(i*37+3)%100}%;--delay:${-(i%13)*.38}s;--speed:${1.1+(i%7)*.2}s;--length:${36+i%6*10}px;--opacity:${.13+i%4*.06}"></i>`
 ).join('');
 return `<div class="weather-world last-radio-world" aria-hidden="true"><div class="rain-layer radio-window-rain">${drops}</div><div class="radio-broadcast"><i></i><i></i><i></i></div><div class="radio-dial">${radioWave()}<i class="radio-paw"></i></div></div>`;
}
const velvetTrainStarColors=['#527bff','#caff8a','#cb9dff','#ff8795','#ffe583','#8fe0ff'];
function velvetTrainStarStyle(color){
 return `--star-x:${(Math.random()*96+2).toFixed(1)}%;--star-y:${(Math.random()*94+3).toFixed(1)}%;--star-size:${(Math.random()*9+4).toFixed(1)}px;--star-color:${color}`;
}
function velvetTrainWeather(){
 const stars=Array.from({length:30},(_,i)=>
  `<span style="--star-cycle:${(3.8+Math.random()*6).toFixed(2)}s;--star-delay:${(-Math.random()*8).toFixed(2)}s"><i class="velvet-train-star" style="${velvetTrainStarStyle(velvetTrainStarColors[i%velvetTrainStarColors.length])}"></i></span>`
 ).join('');
 return `<div class="weather-world velvet-train-world" aria-hidden="true"><div class="velvet-train-stars">${stars}</div><div class="velvet-train-frame"></div></div>`;
}
function cafeSternaPeriod(hour){
 if(hour<5||hour>=18)return 'evening';
 if(hour<7)return 'dawn';
 return hour<12?'morning':'lunch';
}
const cafeSternaSessionPeriod=cafeSternaPeriod(new Date().getHours());
const cafeStaffArtwork=Array.from({length:56},(_,index)=>
 `assets/cafe-staff/staff-${String(index+1).padStart(2,'0')}.webp`
);
const cafeStaffSeen=new Set();
let cafeStaffOrder;
function chroniaDial(){
 const teeth=Array.from({length:24},(_,i)=>`<path transform="rotate(${i*15} 60 60)" d="M60 5v${i%2?6:11}"/>`).join('');
 return `<svg class="chronia-dial" aria-hidden="true" viewBox="0 0 120 120" fill="none" stroke="currentColor">
  <circle cx="60" cy="60" r="57"/><circle cx="60" cy="60" r="42"/><circle cx="60" cy="60" r="40"/>
  <g stroke-width="1.6">${teeth}</g>
  <g class="chronia-gear" stroke-width="5"><circle cx="45" cy="75" r="14" stroke-dasharray="4 4"/><circle cx="45" cy="75" r="9"/><circle cx="45" cy="75" r="3"/></g>
  <path stroke-width="2" d="M60 60 34 44"/><path class="chronia-hand" d="M60 69V19l-2 8h4l-2-8"/>
  <circle cx="60" cy="60" r="3" fill="currentColor"/></svg>`;
}
function chroniaWeather(){
 const sky=`<div class="weather-world chronia-world ${screen==='start'?'chronia-title':''}" aria-hidden="true">
  ${chroniaDial()}<i></i><i></i><i></i>
  <div class="chronia-charms">${['✦','☾','✧','✦','☽','✧'].map((symbol,i)=>`<span style="--drop:${[9,16,6,12,8,17][i]}vh">${symbol}</span>`).join('')}</div>
 </div>`;
 if(screen==='start')return sky;
 const cast=['bonnet','crown','ribbon'].map((id,i)=>`
  <button type="button" class="chronia-idol" aria-label="Chronia ${['왼쪽','가운데','오른쪽'][i]} 멤버 응원하기" style="--phase:-${i*1.6}s">
   <span><i><img src="assets/chronia/${id}.webp" alt="" draggable="false"><img src="assets/chronia/${id}-smile.webp" alt="" draggable="false"></i></span>
  </button>`).join('');
 return sky+`<div class="chronia-stage">${cast}</div>`;
}
function chroniaTouchImpact(event){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const stars=Array.from({length:16},(_,i)=>{
  const angle=(i+Math.random()*.6)*Math.PI/8,r=26+Math.random()*65;
  return `<i style="--x:${Math.cos(angle)*r}px;--y:${Math.sin(angle)*r}px;--size:${9+Math.random()*14}px">${i%3?'✦':'★'}</i>`;
 }).join('');
 appendTouchImpact(...touchImpactOrigin(event),'chronia-sparks',stars,850);
}
document.addEventListener('click',event=>{
 const idol=event.target.closest?.('.chronia-idol');
 if(!idol)return;
 clearTimeout(idol.smileTimer);
 idol.classList.add('smiling');
 idol.smileTimer=setTimeout(()=>idol.classList.remove('smiling'),2200);
 const {left,top,width,height}=idol.getBoundingClientRect();
 const hearts=Array.from({length:7},(_,i)=>`<i style="--x:${(i-3)*17}px;--y:-${38+Math.random()*64}px;--size:${14+Math.random()*12}px">♥</i>`).join('');
 appendTouchImpact(document.body,left+width/2,top+height*.3,'chronia-hearts',hearts,970);
});

function birthdayWeather(){
 const confetti=Array.from({length:44},(_,i)=>
  `<i style="left:${Math.random()*100}%;--fall:${8+Math.random()*10}s;--delay:-${Math.random()*18}s;--drift:${Math.random()*22-11}vw;--size:${4+i%6}px"></i>`
 ).join('');
 return `<div class="weather-world birthday-world">
  <div class="birthday-scene"><div class="birthday-art"></div>
   <button type="button" data-action="birthday-cake" aria-label="케이크 촛불 밝기 전환" aria-pressed="${candlesLit}">
    <i></i><i></i><i></i>
   </button>
  </div>
  <div class="birthday-confetti" aria-hidden="true">${confetti}</div>
 </div>`;
}
function birthdayTouchImpact(event){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const petals=Array.from({length:18},(_,i)=>{
  const angle=(i+Math.random())*Math.PI/9,r=20+Math.random()*55;
  return `<i style="--x:${Math.cos(angle)*r}px;--y:${Math.sin(angle)*r}px;--turn:${Math.random()*480-240}deg;--delay:${Math.random()*110}ms"></i>`;
 }).join('');
 appendTouchImpact(...touchImpactOrigin(event),'birthday-touch',petals,1250);
}
function cafeSternaWeather(){
 return `<div class="weather-world cafe-sterna-world" data-period="${cafeSternaSessionPeriod}" aria-hidden="true"><div class="cafe-photo-focus"></div><div class="cafe-dream-haze"></div><div class="cafe-ornament-frame"></div></div><div class="cafe-staff-stage"></div>`;
}
const cafeStaffMax=9;
const cafeStaffPending=new Set();
function varyCafeMotion(sprite){
 const patterns=['cafe-staff-sway','cafe-staff-bob','cafe-staff-lean'];
 const angle=(3+Math.random()*5)*(Math.random()<.5?1:-1);
 sprite.style.setProperty('--staff-motion',patterns[Math.floor(Math.random()*patterns.length)]);
 sprite.style.setProperty('--staff-angle',angle+'deg');
 sprite.style.setProperty('--staff-cycle',(2.1+Math.random()*2.2)+'s');
 sprite.style.setProperty('--staff-phase',(-Math.random()*4)+'s');
}
async function greetCafeStaff(sprite,index){
 if(sprite.classList.contains('greeting'))return;
 // Reserve outside all visible slots, including those a resize could reveal.
 const choices=cafeStaffOrder.slice(cafeStaffMax).filter(src=>!cafeStaffPending.has(src));
 if(!choices.length)return;
 const src=choices[Math.floor(Math.random()*choices.length)];
 cafeStaffPending.add(src);
 sprite.classList.remove('cafe-staff-arriving');
 sprite.classList.add('greeting');
 const next=new Image();
 next.alt='';
 next.draggable=false;
 next.src=src;
 try{
  const exit=sprite.getAnimations().find(a=>a.animationName==='cafe-staff-exit');
  await Promise.all([next.decode(),exit?.finished]);
  if(!sprite.isConnected)return;
  const slot=cafeStaffOrder.indexOf(src);
  cafeStaffOrder[slot]=cafeStaffOrder[index];
  cafeStaffOrder[index]=src;
  cafeStaffSeen.add(src);
  sprite.querySelector('img').replaceWith(next);
  varyCafeMotion(sprite);
  sprite.style.setProperty('--staff-delay','0ms');
 }catch{
  // Bring the current character back if the replacement failed to load.
 }finally{
  cafeStaffPending.delete(src);
  sprite.classList.remove('greeting');
  sprite.classList.add('cafe-staff-arriving');
 }
}
function cafeStaffAt(event){
 if(preferences.theme!=='cafe-sterna'||event.target.closest('button,a,input,select,textarea,label,dialog,[data-action],.thought-limit-page,.game-header'))return;
 const stage=$('#app .cafe-staff-stage');
 if(!stage)return;
 const rect=stage.getBoundingClientRect();
 if(event.clientY<rect.top+18||event.clientY>rect.bottom||event.clientX<rect.left||event.clientX>=rect.right)return;
 const index=Math.floor((event.clientX-rect.left)*stage.childElementCount/rect.width);
 return stage.children[index];
}
// The start screen is painted over the staff. Forward taps through its empty space.
document.addEventListener('click',event=>{
 if(event.detail&&preferences.theme==='cafe-sterna')cafeStaffAt(event)?.click();
});
function syncCafeStaff(){
 const stage=$('#app .cafe-staff-stage');
 if(!stage||!cafeStaffArtwork.length)return;
 if(!cafeStaffOrder){
  cafeStaffOrder=[...cafeStaffArtwork];
  for(let i=cafeStaffOrder.length-1;i>0;i--){
   const j=Math.floor(Math.random()*(i+1));
   [cafeStaffOrder[i],cafeStaffOrder[j]]=[cafeStaffOrder[j],cafeStaffOrder[i]];
  }
 }
 const visible=Math.min(cafeStaffOrder.length,cafeStaffMax,Math.max(3,Math.round(stage.clientWidth/160)));
 stage.style.setProperty('--staff-count',visible);
 while(stage.childElementCount>visible)stage.lastElementChild.remove();
 for(let i=stage.childElementCount;i<visible;i++){
  const src=cafeStaffOrder[i],sprite=document.createElement('button'),img=document.createElement('img');
  sprite.type='button';
  sprite.setAttribute('aria-label',`카페 직원 ${i+1}에게 인사하기`);
  sprite.addEventListener('click',()=>greetCafeStaff(sprite,i));
  sprite.innerHTML='<span class="cafe-cheer" aria-hidden="true"><i></i><i></i><i></i></span>';
  sprite.className='cafe-staff-sprite';
  sprite.style.setProperty('--staff-delay',`${i*85}ms`);
  varyCafeMotion(sprite);
  img.alt='';
  img.decoding='async';
  img.draggable=false;
  if(!cafeStaffSeen.has(src)){
   img.addEventListener('load',()=>{
    if(!sprite.isConnected||cafeStaffSeen.has(src))return;
    cafeStaffSeen.add(src);
    sprite.classList.add('cafe-staff-arriving');
   },{once:true});
  }
  sprite.appendChild(img);
  stage.appendChild(sprite);
  img.src=src;
 }
}
window.addEventListener?.('resize',syncCafeStaff,{passive:true});
document.addEventListener('animationiteration',e=>{
 if(e.animationName!=='velvet-train-twinkle'||!e.target.classList.contains('velvet-train-star'))return;
 e.target.style.cssText=velvetTrainStarStyle(velvetTrainStarColors[Math.floor(Math.random()*velvetTrainStarColors.length)]);
});
function rainWeather(){return `<div class="weather-world" aria-hidden="true"><div class="city-view"></div><div class="window-frame frame-one"></div><div class="window-frame frame-two"></div><div class="rain-layer">${Array.from({length:58},(_,i)=>`<i style="--x:${(i*37+3)%100}%;--delay:${-(i%13)*.43}s;--speed:${.9+(i%7)*.17}s;--length:${45+i%6*15}px;--opacity:${.12+i%5*.06}"></i>`).join('')}</div><div class="window-mist"></div><div class="glass-drops">${Array.from({length:25},(_,i)=>`<i style="left:${(i*31+9)%100}%;top:${(i*47+2)%100}%;--drop-size:${3+i%5*2}px;--drift:${14+i%7}s;animation-delay:${-i*1.2}s"></i>`).join('')}</div><div class="weather-shade"></div></div>`}
function geometricGlyphs(text){const glyphs={K:'M0 0V24M16 0L0 16M6 10L16 24M4 12H12',B:'M0 0V24H12L16 20V16L8 12L16 8V4L12 0ZM0 12H8',M:'M0 24V0L8 12L16 0V24M4 8L8 16L12 8',W:'M0 0L4 24L8 12L12 24L16 0M4 16L8 4L12 16',S:'M16 0H4L0 4V8L16 16V20L12 24H0M4 0L12 8M4 16L12 24',H:'M0 0V24M16 0V24M0 12H16M8 8V16',P:'M0 24V0H12L16 4V8L12 12H0M4 4H12',T:'M0 0H16M8 0V24M4 8L8 12L12 8',Y:'M0 0L8 12L16 0M8 12V24M4 20H12',U:'M0 0V16L8 24L16 16V0M4 16L8 20L12 16',Z:'M0 0H16L0 24H16M4 12H12',V:'M0 0L8 24L16 0M4 4L8 12L12 4',G:'M16 4L12 0H4L0 4V20L4 24H16V12H8M8 16H16',F:'M0 24V0H16L8 8H0M0 12H12L8 16',A:'M0 24L8 0L16 24M4 16H12M8 0V8',I:'M8 0V24M4 4L8 0L12 4M4 20L8 24L12 20M4 12H12',L:'M0 0V24H16L8 16M0 8L8 0',E:'M16 0H0V24H16M0 0L8 8H0M0 12H12L8 16M0 24L8 16',D:'M0 0V24H8L16 16V8L8 0ZM0 8H8V16H0',N:'M0 24V0L16 24V0M0 16L4 12M12 12L16 8',O:'M8 0L16 8V16L8 24L0 16V8ZM4 8L12 16',R:'M0 24V0H12L16 4V8L0 16M8 12L16 24',C:'M16 0H8L0 8V16L8 24H16M0 12H8',X:'M0 0L16 24M16 0L0 24M4 12H12','^':'M0 12L8 0L16 12','!':'M8 0V16M5 21L8 18L11 21L8 24Z','>':'M0 0L16 12L0 24','&':'M16 24L0 8L8 0L16 8L0 24H16M0 16H16','[':'M16 0H4V24H16M0 8H8','+':'M0 12H16M8 4V20'};let x=0;const paths=[...text.toUpperCase()].map(c=>{if(c===' '){x+=16;return ''}const path='<path d="'+(glyphs[c]||'M0 12L8 0L16 12L8 24Z')+'" transform="translate('+x+' 2)"/>';x+=24;return path}).join('');return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${Math.max(16,x-8)} 30" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="square" stroke-linejoin="miter">${paths}</g></svg>`}
function runeInscription(){return `<div class="rune-ornament" role="img" aria-label="Failed and Find"><span class="rune-rule" aria-hidden="true"></span>${geometricGlyphs('Failed and Find')}<span class="rune-rule" aria-hidden="true"></span></div>`}
function cipherNote(){const phrase='O r^!>&[+na ne dece arcele le arcadia';return `<div class="cipher-note" role="img" aria-label="${esc(phrase)}">${phrase.split(' ').map((word,i)=>`<span class="cipher-word ${i===1?'corrupted-word':''}">${geometricGlyphs(word)}${i===1?'<span class="glitch-slice">'+geometricGlyphs(word)+'</span>':''}</span>`).join('')}</div>`}

function startUI(){const hasProgress=save.build.completed||save.history.length||save.build.name||save.build.cutscene?.scene!=='opening';return `<main class="start-screen">${runeInscription()}<div class="start-top"><span class="edition">SUNSHOWER / CURTAIN WALL</span><span class="weather-status" aria-label="현재 버전"><i></i> v${APP_VERSION}</span></div><section class="start-card"><div class="title-rule"></div><p class="start-kicker">AN INTERACTIVE STORY</p><h1 class="start-title"><img src="assets/sunshower-umbrella-vine.webp" alt="여우비와 커튼월" width="1254" height="1254" fetchpriority="high"></h1><p class="start-description">이유없는 비처럼 살아가며 운다.</p><button class="start-button" data-action="enter"><span>${hasProgress?'이야기 이어가기':'이야기 시작하기'}</span><span aria-hidden="true">↗</span></button>${hasProgress?'<p class="continue-note">수사관 데이터 감지됨</p>':''}<button class="start-import" data-action="open-transfer">저장한 데이터로 시작하기 <span>→</span></button></section><div class="start-bottom"><span>선택한다는 것은 살아간다는 것이다</span><span class="window-coordinate">Arcadia_Area1-Sapis_Enig.Asso</span></div><div class="window-caption" aria-hidden="true">THROUGH THE GLASS<br><span>A WORLD OF YOUR CHOICES</span></div></main>`}
function render(){applyPreferences();if(repairCardTheme())put(playerSaveKey(),save);if(!canOpenPlayerTab(playerTab))playerTab='building';nameCompositionActive=false;const stage=screen==='game'&&playerTab==='building'&&!save.build.completed?buildingPosition(project,save.build).stage:null,impact=stage?.entryEffect==='white-impact'&&renderedBuildingScene!==stage.id;renderedBuildingScene=stage?.id||null;const state=replay(project,save);document.title='여우비와 커튼월';$('#app').innerHTML=weather()+(screen==='start'?settingsButton('start-settings')+startUI():`<header class="game-header"><div class="game-brand"><button class="menu-toggle" data-action="menu" aria-label="다섯 탭 메뉴 열기" aria-haspopup="dialog" aria-expanded="false"><span></span><span></span></button><button class="wordmark" data-action="title-screen">여우비와 커튼월<small>SUNSHOWER & CURTAIN WALL</small></button></div><div class="header-state">${settingsButton()}<button class="home-button" data-action="title-screen" aria-label="시작 화면으로">↗</button></div></header>`+playerUI(state)+`<footer class="game-footer"><span>여우비와 커튼월</span><span>YOUR CHOICES, LIKE RIPPLES IN THE RAIN.</span></footer>`)+(impact?'<div class="scene-white-impact" aria-hidden="true"><i></i></div>':'');syncCafeStaff();syncThoughtHelperLayer()}
const investigatorTabs=[
 {id:'building',icon:'assets/menu-building-3d64ae3ead.png',label:'인적 정보',quote:'나라는 건 어떻게 증명되는가?',description:'수사관의 프로필을 설정합니다'},
 {id:'story',icon:'assets/menu-story-d09b624afb.png',label:'진술 내용',quote:'누가, 언제, 어디서, 무엇을, 어떻게, 왜.',description:'수사관의 사건 기록을 살펴봅니다'},
 {id:'bonds',icon:'assets/menu-bonds-bc40a3cf01.png',label:'연락처',quote:'무엇으로 그들을 고정하는가?',description:'수사관이 아는 이들에 대해 찾아봅니다'},
 {id:'info',icon:'assets/menu-transfer-048284754c.png',label:'데이터베이스',quote:'각본가라기 보다는 편집자에 가까울 것.',description:'아르카디아의 정보를 찾고 추론합니다'},
 {id:'transfer',icon:'assets/menu-info-8720f06b4b.png',label:'익스트렉션/인스크립트',quote:'Arcadia.',description:'수사관의 존재를 추출하고, 새깁니다'}
];
function canOpenPlayerTab(id){
 return investigatorTabs.some(tab=>tab.id===id)
  && (save.build.completed||id==='building'||id==='transfer');
}
function menuUI(){modal(`<div class="drawer-top"><span class="eyebrow">여우비와 커튼월</span><button class="quiet" data-action="close" aria-label="수사관의 가방 닫기">✕</button></div><h2>수사관의 가방</h2><p class="suitcase-subtitle">Suitcase of Investigator</p><nav aria-label="수사관의 가방" class="drawer-nav">${investigatorTabs.map(tab=>`<button data-action="player-tab" data-id="${tab.id}" class="${playerTab===tab.id?'active':''} ${!canOpenPlayerTab(tab.id)?'locked':''}" ${!canOpenPlayerTab(tab.id)?'disabled aria-disabled="true" title="프로필 작성 완료 후 열립니다"':''} ${playerTab===tab.id?'aria-current="page"':''}><span class="nav-icon-slot" aria-hidden="true"><img src="${tab.icon}" alt="" width="64" height="68" decoding="async"></span><span class="nav-text"><b class="nav-title">${tab.label}</b><span class="nav-quotation">${tab.quote}</span><small class="nav-description">${tab.description}</small></span><span class="nav-arrow" aria-hidden="true">${!canOpenPlayerTab(tab.id)?'⌑':'↗'}</span></button>`).join('')}</nav>${cipherNote()}`);$('#modal').classList.add('navigation-dialog');$('.menu-toggle')?.setAttribute('aria-expanded','true')}

let drawerCloseTimer=null;
function modal(html){resetDialogTouchEffects();clearTimeout(drawerCloseTimer);drawerCloseTimer=null;const dialog=$('#modal');dialog.classList.remove('navigation-dialog','drawer-closing','settings-dialog','customization-dialog');dialog.setAttribute('aria-label','여우비와 커튼월');$('#modalBody').innerHTML=html;if(!dialog.open)dialog.showModal();syncThoughtHelperLayer()}
function close(){resetDialogTouchEffects();const dialog=$('#modal'),focusTarget=dialog.classList.contains('customization-dialog')?'[data-action="custom-section"][data-id="'+customSection+'"]':dialog.classList.contains('settings-dialog')?'.settings-toggle':'.menu-toggle';const finish=()=>{clearTimeout(drawerCloseTimer);drawerCloseTimer=null;dialog.close();dialog.classList.remove('drawer-closing');$('.menu-toggle')?.setAttribute('aria-expanded','false');syncThoughtHelperLayer();$(focusTarget)?.focus()};$('.menu-toggle')?.setAttribute('aria-expanded','false');if(dialog.open&&dialog.classList.contains('navigation-dialog')&&!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches){if(dialog.classList.contains('drawer-closing'))return;dialog.classList.add('drawer-closing');drawerCloseTimer=setTimeout(finish,220)}else finish()}
function afterEdit(){persist();const r=replay(project,save);save={...normalizePlayer(save),history:r.history};persist();render();if(r.warning)toast(r.warning)}
async function choose(id){if(busy)return;const r=replay(project,save),c=r.scene.choices.find(c=>c.id===id);if(!c||r.score<c.min)return;busy=true;try{await new Promise(resolve=>setTimeout(resolve,620));save.history.push({choice:c.id});persist();}finally{busy=false;render()}}
function prismTransition(commit){if(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches){commit();return Promise.resolve()}busy=true;endAllRippleHolds();return (async()=>{let overlay,release=()=>{},committed=false,cancelled=false,wake=null;const subscriptions=[];const stop=()=>{cancelled=true;wake?.()};const wait=ms=>cancelled?Promise.resolve():new Promise(resolve=>{const done=()=>{clearTimeout(timer);wake=null;resolve()},timer=setTimeout(done,ms);wake=done});const listen=(target,type,callback)=>{if(!target?.addEventListener)return;target.addEventListener(type,callback,{passive:true});subscriptions.push(()=>target.removeEventListener(type,callback))};try{const viewport=effectViewport(),snapshot=sceneSnapshot(viewport),pieces=screenFragments(viewport.width,viewport.height);release=lockTransitionScroll(viewport);overlay=document.createElement('div');overlay.className='prism-transition character-intervention fast-intervention';overlay.setAttribute('aria-hidden','true');Object.assign(overlay.style,{left:viewport.left+'px',top:viewport.top+'px',width:viewport.width+'px',height:viewport.height+'px',right:'auto',bottom:'auto'});overlay.style.setProperty('--observer-height',viewport.height*(viewport.width<640?1.32:1.38)+'px');overlay.style.setProperty('--seal-size',Math.min(viewport.width*(viewport.width<640?1.08:.84),viewport.height*.9,710)+'px');overlay.innerHTML='<div class="observer-veil"></div>'+observerPresence()+'<div class="prism-shards">'+fragmentMarkup(viewport,snapshot,pieces)+'</div>'+fractureMesh(viewport,pieces)+'<div class="prism-refraction"></div><div class="prism-scanlines"></div>'+prismMagicLayer();overlay.addEventListener('pointerdown',event=>event.stopPropagation());document.body.appendChild(overlay);document.body.classList.add('is-prism-break');listen(window,'resize',()=>{const now=effectViewport();if(Math.abs(now.width-viewport.width)>40||Math.abs(now.height-viewport.height)>120)stop()});listen(window.visualViewport,'resize',()=>{const now=effectViewport();if(Math.abs(now.width-viewport.width)>40||Math.abs(now.height-viewport.height)>120)stop()});listen(document,'visibilitychange',()=>{if(document.hidden)stop()});await wait(1640);commit();committed=true;release(true);document.querySelectorAll('#app .build-cutscene,#app .player-panel').forEach(node=>{node.style.animation='none'});if(!cancelled){const incoming=fragmentSceneMarkup(sceneSnapshot(viewport));overlay.querySelectorAll('.shard-surface').forEach(face=>{face.innerHTML=incoming});await wait(1560)}}finally{wake?.();subscriptions.forEach(remove=>remove());release(committed);overlay?.remove();document.body.classList.remove('is-prism-break');busy=false}})()}
function effectViewport(){const visual=window.visualViewport,zoomed=visual&&Math.abs((visual.scale||1)-1)>.01;return {width:Math.max(1,Math.round(zoomed?visual.width:window.innerWidth)),height:Math.max(1,Math.round(visual?.height||window.innerHeight)),left:zoomed?visual.offsetLeft||0:0,top:visual?.offsetTop||0,layoutWidth:document.documentElement.clientWidth}}
function lockTransitionScroll(viewport){const body=document.body,root=document.documentElement,props=['position','top','left','width','overflow'],saved=Object.fromEntries(props.map(key=>[key,body.style[key]])),behavior=root.style.scrollBehavior,x=window.scrollX||0,y=window.scrollY||0;let released=false;root.style.scrollBehavior='auto';Object.assign(body.style,{position:'fixed',top:-y+'px',left:-x+'px',width:viewport.layoutWidth+'px',overflow:'hidden'});return success=>{if(released)return;released=true;for(const key of props)body.style[key]=saved[key];window.scrollTo(success?0:x,success?0:y);root.style.scrollBehavior=behavior}}
function sceneSnapshot(viewport){const source=$('#app'),rect=source.getBoundingClientRect(),clone=source.cloneNode(true);clone.removeAttribute('id');clone.querySelectorAll('[id]').forEach(node=>node.removeAttribute('id'));clone.querySelectorAll('.rain-layer,.glass-drops,.abyss-ambient-particles,.touch-impact,script,iframe,video,audio').forEach(node=>node.remove());const weather=clone.querySelector('.weather-world');if(weather)Object.assign(weather.style,{position:'absolute',left:viewport.left-rect.left+'px',top:viewport.top-rect.top+'px',width:viewport.width+'px',height:viewport.height+'px'});return {markup:clone.outerHTML,left:rect.left-viewport.left,top:rect.top-viewport.top,width:rect.width}}
function screenFragments(width,height){const columns=width<640?4:6,rows=width<640?3:4,points=Array.from({length:rows+1},(_,row)=>Array.from({length:columns+1},(_,column)=>[column*width/columns+(column>0&&column<columns?Math.sin(row*19+column*7)*width/columns*.16:0),row*height/rows+(row>0&&row<rows?Math.sin(row*11+column*17)*height/rows*.16:0)])),pieces=[];for(let row=0;row<rows;row++)for(let column=0;column<columns;column++){const a=points[row][column],b=points[row][column+1],c=points[row+1][column+1],d=points[row+1][column];const triangles=(row+column)%2?[[a,b,d],[b,c,d]]:[[a,b,c],[a,c,d]];for(const triangle of triangles){const x=Math.min(...triangle.map(p=>p[0])),y=Math.min(...triangle.map(p=>p[1])),w=Math.max(...triangle.map(p=>p[0]))-x,h=Math.max(...triangle.map(p=>p[1]))-y,cx=triangle.reduce((n,p)=>n+p[0],0)/3,cy=triangle.reduce((n,p)=>n+p[1],0)/3,index=pieces.length;pieces.push({x,y,width:w,height:h,points:triangle,clip:'polygon('+triangle.map(p=>((p[0]-x)/w*100).toFixed(4)+'% '+((p[1]-y)/h*100).toFixed(4)+'%').join(',')+')',dx:(cx/width-.5)*width*.8+Math.sin(index*2.7)*width*.08,dy:(cy/height-.5)*height*.6,turn:(index%2?1:-1)*(9+index%5*4)})}}return pieces}
function fragmentSceneMarkup(snapshot){return '<div class="shatter-copy" inert style="left:'+snapshot.left+'px;top:'+snapshot.top+'px;width:'+snapshot.width+'px">'+snapshot.markup+'</div>'}
function fragmentMarkup(viewport,snapshot,pieces){const markup=fragmentSceneMarkup(snapshot);return pieces.map(piece=>'<div class="prism-shard screen-piece" style="left:'+piece.x+'px;top:'+piece.y+'px;width:'+(piece.width+.15)+'px;height:'+(piece.height+.15)+'px;clip-path:'+piece.clip+';--shift-x:'+piece.dx+'px;--shift-y:'+piece.dy+'px;--piece-turn:'+piece.turn+'deg"><div class="shard-surface" style="left:'+-piece.x+'px;top:'+-piece.y+'px;width:'+viewport.width+'px;height:'+viewport.height+'px">'+markup+'</div></div>').join('')}
function fractureMesh(viewport,pieces){return '<svg class="fracture-mesh" viewBox="0 0 '+viewport.width+' '+viewport.height+'" aria-hidden="true"><g fill="none" stroke="#d6b6ff" stroke-width=".55">'+pieces.map(piece=>'<path d="M'+piece.points.map(point=>point.join(' ')).join('L')+'Z"/>').join('')+'</g></svg>'}
function observerPresence(){return '<div class="observer-presence"><img class="observer-silhouette" src="assets/observer-silhouette-b5df547157.webp" alt=""><div class="observer-glass"></div></div>'}
function prismMagicLayer(){return crystalFlowerMarkup().replaceAll('<path ','<path pathLength="1" ').replaceAll('<circle ','<circle pathLength="1" ')}
function crystalFlowerMarkup(){const petals=Array.from({length:8},(_,i)=>'<g class="crystal-petal" transform="rotate('+(i*45)+' 150 150)"><path d="M150 146L129 107L150 40L171 107Z" fill="url(#crystal-petal-light)" stroke="#dec7ff" stroke-width=".85"/><path d="M150 40V146M129 107L150 117L171 107M150 117L138 91M150 117L162 91" fill="none" stroke="#f1e2ff" stroke-opacity=".65" stroke-width=".55"/><path d="M150 40L129 107L150 117Z" fill="#7846b8" fill-opacity=".16"/></g>').join('');const inner=Array.from({length:8},(_,i)=>'<g transform="rotate('+(i*45+22.5)+' 150 150)"><path d="M150 149L140 123L150 83L160 123Z" fill="url(#crystal-petal-inner)" stroke="#d6b4f9" stroke-width=".55"/><path d="M150 83V149M140 123L150 130L160 123" fill="none" stroke="#ead2ff" stroke-opacity=".65" stroke-width=".45"/></g>').join('');const orbit=Array.from({length:12},(_,i)=>'<g transform="rotate('+(i*30)+' 150 150)"><path d="M150 13L154 23L150 33L146 23Z" fill="#b589e9" fill-opacity=".24" stroke="#dcc3ff" stroke-width=".55"/><path d="M150 13V33" stroke="#ead8ff" stroke-width=".4"/></g>').join('');return '<svg class="prism-sigil crystal-flower" viewBox="0 0 300 300" aria-hidden="true"><defs><linearGradient id="crystal-petal-light" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#efd8ff" stop-opacity=".5"/><stop offset=".46" stop-color="#b184e4" stop-opacity=".18"/><stop offset="1" stop-color="#60359c" stop-opacity=".38"/></linearGradient><linearGradient id="crystal-petal-inner" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#dfc5ff" stop-opacity=".42"/><stop offset="1" stop-color="#8f5ccc" stop-opacity=".22"/></linearGradient><radialGradient id="crystal-flower-heart"><stop stop-color="#f3deff" stop-opacity=".75"/><stop offset="1" stop-color="#8450bf" stop-opacity=".38"/></radialGradient></defs><g fill="none" stroke="currentColor"><circle cx="150" cy="150" r="138" stroke-width=".45" opacity=".65"/><circle cx="150" cy="150" r="122" stroke-width=".5" stroke-dasharray="1 10" opacity=".7"/><circle cx="150" cy="150" r="116" stroke-width=".35" opacity=".3"/></g>'+orbit+petals+inner+'<g class="crystal-heart"><path d="M150 129L168 140V160L150 171L132 160V140Z" fill="url(#crystal-flower-heart)" stroke="#f1ddff" stroke-width="1"/><path d="M150 129V171M132 140L150 150L168 140M132 160L150 150L168 160" fill="none" stroke="#ead3ff" stroke-width=".6"/><path d="M150 141L156 150L150 159L144 150Z" fill="#f8e9ff" fill-opacity=".7"/></g></svg><div class="prism-magic">'+Array.from({length:18},(_,i)=>'<i class="prism-mote" style="--mote-x:'+((i*37+8)%100)+'%;--mote-y:'+((i*23+12)%100)+'%;--mote-dx:'+((i%2?1:-1)*(18+i%5*12))+'px;--mote-dy:'+(-20-i%7*9)+'px;--mote-delay:'+((i%6)*.017).toFixed(3)+'s"></i>').join('')+'</div>'}
function microRipples(random=Math.random){const count=2+Math.floor(random()*5);return Array.from({length:count},()=>{const angle=random()*Math.PI*2,radius=8+random()*16,size=10+random()*14,delay=.12+random()*.22,duration=.45+random()*.24;return `<i class="touch-ring touch-micro" style="left:${(Math.cos(angle)*radius).toFixed(1)}px;top:${(Math.sin(angle)*radius).toFixed(1)}px;--ring-size:${size.toFixed(1)}px;--ring-delay:${delay.toFixed(3)}s;--ring-duration:${duration.toFixed(3)}s"></i>`}).join('')}
function appendTouchImpact(host,x,y,variant,markup,lifetime=1150){
 const fx=document.createElement('span');
 fx.className=`touch-impact ${variant}${host.closest?.('dialog')===host?' in-dialog':''}`;
 fx.setAttribute('aria-hidden','true');
 fx.style.left=x+'px';
 fx.style.top=y+'px';
 fx.innerHTML=markup;
 const existing=document.querySelectorAll('.touch-impact');
 if(existing.length>=12)Array.from(existing).find(effect=>!effect.classList.contains('touch-impact-persistent'))?.remove();
 host.appendChild(fx);
 if(lifetime)setTimeout(()=>fx.remove(),lifetime);
 return fx;
}
function spawnRainImpact(host,x,y,variant,details='',lifetime){
 const rings='<i class="touch-ring touch-ring-one"></i><i class="touch-ring touch-ring-two"></i><i class="touch-ring touch-ring-three"></i>';
 return appendTouchImpact(host,x,y,variant,rings+details,lifetime);
}
function touchImpactOrigin(event){
 const dialog=event.target?.closest?.('dialog[open]'),rect=dialog?.getBoundingClientRect();
 return [
  dialog||document.body,
  event.clientX-(rect?.left||0)-(dialog?.clientLeft||0)+(dialog?.scrollLeft||0),
  event.clientY-(rect?.top||0)-(dialog?.clientTop||0)+(dialog?.scrollTop||0)
 ];
}
function rainImpact(event){
 if(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return;
 spawnRainImpact(...touchImpactOrigin(event),'rain-touch',microRipples());
}
function acrylicTouchImpact(event){
 if(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return;
 const sparkles=Array.from({length:event.held?8:9},(_,index)=>{
  const angle=event.held?Math.PI+Math.random()*Math.PI:index*2*Math.PI/9+Math.random()*.26;
  const distance=event.held?28+Math.random()*48:29+Math.random()*38;
  const dx=Math.round(Math.cos(angle)*distance),dy=Math.round(Math.sin(angle)*distance);
  const delay=event.held?index*22+Math.round(Math.random()*45):Math.round(Math.random()*55);
  return `<i class="acrylic-spark" style="--spark-x:${dx}px;--spark-y:${dy}px;--spark-delay:${delay}ms"></i>`;
 }).join('');
 const shrimp='<i class="acrylic-shrimp-burst"><b class="acrylic-shrimp-body"></b><b class="acrylic-shrimp-antenna"></b></i>';
 const effect=appendTouchImpact(...touchImpactOrigin(event),'acrylic-touch'+(event.held?' acrylic-touch-held':''),shrimp+sparkles);
 effect.style.setProperty('--shrimp-turn',Math.round(Math.random()*32-16)+'deg');
}
function lifeTouchImpact(event){
 if(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return;
 const mark=appendTouchImpact(...touchImpactOrigin(event),'life-touch','<i class="life-cut-trace"><b></b></i>',0);
 mark.style.setProperty('--life-cut-angle',(Math.random()*38-19).toFixed(1)+'deg');
 const fadeTimer=setTimeout(()=>mark.remove(),900);
 return {
  hold(){
   clearTimeout(fadeTimer);
   mark.classList.add('life-touch-held','touch-impact-persistent');
  },
  release(){
   if(!mark.classList.contains('life-touch-held'))return;
   mark.classList.remove('life-touch-held','touch-impact-persistent');
   mark.classList.add('life-touch-released');
   setTimeout(()=>mark.remove(),240);
  }
 };
}
function abyssTouchImpact(event){
 if(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return;
 const origin=touchImpactOrigin(event);
 const stars=Array.from({length:5},(_,i)=>{
  const angle=i*2*Math.PI/5+Math.random()*.35,travel=24+Math.random()*26;
  return `<i class="abyss-touch-star" style="--dx:${Math.round(Math.cos(angle)*travel)}px;--dy:${Math.round(Math.sin(angle)*travel)}px;--delay:${i*23}ms"></i>`;
 }).join('');
 spawnRainImpact(...origin,'abyss-touch',stars);
 let timer;
 return {
  hold(){
   const petals=(layer,offset,delay)=>Array.from({length:5},(_,index)=>
    `<b class="abyss-petal ${layer}" style="--petal-turn:${offset+index*72}deg;--petal-delay:${delay+index*16}ms"></b>`
   ).join('');
   const flower=`<i class="abyss-flower">${petals('outer',0,0)+petals('inner',36,88)}<em></em></i>`;
   const bloom=()=>{
    appendTouchImpact(...origin,'abyss-touch',flower);
    timer=setTimeout(bloom,900);
   };
   bloom();
  },
  release(){clearTimeout(timer)}
 };
}
function lastRadioTouchImpact(event){
 if(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return;
 const dial='<span class="radio-touch-signal">'+radioWave()+'</span>';
 const origin=touchImpactOrigin(event);
 const signal=spawnRainImpact(...origin,'radio-touch',dial,0);
 const fadeTimer=setTimeout(()=>signal.remove(),1150);
 const scatterPaws=()=>{
  const startAngle=Math.random()*Math.PI*2;
  const paws=Array.from({length:5},(_,i)=>{
   const angle=startAngle+i*2.4+Math.random()*.4;
   const distance=20+i*7+Math.random()*12;
   const dx=Math.round(Math.cos(angle)*distance),dy=Math.round(Math.sin(angle)*distance);
   const turn=Math.round(angle*180/Math.PI+90);
   return `<i class="radio-paw radio-touch-paw" style="--paw-x:${dx}px;--paw-y:${dy}px;--paw-turn:${turn}deg;--paw-size:${10+i%3*2}px;--paw-delay:${i*72}ms"></i>`;
  }).join('');
  appendTouchImpact(...origin,'radio-touch-sprinkle',paws,1000);
 };
 scatterPaws();
 let pawTimer;
 return {
  hold(){
   clearTimeout(fadeTimer);
   signal.classList.add('radio-touch-held','touch-impact-persistent');
   pawTimer=setInterval(scatterPaws,460);
  },
  release(){
   if(!signal.classList.contains('radio-touch-held'))return;
   clearInterval(pawTimer);
   signal.classList.remove('radio-touch-held','touch-impact-persistent');
   signal.classList.add('radio-touch-released');
   setTimeout(()=>signal.remove(),220);
  }
 };
}
function velvetTrainTouchImpact(event){
 if(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return;
 const origin=touchImpactOrigin(event);
 const ticket='<i class="velvet-ticket velvet-ticket-main"></i><i class="velvet-ticket velvet-ticket-stub"></i>';
 const burst=stamp=>{
  const start=Math.random()*Math.PI*2;
  const firstColor=Math.floor(Math.random()*velvetTrainStarColors.length);
  const sparks=Array.from({length:stamp?6:4},(_,i)=>{
   const angle=start+i*2.4,distance=14+Math.random()*34;
   const x=Math.round(Math.cos(angle)*distance),y=Math.round(Math.sin(angle)*distance);
   const color=velvetTrainStarColors[(firstColor+i)%velvetTrainStarColors.length];
   const delay=(stamp?55:0)+Math.round(Math.random()*65);
   return `<i class="velvet-ticket-spark" style="--spark-x:${x}px;--spark-y:${y}px;--spark-size:${5+i%3}px;--spark-color:${color};--spark-delay:${delay}ms"></i>`;
  }).join('');
  appendTouchImpact(...origin,'velvet-train-touch',(stamp?ticket:'')+sparks,640);
 };
 burst(true);
 let timer;
 return {
  hold(){burst(false);timer=setInterval(()=>burst(false),310)},
  release(){clearInterval(timer)}
 };
}
function cafeSternaTouchImpact(event){
 if(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return;
 const origin=touchImpactOrigin(event);
 const seal=appendTouchImpact(...origin,'cafe-touch','<i class="cafe-touch-seal"></i>',0);
 const fadeTimer=setTimeout(()=>seal.remove(),800);
 const scatter=()=>{
  const right=[[0,-22],[10,-34],[23,-39],[36,-34],[44,-21],[42,-6],[32,10],[18,24],[0,38]];
  const left=right.slice(1,-1).reverse().map(([x,y])=>[-x,y]);
  const particles=[...right,...left].map(([x,y],i)=>
   `<i class="cafe-particle" style="--cafe-dx:${x}px;--cafe-dy:${y}px;--cafe-size:${6+i%3*2}px"></i>`
  ).join('');
  appendTouchImpact(...origin,'cafe-touch',particles,660);
 };
 scatter();
 let timer;
 return {
  hold(){
   clearTimeout(fadeTimer);
   seal.classList.add('cafe-seal-held','touch-impact-persistent');
   scatter();
   timer=setInterval(scatter,550);
  },
  release(){
   if(!seal.classList.contains('cafe-seal-held'))return;
   clearInterval(timer);
   seal.classList.remove('cafe-seal-held','touch-impact-persistent');
   seal.classList.add('cafe-seal-released');
   setTimeout(()=>seal.remove(),240);
  }
 };
}
const inlineRippleActions=new Set([
 'toggle-monad',
 'race-primary','race-option','race-division','identity-trait','card-theme','display-collectible','set-theme'
]);
const rippleChoiceActions=new Set([
 ...inlineRippleActions,'choose','choose-building-scene','choose-gender','custom-section','menu','player-tab','apply-perk',
 'build-next','build-back','build-complete','speak-name','enter','event','event-complete'
]);
function choiceRipple(button,tone){
 if(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return;
 const scope=$('#modal').open?$('#modal'):$('#app');
 const matching=scope.contains(button)?button:Array.from(scope.querySelectorAll('button[data-action]'))
  .find(item=>item.dataset.action===button.dataset.action&&item.dataset.id===button.dataset.id);
 if(!matching)return;
 const choice=matching.closest('.identity-trait')||matching,layer=choice.parentElement;
 if(!layer)return;
 if(window.getComputedStyle(layer).position==='static')layer.classList.add('choice-impact-anchor');
 layer.classList.add('choice-impact-layer');
 const bounds=choice.getBoundingClientRect(),origin=layer.getBoundingClientRect();
 const x=bounds.left+bounds.width/2-origin.left-layer.clientLeft+layer.scrollLeft;
 const y=bounds.top+bounds.height/2-origin.top-layer.clientTop+layer.scrollTop;
 const effect=spawnRainImpact(layer,x,y,'choice-impact choice-impact-'+tone);
 effect.style.setProperty('--impact-ring-size',Math.max(230,Math.hypot(bounds.width,bounds.height)+108)+'px');
}
const rippleHolds=new Map();
let mysticProposalHold=null;
let suppressMysticReleaseClick=false;
function endRippleHold(id){const hold=rippleHolds.get(id);if(!hold)return;clearTimeout(hold.timer);rippleHolds.delete(id);hold.lifecycle?.release?.()}
function endAllRippleHolds(){for(const id of rippleHolds.keys())endRippleHold(id)}
function resetDialogTouchEffects(){
 cancelMysticProposalHold();
 endAllRippleHolds();
 for(const effect of document.querySelectorAll('#modal .touch-impact'))effect.remove();
}
function beginRippleHold(e){
 if(e.button!==0||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return;
 endRippleHold(e.pointerId);
 if(e.target?.closest?.('#mysticProposalHold,.cafe-staff-sprite')||cafeStaffAt(e))return;
 if(rippleChoiceActions.has(e.target?.closest?.('button[data-action]')?.dataset.action))return;
 if(e.target?.matches?.('dialog[open]')){
  const rect=e.target.getBoundingClientRect();
  if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)return;
 }
 const lifecycle=themeTouchImpact(e);
 if(rippleHolds.size>=4)return;
 const hold={target:e.target,clientX:e.clientX,clientY:e.clientY,timer:null,lifecycle};
 rippleHolds.set(e.pointerId,hold);
 if(lifecycle?.hold){
  hold.timer=setTimeout(()=>lifecycle.hold(),300);
  return;
 }
 const repeat=()=>{
  if(rippleHolds.get(e.pointerId)!==hold)return;
  hold.held=true;
  themeTouchImpact(hold);
  hold.timer=setTimeout(repeat,360);
 };
 hold.timer=setTimeout(repeat,300);
}
function moveRippleHold(e){const hold=rippleHolds.get(e.pointerId);if(!hold)return;if(e.pointerType==='mouse'&&e.buttons===0){endRippleHold(e.pointerId);return}hold.clientX=e.clientX;hold.clientY=e.clientY;hold.target=e.target}

const actions={
 'birthday-cake'(){
  if(preferences.theme!=='birth-after-end')return;
  candlesLit=!candlesLit;
  $('#app .birthday-scene button').setAttribute('aria-pressed',String(candlesLit));
 },
 'open-magic':openMagicTree,
 'toggle-monad'(id){
  if(!editableCustomization('privilege')||!monadDefinitions.some(m=>m.id===id))return;
  const {monads,earnedMonads}=save.build;
  if(earnedMonads.includes(id))return;
  const selected=new Set(monads);
  if(!selected.delete(id))selected.add(id);
  const next=normalizePlayer({...save,build:{...save.build,monads:[...selected],thoughtLimit:undefined}});
  if(!put(playerSaveKey(),next))return magicNotice('모나드를 저장하지 못했습니다. 저장 공간을 확인해 주세요.');
  save=next;
  syncMonads(id);
  refreshBuildingPoints();
 },
 'toggle-overlore'(){
  if(!editableCustomization('authorization')||!save.build.authorityAwakened)return;
  const editor=$('.overlore-editor');
  const current=save.build.overlore;
  if(!editor||(!current.defined&&!overloreReady(current)))return;
  const next={...save,build:{...save.build,overlore:{...current,defined:!current.defined}}};
  if(!put(playerSaveKey(),next))return magicNotice('오버로어를 저장하지 못했습니다. 저장 공간을 확인해 주세요.');
  save=next;
  editor.innerHTML=overloreEditorUI();
  editor.querySelector(current.defined?'input':'button').focus({preventScroll:true});
 },
 'confirm-mystic-proposal'(){finishMysticProposal(true)},
 'cancel-mystic-proposal'(){finishMysticProposal(false)},
 'reset-site-data'(){resetCurrentSiteData()},
 'thought-assist'(){if(busy||screen!=='game'||playerTab!=='building'||!canReceiveThoughtGift())return;try{const candidate=grantThoughtGift(save);if(!put(playerSaveKey(),candidate))return;const dialog=$('#modal'),inPopup=dialog.open&&dialog.classList.contains('customization-dialog');save=candidate;clearTimeout(thoughtGiftTimer);thoughtGiftPresentation={started:Date.now()};const scene=thoughtGiftPresentation;refreshBuildingPoints();if(inPopup)document.querySelector('.custom-popup-heading button')?.focus({preventScroll:true});thoughtGiftTimer=setTimeout(()=>finishThoughtGiftPresentation(scene),3600)}catch(e){toast(e.message)}},
 'identity-trait':changeIdentityTrait,
 'race-primary'(id){if(!editableRace()||!raceTypes.some(r=>r.id===id))return;commitRace(selectRace(save.build.race,id))},
 'race-option'(key){if(!editableRace()||!['immortal','mixed'].includes(key))return;commitRace({...save.build.race,[key]:!save.build.race[key]})},
 'race-division'(encoded){
  if(!editableRace())return;
  try{
   const [race,id]=JSON.parse(encoded);
   const current=save.build.race;
   if(![current.primary,current.secondary].includes(race)||!raceDefinition(race).divisions.some(item=>item.id===id))return;
   const divisions={...current.divisions};
   const ids=selectedRaceDivisionIds(current,race);
   if(allowsMultipleRaceDivisions(race)){
    divisions[race]=ids.includes(id)?ids.filter(value=>value!==id):[...ids,id];
   }else if(ids.includes(id)){
    delete divisions[race];
   }else{
    divisions[race]=id;
   }
   commitRace({...current,divisions});
  }catch{toast('분화 선택을 확인해 주세요.')}
 },

 'upload-portrait'(){if(editableProfile()&&!portraitProcessing)$('#characterPortraitFile').click()},
 'clear-portrait'(){if(!editableProfile())return;portraitUploadToken++;portraitProcessing=false;try{storePortrait('');customizationPopup('profile')}catch(e){toast(e.message)}},
 'card-themes'(){if(!editableProfile())return;cardThemePickerOpen=!cardThemePickerOpen;const box=$('#cardThemeOptions');if(box)box.hidden=!cardThemePickerOpen;document.querySelector('[data-action="card-themes"]')?.setAttribute('aria-expanded',String(cardThemePickerOpen))},
 'card-theme'(id){if(!editableProfile()||!themeUnlocked(cardThemes.find(theme=>theme.id===id)))return;save.build.profile=normalizeProfile({...save.build.profile,cardTheme:id});persist();const dialog=$('#modal'),scroll=dialog.scrollTop;customizationPopup('profile');dialog.scrollTop=scroll},
 'profile-collection'(){if(save.build.completed)collectionUI()},
 'display-collectible'(id){if(!save.build.completed)return;if(id&&!ownedCollectibles().some(item=>item.id===id))return;save.build.profile.collectible=id;persist();render();collectionUI()},
 'custom-section'(id){if(busy||save.build.completed||buildingPosition(project,save.build).stage.type!=='customization'||!customCategories.some(item=>item.id===id))return;customSection=id;cardThemePickerOpen=false;customizationPopup(id)},
 settings(){if(!busy)settingsUI()},
 'set-theme'(id){if(!themeUnlocked(themeChoices.find(theme=>theme.id===id)))return;preferences.theme=id;savePreferences();render();settingsUI()},
 'toggle-bgm-playback':toggleBgmPlayback,
 'toggle-bgm'(){
  preferences.muted=!preferences.muted;
  savePreferences();
  const button=$('#bgmMute');
  if(button){
   button.setAttribute('aria-pressed',String(preferences.muted));
   button.textContent=preferences.muted?'음소거 해제':'음소거';
  }
 },
 'player-tab'(id){if(busy||!investigatorTabs.some(tab=>tab.id===id))return;if(!canOpenPlayerTab(id))return toast('프로필을 먼저 완성해 주세요.');playerTab=id;close();render();$('.menu-toggle')?.focus()},
 menu(){if(!busy)menuUI()},enter(){screen='game';playerTab='building';render()},'open-transfer'(){if(busy)return;restoreUI()},'title-screen'(){if(busy)return;screen='start';render()},
 'choose-building-scene'(id){if(busy||save.build.completed||buildingPosition(project,save.build).stage.type!=='branch')return;try{save.build=chooseBuildingBranch(project,save.build,id,save.perks);persist();render()}catch(e){toast(e.message)}},
 'choose-gender'(value){if(busy||save.build.completed||buildingPosition(project,save.build).stage.type!=='gender')return;try{save.build=chooseBuildingGender(project,save.build,value,save.perks);persist();render()}catch(e){toast(e.message)}},
 'speak-name'(){submitBuildName()},
 'build-next'(){if(busy)return;try{const position=buildingPosition(project,save.build),draft={...save.build,stats:{...save.build.stats}};if(position.stage.type==='stat'){const input=$('#cutsceneStat'),value=Number(input.value);if(input.value.trim()===''||!Number.isFinite(value))return toast('스탯 값을 입력해 주세요.');draft.stats[position.stage.stat.id]=value}const next=moveBuilding(project,draft,1,save.perks),commit=()=>{save.build=next;persist();render()};if(position.stage.type==='opening')return themeTransition(commit).catch(e=>toast(e.message));commit()}catch(e){toast(e.message)}},
 'build-back'(){if(busy)return;try{save.build=moveBuilding(project,save.build,-1,save.perks);persist();render()}catch(e){toast(e.message)}},
 'build-complete'(){if(busy)return;try{const next={...save,build:completeBuilding(project,save.build,save.perks)};if(!put(playerSaveKey(),next))return;save=next;render();window.scrollTo(0,0);toast('인적 정보를 확정했어요.')}catch(e){toast(e.message)}},
 'build-reopen'(){
  if(busy||!save.build.completed)return;
  modal(`<section class="rewrite-prompt">
   <span class="eyebrow">PERSONNEL FILE</span><h2>인적 정보를 다시 작성할까요?</h2>
   <p>첫 장면부터 다시 시작해요. 기존 이름과 스탯, 사건 진행 기록은 유지됩니다.</p>
   <div class="actions"><button autofocus data-action="cancel-reopen">취소</button><button class="primary" data-action="confirm-reopen">다시 작성</button></div>
  </section>`);
  $('#modal').setAttribute('aria-label','인적 정보 재작성 확인');
 },
 'cancel-reopen'(){close();$('[data-action="build-reopen"]')?.focus()},
 'confirm-reopen'(){
  if(busy||!save.build.completed||!$('#modal').open)return;
  const next={...save,build:{...save.build,completed:false,cutscene:{scene:'opening',choices:{}}}};
  if(!put(playerSaveKey(),next))return;
  save=next;close();render();window.scrollTo(0,0);
 },
 'continue-dialogue'(){showPostFormation(true)},
 'formation-nod'(){showPostFormation(true,'formation-nod')},
 'cover-eyes'(){showPostFormation(true,'cover-eyes')},
 'exit-train'(){showPostFormation(true,'exit-train')},
 'enter-agency'(){showPostFormation(true,'enter-agency')},
 'view-profile'(){showPostFormation(false)},
 'build-image'(){exportBuildImage()},

 'add-stat'(){modal('<h2>빌딩 스탯 추가</h2><p>게임 규칙에 맞게 항목과 범위를 직접 설정하세요.</p><label class="field">이름<input id="statName" maxlength="40" value=""></label><label class="field">최솟값<input id="statMin" type="number" value="0"></label><label class="field">최댓값<input id="statMax" type="number" value="10"></label><div class="actions"><button data-action="close">취소</button><button class="primary" data-action="confirm-stat">추가</button></div>')},
 'confirm-stat'(){const name=$('#statName').value.trim(),min=Number($('#statMin').value),max=Number($('#statMax').value);if(!name||!Number.isFinite(min)||!Number.isFinite(max)||min>max||Math.abs(min)>1000000||Math.abs(max)>1000000)return toast('스탯 이름과 범위를 확인해 주세요.');(project.stats??=[]).push({id:uid(),name,min,max,initial:min});close();afterEdit()},
 'player-copy'(){actions.copydata()},async copydata(){try{await navigator.clipboard.writeText(encodePlayer(project,save));toast('플레이 데이터를 복사했어요.')}catch{const t=$('#playerCode');if(t)t.select();toast('선택한 코드를 직접 복사해 주세요.')}},
 'player-download'(){download(encodePlayer(project,save),project.title+'-플레이.txt','text/plain')},
 'player-restore'(){try{const candidate=decodePlayer(project,$('#playerInput').value.trim()),r=replay(project,candidate);save={...candidate,history:r.history};screen='game';playerTab='building';persist();close();render();toast(r.warning||'빌딩과 진행 데이터를 불러왔어요.')}catch(e){toast(e.message)}},
 'apply-perk'(){const code=$('#perkInput').value.trim(),perk=perkCatalog().find(p=>p.code===code);if(!perk)return toast('등록되지 않은 특전 코드예요.');if(save.perks.includes(perk.id))return toast('이미 적용한 특전이에요.');save.perks.push(perk.id);persist();render();toast('특전을 적용했어요.')},
 'event'(id){const event=(project.bonds||[]).filter(b=>save.bonds.includes(b.id)).flatMap(b=>b.events||[]).find(e=>e.id===id);if(!event)return;modal('<h2>'+displayText(event.title)+'</h2><div class="prose">'+displayText(event.body||'')+'</div><div class="actions"><button data-action="close">닫기</button><button class="primary" data-action="event-complete" data-id="'+esc(id)+'">이벤트 완료</button></div>')},
 'event-complete'(id){const event=(project.bonds||[]).filter(b=>save.bonds.includes(b.id)).flatMap(b=>b.events||[]).find(e=>e.id===id);if(!event)return;if(!save.events.includes(id))save.events.push(id);persist();close();render();toast('이벤트 완료를 기록했어요.')},
 edit(){mode='edit';render()},play(){mode='play';render()},'select-scene'(id){selected=id;selectedChoice=null;render()},'select-choice'(id){selectedChoice=id;render()},choose,
 'add-scene'(){const s={id:uid(),title:'새로운 장면',body:'이곳에서 새로운 이야기가 시작됩니다.',image:'',choices:[]};project.scenes.push(s);selected=s.id;selectedChoice=null;afterEdit()},
 'add-choice'(){const c={id:uid(),label:'새로운 선택',description:'선택의 이야기를 적어 주세요.',target:project.scenes.find(s=>s.id!==selected)?.id||selected,effect:'glow',delta:0,min:0};sget().choices.push(c);selectedChoice=c.id;afterEdit()},
 'delete-choice'(){if(!confirm('이 선택지를 삭제할까요? 이 지점을 포함한 세이브는 직전까지 복원됩니다.'))return;sget().choices=sget().choices.filter(c=>c.id!==selectedChoice);selectedChoice=null;afterEdit()},
 'delete-scene'(){if(project.scenes.length===1)return toast('장면이 하나 이상 필요해요.');if(project.scenes.some(s=>s.id!==selected&&s.choices.some(c=>c.target===selected)))return toast('다른 장면에서 연결 중이에요. 연결을 먼저 바꿔 주세요.');if(!confirm('이 장면을 삭제할까요?'))return;project.scenes=project.scenes.filter(s=>s.id!==selected);if(project.start===selected)project.start=project.scenes[0].id;selected=project.scenes[0].id;selectedChoice=null;afterEdit()},
 'move-up'(){move(-1)},'move-down'(){move(1)},start(){project.start=selected;afterEdit();toast('시작 장면을 지정했어요.')},effect(id){sget().choices.find(c=>c.id===selectedChoice).effect=id;afterEdit()},
 'preview-effect'(){const c=sget().choices.find(c=>c.id===selectedChoice);if(!c||c.effect==='none')return toast('적용할 효과를 선택해 주세요.');$('#story').className='story';requestAnimationFrame(()=>$('#story').classList.add(c.effect))},
 'upload-image'(){$('#imageFile').click()},'clear-image'(){sget().image='';afterEdit()},undo(){if(busy)return;save.history.pop();persist();render()},restart(){if(busy||!confirm('이 작품의 플레이 기록을 초기화할까요?'))return;save=normalizePlayer();persist();render()},
 savecode(){modal(`<h2>이야기를 이어가는 열쇠</h2><p>코드를 보관하면 다른 브라우저나 업데이트된 작품에서도 이어갈 수 있어요. 같은 작품 ID가 유지되어야 해요.</p><label class="field">현재 세이브 코드<textarea id="codeOut" readonly>${esc(encodePlayer(project,save))}</textarea></label><button class="smallbtn" data-action="copycode">코드 복사</button><label class="field">저장한 코드 붙여넣기<textarea id="codeIn" placeholder="GAL1.로 시작하는 코드를 붙여 넣으세요"></textarea></label><div class="actions"><button data-action="close">닫기</button><button class="primary" data-action="restore">코드로 이어 하기</button></div>`)},
 async copycode(){try{await navigator.clipboard.writeText($('#codeOut').value);toast('코드를 복사했어요.')}catch{$('#codeOut').select();toast('선택한 코드를 직접 복사해 주세요.')}},
 restore(){try{const candidate=decodePlayer(project,$('#codeIn').value.trim()),r=replay(project,candidate);save={...candidate,history:r.history};persist();close();render();toast(r.warning||'빌드와 진행 데이터를 복원했어요.')}catch(e){toast(e.message)}},
 records(){const r=replay(project,save);modal(`<h2>나의 여정</h2><p>${displayText(project.title)} · ${r.history.length}번의 선택 · 용기 ${r.score}</p><div style="max-height:330px;overflow:auto">${r.history.length?r.history.map((h,i)=>`<div class="recordrow"><small>${String(i+1).padStart(2,'0')} · ${displayText(h.title)}</small>${displayText(h.label)}</div>`).join(''):'<p>첫 선택을 하면 여정이 기록돼요.</p>'}</div><div class="actions"><button data-action="close">닫기</button><button class="primary" data-action="png">기록 이미지 저장 ↓</button></div>`)},
 async png(){await exportPNG()},import(){$('#projectFile').click()},export(){modal(`<h2>이야기를 세상 밖으로</h2><p>작품 파일은 나중에 다시 편집할 수 있어요. 플레이 HTML은 내려받은 파일만 열어도 실행됩니다.</p><button class="primary" style="width:100%;margin:12px 0" data-action="json">↓ 편집 가능한 작품 파일 (.json)</button><button style="width:100%" data-action="html">↓ 플레이 전용 파일 (.html)</button><p>작품 ID를 유지하면 새 버전에서도 기존 세이브를 복원할 수 있어요. 파일을 열 때의 브라우저 저장 정책이 다를 수 있으니 세이브 코드도 보관하세요.</p><div class="actions"><button data-action="close">닫기</button></div>`)},json(){download(JSON.stringify(project,null,2),project.title+'.json','application/json');toast('작품 파일을 저장했어요.')},
 async html(){try{const [css,engine,app]=window.GALLIM_ASSETS||await Promise.all(['style.css','engine.mjs','app.js'].map(x=>fetch(x).then(r=>{if(!r.ok)throw Error();return r.text()})));const code=engine.replace(/export /g,'')+'\n'+app.replace(/^import .*?;\n/,'');const serialized=JSON.stringify(project).replace(/</g,'\\u003c');const page='<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+displayText(project.title)+'</title><style>'+css+'</style></head><body><div id="app"></div><div id="toast" role="status"></div><dialog id="modal"><div id="modalBody"></div></dialog><input id="projectFile" type="file" hidden><input id="imageFile" type="file" hidden><script>window.GALLIM_PROJECT='+serialized+';<\/script><script type="module">'+code.replace(/<\/script/gi,'<\\/script')+'<\/script></body></html>';download(page,project.title+'.html','text/html');toast('플레이 파일을 저장했어요.')}catch{toast('플레이 파일 생성에 실패했어요. 작품 JSON을 먼저 저장해 주세요.')}},close
};
function move(d){const i=project.scenes.findIndex(s=>s.id===selected),j=i+d;if(j<0||j>=project.scenes.length)return;[project.scenes[i],project.scenes[j]]=[project.scenes[j],project.scenes[i]];afterEdit()}
document.addEventListener('pointerdown',beginRippleHold,{passive:true});
document.addEventListener('pointermove',moveRippleHold,{passive:true});
document.addEventListener('pointerdown',e=>{
 suppressMysticReleaseClick=false;
 const button=e.target.closest?.('#mysticProposalHold');
 if(button&&e.button===0&&e.isPrimary)beginMysticProposalHold(button,'pointerId',e.pointerId);
});
document.addEventListener('click',e=>{
 if(!suppressMysticReleaseClick||e.detail===0)return;
 suppressMysticReleaseClick=false;
 e.preventDefault();
 e.stopImmediatePropagation();
},true);
document.addEventListener('pointermove',e=>{
 const hold=mysticProposalHold;
 if(!hold||hold.pointerId!==e.pointerId)return;
 const rect=hold.button.getBoundingClientRect();
 if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)cancelMysticProposalHold();
},{passive:true});
function endPointerHolds(id){
 endRippleHold(id);
 if(mysticProposalHold?.pointerId===id)cancelMysticProposalHold();
}
for(const type of ['pointerup','pointercancel','lostpointercapture'])document.addEventListener(type,e=>endPointerHolds(e.pointerId),{passive:true});
function endInteractiveHolds(){endAllRippleHolds();cancelMysticProposalHold()}
document.addEventListener('visibilitychange',()=>{if(document.hidden)endInteractiveHolds()});
window.addEventListener?.('blur',endInteractiveHolds);
window.addEventListener?.('pointerout',e=>{if(!e.relatedTarget)endPointerHolds(e.pointerId)},{passive:true});
document.addEventListener('contextmenu',e=>{
 if(e.target.closest?.('#mysticProposalHold')||(rippleHolds.size&&!e.target.closest?.('input,textarea,select,[contenteditable="true"],a')))e.preventDefault();
});
let pendingChoice=false;
function touchButton(button,event){
 if(event.detail!==0){
  themeTouchImpact(event);
  return;
 }
 const rect=button.getBoundingClientRect();
 themeTouchImpact({target:button,clientX:rect.left+rect.width/2,clientY:rect.top+rect.height/2});
}
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-action]'),action=el?.dataset.action;
 if(!el||el.disabled)return;
 if(action==='choose'){
  if(busy)return;
  const r=replay(project,save),c=r.scene.choices.find(c=>c.id===el.dataset.id);
  if(!c||r.score<c.min)return;
 }
 if(rippleChoiceActions.has(action)){
  if(busy||pendingChoice)return;
  const activate=()=>actions[action]?.(el.dataset.id);
  if(inlineRippleActions.has(action)){
   const tone=activate();
   if(action!=='identity-trait')choiceRipple(el,'selection');
   else if(tone==='positive'||tone==='negative')choiceRipple(el,tone);
  }else{
   if(action==='menu')touchButton(el,e);
   else choiceRipple(el,'selection');
   if(action==='choose'||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)activate();
   else{
    pendingChoice=true;
    setTimeout(()=>{
     pendingChoice=false;
     if(el.isConnected&&!el.disabled&&!busy)activate();
    },220);
   }
  }
  return;
 }
 if(e.detail===0)touchButton(el,e);
 actions[action]?.(el.dataset.id);
});
$('#modal').addEventListener('close',()=>{cancelMysticProposalHold();syncThoughtHelperLayer()});
$('#modal').addEventListener('cancel',e=>{if($('#modal').classList.contains('navigation-dialog')||$('#modal').classList.contains('customization-dialog')){e.preventDefault();close()}});
$('#modal').addEventListener('click',e=>{const dialog=$('#modal');if(e.target!==dialog||(!dialog.classList.contains('navigation-dialog')&&!dialog.classList.contains('customization-dialog')))return;const rect=dialog.getBoundingClientRect();if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)close()});
document.addEventListener('input',e=>{if(handleProfileInput(e)||handleIdentityStatInput(e.target))return;if(e.target.id==='bgmSeek'){seekBgm(e.target.value);return}if(e.target.id==='bgmVolume'){setBgmVolume(e.target.value);return}if(e.target.id==='buildName'){if(!e.isComposing&&!nameCompositionActive)updateBuildName(e.target);return}if(e.target.dataset.stat){if(save.build.completed)return;const d=(project.stats||[]).find(d=>d.id===e.target.dataset.stat),n=Number(e.target.value);if(d&&Number.isFinite(n)&&n>=d.min&&n<=d.max){save.build.stats[d.id]=n;persist()}return}if(e.target.id==='loreSearch'){loreQuery=e.target.value;renderLoreResults();return}const k=e.target.dataset.field;if(!k)return;const s=sget(),c=s.choices.find(c=>c.id===selectedChoice);let v=e.target.value;if(['delta','min'].includes(k)){v=Number(v);if(!Number.isFinite(v))return;v=Math.max(k==='min'?0:-9999,Math.min(9999,v));}if(k==='projectTitle')project.title=v;else(c||s)[k]=v;persist();$('#storyMount').innerHTML=story(s);if(k==='title')document.querySelectorAll('.scenebtn').forEach(b=>{if(b.dataset.id===s.id)b.querySelector('strong').textContent=s.title});});
function cleanBuildName(text){
 return text.normalize('NFC').replace(/[^가-힣ㄱ-ㅎㅏ-ㅣᄀ-하-ᅵᆨ-ᇂA-Za-z0-9]/g,'').normalize('NFC').slice(0,100);
}
function rejectBuildName(input){
 input.dataset.rejected='true';
 input.value='';
 save.build.name='';
 persist();
 input.focus({preventScroll:true});
 document.querySelector('.name-rejection')?.remove();
 const noise=document.createElement('div');
 noise.className='name-rejection';
 noise.setAttribute('aria-hidden','true');
 document.body.append(noise);
 noise.addEventListener('animationend',()=>noise.remove(),{once:true});
 setTimeout(()=>noise.remove(),700);
}
function updateBuildName(input){
 if(save.build.completed)return false;
 const value=cleanBuildName(input.value);
 if(/아르카디아|arcadia/i.test(value)){
  rejectBuildName(input);
  return false;
 }
 if(value)delete input.dataset.rejected;
 if(input.value!==value){
  const caret=cleanBuildName(input.value.slice(0,input.selectionStart)).length;
  input.value=value;
  input.setSelectionRange(caret,caret);
 }
 if(save.build.name!==value){
  save.build.name=value;
  persist();
 }
 return true;
}
function submitBuildName(){
 if(nameCompositionActive||busy||save.build.completed||screen!=='game'||playerTab!=='building'||buildingPosition(project,save.build).stage.type!=='identity')return;
 const input=$('#buildName');
 if(!updateBuildName(input))return;
 if(!input.value){
  if(!input.dataset.rejected)toast('떠오르는 이름을 적어 주세요.');
  input.focus();
  return;
 }
 actions['build-next']();
}
document.addEventListener('compositionstart',e=>{if(e.target.id==='buildName')nameCompositionActive=true});
document.addEventListener('compositionend',e=>{
 if(e.target.id!=='buildName')return;
 nameCompositionActive=false;
 updateBuildName(e.target);
});
document.addEventListener('submit',e=>{
 if(e.target.id==='buildNameForm'||e.target.id==='mysticProposalForm')e.preventDefault();
});
document.addEventListener('keydown',e=>{
 if(e.target.id!=='mysticProposalHold'||![' ','Enter'].includes(e.key)||e.isComposing)return;
 e.preventDefault();
 if(!e.repeat)beginMysticProposalHold(e.target,'key',e.key);
});
document.addEventListener('keyup',e=>{
 if(mysticProposalHold?.key===e.key)cancelMysticProposalHold();
});
document.addEventListener('focusout',e=>{
 if(mysticProposalHold?.button===e.target)cancelMysticProposalHold();
});
document.addEventListener('keydown',e=>{if(e.key!=='Enter')return;if(e.target.id==='buildName'){if(!e.isComposing&&!nameCompositionActive)e.preventDefault();return}if(e.target.id==='cutsceneStat'&&!e.isComposing&&e.keyCode!==229){e.preventDefault();actions['build-next']()}});
document.addEventListener('change',e=>{if(e.target.id==='characterPortraitFile'){const file=e.target.files?.[0];e.target.value='';if(file)uploadCharacterPortrait(file);return}if(e.target.dataset?.profileField){handleProfileInput(e);return}if(e.target.id==='bgmVolume'){setBgmVolume(e.target.value);return}if(!e.target.dataset.field)return;const r=replay(project,save);save={...normalizePlayer(save),history:r.history};persist();if(r.warning)toast(r.warning)});
$('#projectFile').addEventListener('change',async e=>{const f=e.target.files[0];if(!f)return;try{if(f.size>12000000)throw Error('작품 파일은 12MB 이하로 불러와 주세요.');const p=validate(JSON.parse(await f.text()));if(!confirm('현재 편집 내용을 불러온 작품으로 바꿀까요? 필요한 경우 먼저 내보내기로 보관하세요.'))return;project=p;selected=p.start;selectedChoice=null;loadSave();persist();render();toast('작품을 불러왔어요.')}catch(err){toast(err.message)}e.target.value=''});
$('#imageFile').addEventListener('change',async e=>{const f=e.target.files[0],scene=sget();e.target.value='';if(!f)return;if(!['image/png','image/jpeg','image/webp'].includes(f.type)||f.size>5000000)return toast('5MB 이하의 PNG, JPG, WebP 이미지를 선택해 주세요.');try{const bitmap=await createImageBitmap(f),ratio=Math.min(1,1400/bitmap.width),canvas=document.createElement('canvas');canvas.width=bitmap.width*ratio;canvas.height=bitmap.height*ratio;canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);scene.image=canvas.toDataURL('image/webp',.8);bitmap.close();afterEdit();toast('이미지를 추가했어요.')}catch{toast('이미지를 읽을 수 없어요.')}});
// Build images contain only the investigator sheet, never the transfer code.
function buildBackdrop(id){
 if(id==='rain')return 'assets/curtain-city.svg';
 if(id==='chronia')return 'assets/chronia/stage.webp';
 if(id==='cafe-sterna'&&cafeSternaSessionPeriod!=='lunch')return `assets/cafe-sterna-${cafeSternaSessionPeriod}.webp`;
 return `assets/${id}.webp`;
}
async function buildArtwork(src){
 const image=new Image();
 image.crossOrigin='anonymous';
 image.src=src;
 await image.decode();
 return image;
}
async function exportBuildImage(){
 const button=$('[data-action="build-image"]');
 if(!button||button.disabled)return;
 const label=button.textContent;
 button.disabled=true;
 button.textContent='이미지 제작 중…';
 try{
  const sheet=$('.extraction-sheet'),theme=activeTheme(),b=save.build;
  const symbols=[...sheet.querySelectorAll('.formation-summary img,.formation-monads svg')];
  const images=new Map();
  const art=buildArtwork(buildBackdrop(theme.id));
  const loadSymbols=symbols.map(async el=>{
   let src=el.getAttribute('src');
   if(!src){
    const svg=el.cloneNode(true);
    svg.setAttribute('xmlns','http://www.w3.org/2000/svg');
    svg.setAttribute('color','#fff');
    svg.setAttribute('width','96');svg.setAttribute('height','96');
    src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg.outerHTML);
   }
   try{images.set(el,await buildArtwork(src))}catch(error){
    if(el.closest('.idcard-photo'))throw error;
   }
  });
  const [background]=await Promise.all([art,document.fonts.ready,...loadSymbols]);
  const canvas=drawBuildSheet(sheet,theme,b,background,images);
  const png=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
  if(!png)throw Error('PNG');
  download(png,`여우비와 커튼월-${b.name||'수사관'}-빌드.png`,'image/png');
 }catch(error){
  console.error('Build image export failed',error);
  toast('빌드 이미지를 만들지 못했어요. 배경과 사진을 불러온 뒤 다시 시도해 주세요.');
 }finally{button.disabled=false;button.textContent=label}
}
function drawBuildSheet(sheet,theme,b,art,images){
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
 const ink='#fafbff',muted='#c6ccdb',edge='#ffffff35';
 const accent=({'rain':'#a3eadf','acrylic-sky':'#ffc8ad','life-continues':'#80efbd','childhood-abyss':'#c1bcff','last-radio':'#ffdb82','velvet-train':'#dbefa3','cafe-sterna':'#f7c7fa','birth-after-end':'#e3c0ff','chronia':'#ffb4dc'})[theme.id]||ink;
 const width=1080,left=78,right=width-left,inner=right-left;
 const font=(size,bold=false)=>ctx.font=`${bold?700:400} ${size}px "Noto Sans KR",sans-serif`;
 function text(value,x,y,size,color=ink,bold=false,align='left',limit=inner){
  font(size,bold);ctx.fillStyle=color;ctx.textAlign=align;ctx.fillText(value,x,y,limit);
 }
 function box(x,y,w,h,r,fill,stroke){
  ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=fill;ctx.fill();
  if(stroke){ctx.strokeStyle=stroke;ctx.stroke()}
 }
 function cover(img,x,y,w,h){
  const ratio=Math.max(w/img.naturalWidth,h/img.naturalHeight);
  const sw=w/ratio,sh=h/ratio;
  ctx.drawImage(img,(img.naturalWidth-sw)/2,(img.naturalHeight-sh)/2,sw,sh,x,y,w,h);
 }
 // Measure and draw from the same layout so extra nodes and long descriptions extend the sheet.
 let y;
 function paragraph(value,size=25,color=ink,bold=false,x=left,max=inner){
  font(size,bold);
  for(const part of value.trim().replace(/\n{3,}/g,'\n\n').split('\n')){
   let line='';
   for(const char of part){
    if(ctx.measureText(line+char).width>max){text(line,x,y,size,color,bold);line='';y+=size*1.48}
    line+=char;
   }
   text(line,x,y,size,color,bold);y+=size*1.48;
  }
 }
 function bars(grid){
  const entries=[...grid.children];
  entries.forEach((row,i)=>{
   const x=left+(i%2)*478,top=y+Math.floor(i/2)*69;
   const bar=row.querySelector('.identity-stat-bar'),steps=bar.firstElementChild.children.length;
   const level=Number(bar.style.getPropertyValue('--identity-stat-level'));
   text(row.firstElementChild.textContent,x,top,25,ink,true);
   text(row.lastElementChild.textContent.trim(),x+444,top,23,accent,true,'right',210);
   for(let n=0;n<steps;n++)box(x+n*450/steps,top+13,450/steps-6,8,4,n<level?accent:'#ffffff28');
  });
  y+=Math.ceil(entries.length/2)*69;
 }
 function badges(group){
  if(!group.children.length){paragraph(group.textContent,24,muted);return}
  let x=left;
  for(const node of group.children){
   const icon=images.get(node.querySelector('img,svg')),label=node.textContent.trim();
   font(24,true);
   const w=Math.min(inner,Math.ceil(ctx.measureText(label).width)+(icon?83:38));
   if(x+w>right){x=left;y+=66}
   const tone={positive:'#87ead9',negative:'#ffabb9'}[node.dataset.tone]||ink;
   box(x,y-34,w,54,12,'#ffffff0e',edge);
   if(icon)ctx.drawImage(icon,x+14,y-26,38,38);
   text(label,x+(icon?63:19),y+2,24,tone,true);
   x+=w+12;
  }
  y+=64;
 }
 function layout(){
  const p=b.profile,portrait=images.get(sheet.querySelector('.idcard-photo img'));
  const start=sheet.querySelector('.play-start')?.textContent;
  text('ARCADIA    /    INVESTIGATOR',left,81,24,ink,true);
  text(theme.name,right,81,23,ink,false,'right');
  text('여우비와 커튼월',left,352,30,ink,true);
  text(b.completed?'인적 정보':'빌딩 진행 중',right,352,24,ink,false,'right');
  box(left,416,142,174,14,'#ffffff0e',p.themeColor);
  if(portrait){
   ctx.save();ctx.beginPath();ctx.roundRect(left+3,419,136,168,12);ctx.clip();cover(portrait,left+3,419,136,168);ctx.restore();
  }else text('◇',left+71,523,60,p.themeColor,false,'center');
  y=465;
  paragraph(b.name||'이름 미설정',44,ink,true,254,735);
  paragraph([p.race||'종족 미설정',b.gender==='female'?'여성':b.gender==='male'?'남성':'',p.height+' cm',p.weight+' kg'].filter(Boolean).join('   ·   '),25,muted,false,254,735);
  text(sheet.querySelector('.extraction-cost').textContent,254,y+4,24,accent,true);
  y=Math.max(y+60,645);
  if(p.intro)paragraph(p.intro);
  const item=sheet.querySelector('.idcard-exhibit').textContent;
  if(item!=='◇')paragraph(item,23,accent);
  if(start)paragraph(start,22,muted);
  let index=0;
  for(const section of sheet.querySelectorAll('.formation-summary>section:not(.profile-summary)')){
   y+=8;box(left,y,inner,1,0,edge);y+=52;
   text(String(++index).padStart(2,'0'),left,y,22,accent,true);
   text(section.querySelector('h2').textContent,left+52,y,31,ink,true);
   y+=56;
   for(const el of section.children){
    if(el.matches('.identity-stat-grid'))bars(el);
    else if(el.matches('.formation-tags,.formation-monads'))badges(el);
    else if(el.matches('h3')){
     const icon=images.get(el.querySelector('img'));
     if(icon)ctx.drawImage(icon,left,y-35,46,46);
     text(el.textContent,left+(icon?58:0),y,25,accent,true);y+=52;
    }else if(el.matches('p')){
     const copy=el.cloneNode(true);
     copy.querySelectorAll('br').forEach(br=>br.replaceWith('\n'));
     paragraph(copy.textContent,26,ink,el.matches('.formation-proposal'));y+=14;
    }
   }
  }
  box(left,y+2,inner,1,0,edge);
  text('SUNSHOWER    /    CURTAIN WALL',left,y+48,20,muted,true);
  text('BUILD   ◆   '+(b.startVersion?'v'+b.startVersion:'—'),right,y+48,20,accent,true,'right');
  return Math.ceil(y+108);
 }
 const height=layout(),scale=Math.min(1,12000/height);
 canvas.width=Math.ceil(width*scale);canvas.height=Math.ceil(height*scale);ctx.scale(scale,scale);
 cover(art,0,0,width,height);ctx.fillStyle='#090e1bba';ctx.fillRect(0,0,width,height);
 const fade=ctx.createLinearGradient(0,550,0,930);fade.addColorStop(0,'#080d1a');fade.addColorStop(1,'#080d1a00');ctx.fillStyle=fade;ctx.fillRect(0,550,width,height-550);
 cover(art,0,0,width,550);
 const shade=ctx.createLinearGradient(0,0,0,550);
 for(const [at,color] of [[0,'#080d1abc'],[.32,'#080d1a05'],[.72,'#080d1adb'],[1,'#080d1a']])shade.addColorStop(at,color);
 ctx.fillStyle=shade;ctx.fillRect(0,0,width,550);
 box(38,382,width-76,height-420,24,'#0b1220ce',edge);
 box(left,382,94,4,2,accent);
 layout();
 return canvas;
}

async function exportPNG(){try{await document.fonts.ready;const r=replay(project,save),pages=Math.max(1,Math.ceil(r.history.length/24));for(let page=0;page<pages;page++){const rows=r.history.slice(page*24,(page+1)*24),canvas=document.createElement('canvas');canvas.width=1200;canvas.height=490+rows.length*140;const ctx=canvas.getContext('2d');ctx.fillStyle='#e2e9e5';ctx.fillRect(0,0,1200,canvas.height);ctx.fillStyle='#304f5a';ctx.fillRect(65,65,55,55);ctx.fillStyle='white';ctx.font='35px sans-serif';ctx.fillText('⑂',75,105);ctx.fillStyle='#74836b';ctx.font='20px sans-serif';ctx.fillText('SUNSHOWER / MY JOURNEY',145,103);ctx.fillStyle='#243e49';ctx.font='bold 46px "Hahmlet",serif';wrap(ctx,formatPlayerText(project.title,save.build),70,195,1050,58,2);ctx.font='22px "Gowun Batang",serif';ctx.fillStyle='#7b896e';ctx.fillText(`${save.build.name||'이름 미설정'} · ${save.build.completed?'빌딩 완료':'빌딩 중'} · 선택 ${r.history.length} · ${page+1}/${pages}`,70,295);ctx.font='18px sans-serif';wrap(ctx,[...(save.build.gender?['성별 '+(save.build.gender==='male'?'남성':'여성')]:[]),...(project.stats||[]).map(d=>formatPlayerText(d.name,save.build)+' '+(save.build.stats[d.id]??d.initial))].join(' / ')+` · 인연 ${save.bonds.length} · 정보 ${save.lore.length} · 특전 ${save.perks.length}`,70,335,1050,24,1);rows.forEach((h,i)=>{const y=390+i*140;ctx.strokeStyle='#d9e0ce';ctx.beginPath();ctx.moveTo(70,y-22);ctx.lineTo(1130,y-22);ctx.stroke();ctx.fillStyle='#899779';ctx.font='19px "Gowun Batang",serif';wrap(ctx,`${page*24+i+1}. ${formatPlayerText(h.title,save.build)}`,70,y+10,1040,26,1);ctx.fillStyle='#345363';ctx.font='26px "Gowun Batang",serif';wrap(ctx,formatPlayerText(h.label,save.build),70,y+58,1040,34,2)});ctx.fillStyle='#9aa58e';ctx.font='17px sans-serif';ctx.fillText('모든 선택에는 이야기가 있어요.  ·  '+new Date().toLocaleDateString('ko-KR'),70,canvas.height-48);const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));if(!blob)throw Error();download(blob,`${project.title}-여정-${page+1}.png`,'image/png')}toast(pages>1?`${pages}장의 이미지를 저장했어요. 브라우저에서 여러 파일 다운로드를 허용해 주세요.`:'여정 이미지를 저장했어요.')}catch{toast('이미지 생성에 실패했어요. 다시 시도해 주세요.')}}
function wrap(ctx,text,x,y,width,lineHeight,maxLines){let line='',lines=[];for(const char of text){if(ctx.measureText(line+char).width>width&&line){lines.push(line);line=char}else line+=char}if(line)lines.push(line);lines.slice(0,maxLines).forEach((l,i)=>ctx.fillText(l+(i===maxLines-1&&lines.length>maxLines?'…':''),x,y+i*lineHeight))}
for(const event of ['play','pause','error'])bgmAudio?.addEventListener(event,updateBgmPlaybackButton);
for(const event of ['loadedmetadata','durationchange','timeupdate','emptied'])bgmAudio?.addEventListener(event,updateBgmTimeline);
document.addEventListener('click',syncBgmPlayback,{capture:true,once:true});
render();
syncBgmPlayback();

function playStartUI(){
 const {startedAt,startVersion,completed}=save.build;
 if(!startedAt)return completed?'<p class="play-start">플레이 시작 · 기록 없음</p>':'';
 const date=new Date(startedAt);
 const local=date.toLocaleString('ko-KR',{year:'numeric',month:'long',day:'numeric',hour:'2-digit',minute:'2-digit'});
 return `<p class="play-start">플레이 시작 · <time datetime="${date.toISOString()}">${local}</time> · v${esc(startVersion)}</p>`;
}
function formationBar(name,level,max,rank,label){
 const outlier=level===6?' identity-stat-rank-outlier':'';
 return `<div class="identity-stat"><b>${esc(name)}</b>
  <span class="identity-stat-bar" aria-hidden="true" style="--identity-stat-level:${level};--identity-stat-steps:${max}">
   <span class="identity-stat-segments">${statBarSegments(1,max)}</span>
  </span>
  <span class="formation-grade"><b class="identity-stat-rank${outlier}">${rank}</b> ${esc(label)}</span></div>`;
}
function formationStats(){
 const bars=identityStatDefinitions.map(({id,name})=>{
  const level=save.build.identityStats[id],{rank,label}=identityStatGrade(level);
  return formationBar(name,level,IDENTITY_STAT_MAX,rank,label);
 }).join('');
 return `<section><h2>스테이터스</h2><div class="identity-stat-grid">${bars}</div>${(project.stats||[]).map(stat=>`<p>${displayText(stat.name)} · ${save.build.stats[stat.id]??stat.initial}</p>`).join('')}</section>`;
}
function formationTraits(){
 const {traitChoices}=save.build;
 const traits=identityTraits.map(({id,levels})=>{
  const level=traitChoices[id]||'neutral';
  return level==='neutral'?'':`<span data-tone="${level}">${identityLevelSymbols[level]} ${esc(levels[level].name)}</span>`;
 }).join('');
 return `<section><h2>특징</h2><div class="formation-tags">${traits||'선택한 특성이 없습니다.'}</div></section>`;
}
function formationMagic(){
 const b=save.build,icons=magicNodeIcons();
 const nodes=magicNodes.filter(node=>b.activeMagicNodes.includes(node.id));
 const samples=b.mysticProposal.trim()?mysticSampleDefinitions.map(({id,name,levels})=>{
  const level=b.mysticSamples[id];
  return formationBar(name,level,levels.length,mysticSampleRanks[level-1],levels[level-1].name);
 }).join(''):'';
 return `<section><h2>마법</h2>
  ${samples?`<p class="formation-proposal">${esc(b.mysticProposal)}</p><div class="identity-stat-grid formation-magic-bars">${samples}</div>`:''}
  ${nodes.length?`<h3>활성화한 노드 · ${nodes.length}</h3><div class="formation-tags">${nodes.map(({id,name})=>`<span>${icons[id]?`<img src="${icons[id]}" alt="">`:''}${esc(name)}</span>`).join('')}</div>`:'<p>활성화한 마법이 없습니다.</p>'}
  ${b.authorityAwakened?`<h3 class="formation-overlore"><img src="assets/overlore.webp" alt="" width="40" height="40">권능 · 오버로어</h3><p>${b.overlore.defined?`<strong>${esc(b.overlore.title)}</strong><br>${esc(b.overlore.effect)}`:'미정의'}</p>`:''}
 </section>`;
}
function formationSummary(editable=true){
 const b=save.build;
 const monads=[...b.monads,...b.earnedMonads].map(id=>monadDefinitions.find(m=>m.id===id));
 return `<div class="formation-summary">
  ${profileSummary(editable)}${formationStats()}${formationTraits()}${formationMagic()}
  <section><h2>선택한 모나드</h2>${monads.length?`<div class="formation-monads">${monads.map(({name,id})=>`<span>${monadIcon(id)}${esc(name)}</span>`).join('')}</div>`:'<p>선택한 모나드가 없습니다.</p>'}</section>
 </div>`;
}
function buildSummary(){
 const b=save.build;
 return `<section class="extraction-sheet">
  <div class="extraction-heading"><h2>빌드 개관</h2><span class="status-pill">${b.completed?'빌딩 완료':'빌딩 진행 중'}</span></div>
  ${playStartUI()}
  <div class="extraction-tools"><span>${esc(activeTheme().name)} · PNG</span><button class="primary" data-action="build-image">빌드 이미지 저장 ↓</button></div>
  ${formationSummary(false)}
  <p class="extraction-cost">${thoughtUsageLabel} · ${b.thoughtLimit} / ${thoughtLimitMaximum(b)}</p>
 </section>`;
}
function loreResults(){const items=(project.lore||[]).filter(i=>save.lore.includes(i.id)&&(!loreQuery||formatPlayerText(i.title+' '+i.body+' '+(i.category||''),save.build).toLowerCase().includes(loreQuery.toLowerCase())));return items.length?items.map(i=>`<article class="info-card"><small>${displayText(i.category||'설정')}</small><h3>${displayText(i.title)}</h3><p class="prose">${displayText(i.body||'')}</p></article>`).join(''):'<div class="empty">'+(loreQuery?'검색 결과가 없어요.':'해금한 정보가 아직 없어요. 스토리에서 발견한 설정이 여기에 모여요.')+'</div>'}
function renderLoreResults(){const el=$('#loreResults');if(el)el.innerHTML=loreResults()}
function playerUI(state){const tabs=investigatorTabs.map(tab=>[tab.id,tab.label]);let content='';
 if(playerTab==='building'){content=buildingUI()}
 if(playerTab==='story'){content=`<div class="tab-heading"><span class="eyebrow">YOUR STORY</span><h1>진술 내용</h1><p>아직 본편이 열리지 않았습니다. 지금은 선택과 기록을 확인할 수 있는 임시 이야기입니다.</p></div><div class="playtools"><span class="score">${state.history.length}번의 선택</span><button data-action="undo" ${!state.history.length||busy?'disabled':''}>↶ 한 단계 전</button><button data-action="records">여정 기록</button></div>${story(state.scene,true)}`}
 if(playerTab==='bonds'){const bonds=(project.bonds||[]).filter(b=>save.bonds.includes(b.id));content=`<div class="tab-heading"><span class="eyebrow">CONNECTIONS</span><h1>연락처</h1><p>만난 인연의 정보를 살펴보고 개인 이벤트를 진행합니다.</p></div>${bonds.length?bonds.map(b=>`<article class="info-card"><small>${displayText(b.subtitle||'인연')}</small><h3>${displayText(b.name)}</h3><p class="prose">${displayText(b.body||'')}</p><div class="event-list">${(b.events||[]).map(e=>`<button data-action="event" data-id="${esc(e.id)}" ${save.events.includes(e.id)?'disabled':''}>${save.events.includes(e.id)?'✓ 완료':'▷ 이벤트'} · ${displayText(e.title)}</button>`).join('')}</div></article>`).join(''):'<div class="empty">아직 만난 인연이 없어요.<p class="hint">스토리를 통해 인연이 해금되면 정보와 개인 이벤트가 표시됩니다.</p></div>'}`}
 if(playerTab==='info'){content=`<div class="tab-heading"><span class="eyebrow">DISCOVERED KNOWLEDGE</span><h1>데이터베이스</h1><p>해금한 세계관과 설정을 찾아보세요.</p></div><label class="field">해금한 정보 검색<input id="loreSearch" type="search" value="${esc(loreQuery)}" placeholder="제목, 내용, 분류로 검색"></label><div id="loreResults">${loreResults()}</div>`}
 if(playerTab==='transfer'){content=`<div class="tab-heading"><span class="eyebrow">YOUR JOURNEY, PRESERVED</span><h1>익스트렉션/인스크립트</h1><p>빌드와 진행 상황을 요약하고, 보관하거나 다시 불러옵니다.</p></div>${buildSummary()}<div class="progress-grid"><div><b>${state.history.length}</b><span>스토리 선택</span></div><div><b>${save.bonds.length}</b><span>인연</span></div><div><b>${save.lore.length}</b><span>해금 정보</span></div><div><b>${save.events.length}</b><span>완료 이벤트</span></div></div><p class="hint">현재 장면 · ${inPostFormation()?'미래와의 대화':save.build.completed?'인적 정보':displayText(buildingPosition(project,save.build).stage.title)}</p><button data-action="records">여정 기록 보기 / 이미지 저장</button><section class="transfer-section"><h3>플레이 데이터 추출</h3><p class="hint">빌딩 · 스토리 선택 · 인연 · 정보 · 개인 이벤트 · 특전 적용 내역을 함께 저장해요.</p><textarea id="playerCode" class="data-code" readonly aria-label="내 플레이 데이터">${esc(encodePlayer(project,save))}</textarea><div class="row"><button data-action="player-copy">코드 복사</button><button data-action="player-download">데이터 파일 저장 ↓</button></div></section><section class="transfer-section"><h3>플레이 데이터 입력</h3><p class="hint">동일한 작품의 코드를 입력하세요. 불러오면 현재 빌드와 진행 데이터가 교체됩니다.</p><textarea id="playerInput" class="data-code" placeholder="GAL2. 또는 이전 GAL1. 코드를 붙여 넣으세요" aria-label="불러올 플레이 데이터"></textarea><button class="primary" data-action="player-restore">빌드와 진행 데이터 불러오기</button></section><section class="transfer-section"><h3>특전 코드 입력</h3><label class="field">특전 코드<input id="perkInput" autocomplete="off" placeholder="특전 코드를 입력하세요"></label><button data-action="apply-perk">특전 적용</button><div class="hint">${save.perks.length?'적용한 특전: '+save.perks.map(id=>esc(perkCatalog().find(p=>p.id===id)?.name||id)).join(', '):'현재 적용한 특전이 없어요.'}</div></section>`}
 return `<main class="player player-five"><div class="section-location"><span>${tabs.find(t=>t[0]===playerTab)?.[1]}</span></div><section class="player-panel ${playerTab==='building'&&(!save.build.completed||inPostFormation())?'cutscene-panel':''}" aria-label="${tabs.find(t=>t[0]===playerTab)?.[1]}">${content}</section></main>${!save.build.completed?buildingPointsUI():''}`}

function cutsceneProse(stage){const raw=String(stage.body??''),mark=stage.emphasis;if(!mark||!Number.isInteger(mark.start)||!Number.isInteger(mark.length)||mark.start<0||mark.length<1||mark.start+mark.length>raw.length)return displayText(raw);return displayText(raw.slice(0,mark.start))+'<strong class="narrative-emphasis">'+displayText(raw.slice(mark.start,mark.start+mark.length))+'</strong>'+displayText(raw.slice(mark.start+mark.length))}
const customCategories=[{id:'profile',name:'프로필',english:'Profile'},{id:'race',name:'종족',english:'Race'},{id:'identity',name:'특성',english:'Identity'},{id:'authorization',name:'권한',english:'Authorization'},{id:'privilege',name:'특수',english:'Privilege'}];
const thoughtUsageLabel='사고 용량';
function choiceThoughtCost(cost,showZero=false){
 if(cost==null||(cost===0&&!showZero))return '';
 const label=cost<0?'사고 복원량':'사고 요구량';
 return `<small class="choice-thought-cost">${label}: ${Math.abs(cost)}</small>`;
}
function buildingPointsContents(exceeded){
 const label=thoughtUsageLabel+':';
 return `<span class="thought-limit-label ${exceeded?'thought-label-corrupted':''}">${label}${exceeded?`<span class="thought-label-ghost ghost-red" aria-hidden="true">${label}</span><span class="thought-label-ghost ghost-ash" aria-hidden="true">${label}</span>`:''}</span> <strong>${save.build.thoughtLimit}/${thoughtMaximumUI()}</strong>`;
}
function buildingPointsUI(location='page'){
 const exceeded=isThoughtOverLimit();
 return `<div class="thought-limit-${location} ${exceeded?'is-overlimit':''}" role="status" aria-label="${thoughtUsageLabel}">${buildingPointsContents(exceeded)}</div>`;
}
function refreshBuildingPoints(){
 const exceeded=isThoughtOverLimit(),contents=buildingPointsContents(exceeded);
 for(const meter of document.querySelectorAll('.thought-limit-page,.thought-limit-popup')){
  meter.classList.toggle('is-overlimit',exceeded);
  meter.innerHTML=contents;
 }
 syncThoughtHelperLayer();
}
// The SD artwork is shared by the idle helper and the inline departure.
const thoughtAssistAssets={sd:'assets/thought-assist-sd-c817b19264.webp'};
function isThoughtOverLimit(){return !save.build.completed&&save.build.thoughtLimit>thoughtLimitMaximum(save.build)}
function canReceiveThoughtGift(){return !save.build.thoughtGiftReceived&&isThoughtOverLimit()}
function thoughtMaximumUI(){return `<span class="thought-maximum ${save.build.thoughtGiftReceived?'thought-maximum-prism':''}">${thoughtLimitMaximum(save.build)}</span>`}
// One movable popover keeps the collapse and helper above the active dialog.
function syncThoughtHelperLayer(){
 const onBuildingScreen=screen==='game'&&playerTab==='building'&&!save.build.completed;
 const showCollapse=onBuildingScreen&&isThoughtOverLimit();
 const showGift=onBuildingScreen&&!!thoughtGiftPresentation;
 const wanted=showCollapse||showGift;
 if(!wanted&&!thoughtHelperLayer)return;

 const dialog=$('#modal');
 if(!wanted){
  if(typeof thoughtHelperLayer.hidePopover==='function'&&thoughtHelperLayer.matches(':popover-open'))thoughtHelperLayer.hidePopover();
  thoughtHelperLayer.hidden=true;
  thoughtHelperLayer.innerHTML='';
  thoughtHelperMarkup='';
  thoughtHelperParent=null;
  dialog.classList.remove('helper-layer-fallback');
  return;
 }
 if(!thoughtHelperLayer){
  thoughtHelperLayer=document.createElement('div');
  thoughtHelperLayer.id='thoughtHelperLayer';
  thoughtHelperLayer.className='thought-helper-layer';
  thoughtHelperLayer.setAttribute('popover','manual');
 }
 const layer=thoughtHelperLayer;
 const supports=typeof layer.showPopover==='function';
 const parent=dialog.open?dialog:document.body;
 if(layer.parentNode!==parent){
  if(supports&&layer.matches(':popover-open'))layer.hidePopover();
  parent.appendChild(layer);
 }
 layer.hidden=false;
 const collapse=showCollapse?thoughtCollapseUI():'';
 const helper=showGift?thoughtGiftInlineUI():canReceiveThoughtGift()?thoughtHelperUI():'';
 const html=collapse+helper;
 if(html!==thoughtHelperMarkup){
  layer.innerHTML=html;
  thoughtHelperMarkup=html;
 }
 if(supports){
  dialog.classList.remove('helper-layer-fallback');
  if(thoughtHelperParent!==parent&&layer.matches(':popover-open'))layer.hidePopover();
  if(!layer.matches(':popover-open'))layer.showPopover();
 }else if(dialog.open){
  dialog.classList.add('helper-layer-fallback');
 }else{
  dialog.classList.remove('helper-layer-fallback');
 }
 thoughtHelperParent=parent;
}
function thoughtHelperUI(){return `<button type="button" class="thought-helper-peek" data-action="thought-assist" aria-label="미래에게 사고 한계 도움받기"><img src="${thoughtAssistAssets.sd}" alt="오른쪽에서 고개를 내민 미래" width="768" height="768" decoding="async" draggable="false"></button>`}
function thoughtGiftInlineUI(){const scene=thoughtGiftPresentation;if(!scene||save.build.completed)return '';const elapsed=Math.min(3.6,(Date.now()-scene.started)/1000);return `<div class="thought-gift-inline" style="--gift-elapsed:-${elapsed.toFixed(3)}s"><div class="thought-spark-burst" aria-hidden="true"><i class="thought-burst-flare"></i><i class="thought-burst-ring"></i>${Array.from({length:14},(_,i)=>{const angle=i*Math.PI*2/14,radius=48+i%4*16;return `<i class="thought-burst-spark" style="--spark-x:${(Math.cos(angle)*radius).toFixed(1)}px;--spark-y:${(Math.sin(angle)*radius).toFixed(1)}px;--spark-delay:${(i%3*.035).toFixed(3)}s;--spark-size:${5+i%4*2}px"></i>`}).join('')}</div><div class="thought-helper-leaving" aria-hidden="true"><img src="${thoughtAssistAssets.sd}" alt="" width="768" height="768" draggable="false"></div><div class="thought-helper-bubble" role="status"><p>${displayText('정말이지... [오빠/언니]는 욕심쟁이구나?')}</p><small>사고 한계 최대치 +${THOUGHT_LIMIT_GIFT_BONUS}</small></div></div>`}
function finishThoughtGiftPresentation(scene){if(thoughtGiftPresentation!==scene)return;clearTimeout(thoughtGiftTimer);thoughtGiftTimer=null;thoughtGiftPresentation=null;syncThoughtHelperLayer()}

function thoughtCollapseUI(){return '<div class="thought-collapse" aria-hidden="true"><div class="collapse-haze"></div><div class="collapse-undertow"></div><div class="collapse-mist mist-one"></div><div class="collapse-mist mist-two"></div><div class="collapse-mist mist-three"></div></div>'}

function editableCustomization(section){
 return !busy&&!save.build.completed&&screen==='game'&&playerTab==='building'&&customSection===section&&
  $('#modal').open&&buildingPosition(project,save.build).stage.type==='customization';
}
function editableRace(){return editableCustomization('race')}
const identityStatGrades=[
 {rank:'I',label:'부족'},
 {rank:'II',label:'보통'},
 {rank:'III',label:'양호'},
 {rank:'IV',label:'우수'},
 {rank:'V',label:'탁월'},
 {rank:'VI',label:'규격 외'}
];
function identityStatGrade(level){
 return identityStatGrades[level-IDENTITY_STAT_MIN];
}
function handleIdentityStatInput(input){
 const id=input.dataset?.identityStat;
 if(!id)return false;
 if(!editableCustomization('identity')||!identityStatDefinitions.some(stat=>stat.id===id))return true;
 const level=Number(input.value),previous=save.build.identityStats[id];
 if(!Number.isInteger(level)||level<IDENTITY_STAT_MIN||level>IDENTITY_STAT_MAX||level===previous)return true;
 const identityStats={...save.build.identityStats,[id]:level};
 const candidate=normalizePlayer({...save,build:{...save.build,identityStats,thoughtLimit:undefined}});
 if(!put(playerSaveKey(),candidate)){
  input.value=String(previous);
  return true;
 }
 save=candidate;
 const {rank,label}=identityStatGrade(level);
 input.setAttribute('aria-valuetext',level+'단계 · '+label);
 input.parentElement.style.setProperty('--identity-stat-level',String(level));
 const rankOutput=$('#identity-stat-rank-'+id),gradeOutput=$('#identity-stat-grade-'+id);
 if(rankOutput){
  rankOutput.textContent=rank;
  rankOutput.classList.toggle('identity-stat-rank-outlier',level===IDENTITY_STAT_MAX);
 }
 if(gradeOutput)gradeOutput.textContent=label;
 refreshBuildingPoints();
 return true;
}
function changeIdentityTrait(encoded){
 if(!editableCustomization('identity')||typeof encoded!=='string')return;
 const [id,level]=encoded.split(':');
 if(!identityTraits.some(item=>item.id===id)||!identityTraitLevels.includes(level)||(save.build.traitChoices[id]??'neutral')===level)return;
 const traitChoices={...save.build.traitChoices,[id]:level};
 const candidate=normalizePlayer({...save,build:{...save.build,traitChoices,thoughtLimit:undefined}});
 if(!put(playerSaveKey(),candidate))return;
 const dialog=$('#modal'),scroll=dialog.scrollTop;
 save=candidate;
 customizationPopup('identity');
 refreshBuildingPoints();
 dialog.scrollTop=scroll;
 Array.from(document.querySelectorAll('#modal [data-action="identity-trait"]'))
  .find(button=>button.dataset.id===encoded)?.focus({preventScroll:true});
 return level;
}
function commitRace(raw){
 const wasImmortal=save.build.race.immortal;
 const active=document.activeElement;
 const action=active?.dataset?.action,id=active?.dataset?.id;
 const dialog=$('#modal'),scroll=dialog.scrollTop;
 const divisionRows='#modal [data-race-division-list]';
 const divisionOffsets=new Map(Array.from(document.querySelectorAll(divisionRows),
  row=>[row.dataset.raceDivisionList,row.scrollLeft]));
 save=normalizePlayer({...save,build:{...save.build,race:raw,thoughtLimit:undefined}});
 persist();
 customizationPopup('race',!wasImmortal&&save.build.race.immortal);
 refreshBuildingPoints();
 dialog.scrollTop=scroll;
 for(const row of document.querySelectorAll(divisionRows)){
  row.scrollLeft=divisionOffsets.get(row.dataset.raceDivisionList)??0;
 }
 Array.from(document.querySelectorAll('#modal [data-action]'))
  .find(button=>button.dataset.action===action&&button.dataset.id===id)?.focus({preventScroll:true});
}
const raceArtwork={elf:'assets/race-elf-e4fd68934e.png',beastkin:'assets/race-beastkin-85b0508f7c.png',demon:'assets/race-demon-824bce06da.png',automaton:'assets/race-automaton-4ddae4e9a4.png',human:'assets/race-human-f46f4f03fc.png',dwarf:'assets/race-dwarf-71d2b3700c.png',celestial:'assets/race-celestial-76805f0db2.png',spirit:'assets/race-spirit-8a26695569.png'};
const raceEnglishNames={human:'Human',elf:'Elf',dwarf:'Dwarf',beastkin:'Anima',celestial:'Celestial',demon:'Demon',spirit:'Spirit',automaton:'Automata'};
function raceChoice(race){const r=save.build.race,order=r.primary===race.id?1:r.secondary===race.id?2:0,selected=order>0,art=raceArtwork[race.id],english=raceEnglishNames[race.id],rightAligned=['human','dwarf','celestial','spirit'].includes(race.id);return `<button type="button" class="race-choice ${selected?'selected':''} ${art?'has-art':''} ${english?'race-left-title':''} ${rightAligned?'race-right-title':''}" data-action="race-primary" data-id="${race.id}" aria-pressed="${selected}">${art?`<span class="race-choice-art" aria-hidden="true"><img src="${esc(art)}" alt="" width="1024" height="1024" loading="lazy" decoding="async"></span>`:'<span class="race-icon-slot" aria-hidden="true"></span>'}${english?`<span class="race-name-echo" aria-hidden="true">${geometricGlyphs(english).replace('<svg ',`<svg preserveAspectRatio="${rightAligned?'xMaxYMid':'xMinYMid'}" `)}</span>`:''}<strong>${race.name}</strong><span class="race-choice-status" aria-hidden="true">${selected?(r.mixed?order:'✓'):''}</span></button>`}
// Built-in lore remains available to players with previously saved projects.
const defaultRaceDetails={
  "human": {
    "description": "이 연약한 종족은 어찌하여 주축이 되었는가는 수많은 학자들의 수수께끼였고, 현대의 후배들은 선배들에게 떨린 목소리로 말했다.\n\n'이어지길 원하면서도, 뛰어나길 바란다.'",
    "traits": [
      {
        "name": "무형질",
        "description": "휴먼은 인류가 공통으로 가진 모든 특성을 보유하기만 했을 뿐, 다른 종족과 차별화되는 형질이 없다.\n그러므로, 휴먼은 진정으로 본질에 앞선 존재이다."
      },
      {
        "name": "지능",
        "description": "후대의 통계학자들에 의해 휴먼의 지능이 다른 종족에 비해 약간 높음이 확인되었다. 이것이 정말 형질에 의한 것인지, 아니면 휴먼 사회의 특성이 반영된 것인지는 추가 연구가 필요하다."
      },
      {
        "name": "구심점",
        "description": "그 어떤 종족과도 공통점이 없는 것이 아닌 차별점이 없는 것이기에, 휴먼은 언제나 모든 종족의 가교였다.\n다른 것들과 이어지길 바라는 것이 휴먼의 형질이다."
      }
    ],
    "emphasisLine": 2,
    "divisionNote": "휴먼에게는 아종이 없다. 아종이 없기에 휴먼인 것일까."
  },
  "elf": {
    "description": "아르카디아의 몸에 연결된 이 종족은 자신들이 선택받았다 믿고, 한때 다른 종족들을 배척했으나 아르카디아는 말했다.\n\n'모든 것이 아르카디아다.'",
    "emphasisLine": 2,
    "traits": [
      {
        "name": "뾰족한 귀",
        "description": "엘프의 대표적인 특징인 이 귀 형태는 단지 자연 환경에서 동료의 신호를 받기 위한 자연선택이라고 여겼으나, 현대의 가설은 그것을 넘어 자연과의 연결을 구축하는 구조라고도 한다."
      },
      {
        "name": "생명 감지",
        "description": "아르카디아와 연결되었다는 것은 이 형질에서 비롯되었다. 그렇기에 엘프는 암살당하질 않았다. 그들에겐 수풀은 개활지이고 숲은 공터일 뿐이다."
      },
      {
        "name": "환경 부적응",
        "description": "한 때, 도시개발 열풍이 돌던 시절에 심어진 모든 식생을 갈아엎은 적이 있었다. 열풍이 끝나고도 5년동안 엘프들의 정신질환자 비율과 자살률이 상승했다."
      }
    ],
    "divisions": raceDivisionDetails.elf
  },
  "dwarf": {
    "description": "작디 작고 어려보이기만 하지만, 아르카디아의 표면에 적층된 기술들은 이들의 손에서 태어났다.\n작은 거인들은 오늘도 말한다.\n\n'가장 낮은 곳에서 바라본 나의 넓은 하늘을 향하여.'",
    "emphasisLine": 3,
    "traits": [
      {
        "name": "뾰족한 귀",
        "description": "드워프의 특징 중 하나인 이 귀의 형태는 엘프와 그렇게까지 혼동되지 않는다. 엘프에 비해 길지도, 뾰족하지도 않은데다 그 이상으로 큰 차이를 보유하기 때문이다."
      },
      {
        "name": "유형성숙",
        "description": "어릴 때의 외관을 일부 간직하는 특성 자체는 인류 공통이나 드워프들은 성장을 일생에 걸쳐 하는 탓에 대개 어려보이는 외모를 가졌다. 어려보이는 것을 넘어 머리와 몸의 대비도 타 종족의 아이들보다 미숙해보인다."
      },
      {
        "name": "금속 친화",
        "description": "드워프들은 체내에 축적되는 금속의 영향을 덜 받으며, 금속의 자성이나 진동을 감지하는 것으로 추정되는 특유의 감각으로 묻힌 금속제 물품도 감지할 수 있다.\n몇몇은 기계를 만져 회로를 감으로 읽어내는 경우도 있다."
      }
    ],
    "divisions": raceDivisionDetails.dwarf
  },
  "beastkin": {
    "description": "수인은 동물적인 본능을 주체하지 못해 박해당하고 멸시받았었다. 이성은 과연 본능과 분리된 것일까? 합리라는 것도 어쩌면 '맞다는 느낌'이라는 걸지도 모른다.\n\n'무엇이 인간을 짐승보다 고귀하게 하는가?'",
    "emphasisLine": 2,
    "traitCount": 2,
    "traits": [
      {
        "name": "동물적 특징",
        "description": "고귀함이 사냥감을 잡아주진 않는다.\n수인은 인류의 지능과 짐승들의 신체적 특성을 함께\n지녔다. 그 종류는 크기만 보면 '수인'과 '비수인'으로 분류해도 괜찮을 정도다."
      },
      {
        "name": "이성 둔화",
        "description": "그 어떤 발걸음에 힘이 들지 않을까?\n모든 진화도 대가를 치른다. 짐승들의 힘을 얻고\n인류의 이성을 어느정도 반납하였다. 이 점이 옛날 수인들을 노예 신세로 몰아넣었다 주장하는 과격한 역사학자들도 있다."
      }
    ],
    "divisions": raceDivisionDetails.beastkin
  },
  "celestial": {
    "description": "천족의 광륜과 날개는 한때, 신에게 선택받았다는 증거라고 여겨졌었고 수마저 적었던 그들은 특별한 존재로 여겨졌었다. 현대에 이르러 그것이 그저 흔한 '인류'의 특징임이 알려지자 천족은 땅으로 내려왔다.\n\n'그럼에도 찬란하게 빛나는 것은 숭고일 것이다.'",
    "emphasisLine": 2,
    "traits": [
      {
        "name": "광륜과 날개",
        "description": "천족마다 고유한 광륜을 지녔고, 각기 다른 날개를 보유했다. 현대의 광륜은 천족의 의식 상태를 확인하는 중요한 의료 지표로 여겨지며, 각기 다른 날개의 형태와 더불어 개성으로도 작용한다."
      },
      {
        "name": "하늘의 눈",
        "description": "과거부터 천족들의 시력이 좋다는 이야기가 많이 돌았고 이는 과학적으로 증명되었다. 중첩된 구조의 특이한 안구는 더 넓은 파장의 빛을, 일부는 '신비력'의 흐름도 관찰할 수 있다고 알려졌다."
      },
      {
        "name": "순수한 육신",
        "description": "천족의 몸은 타 종족에 비해 자가 항상성 유지와\n면역력에서 부족함을 보인다. 이 진실이 '신에게 선택받은' 이들이 적었던 이유다."
      }
    ],
    "divisions": raceDivisionDetails.celestial
  },
  "demon": {
    "description": "마족들은 침묵으로도 모든 말을 할 수 있었다.\n하지만 그 침묵은 다른 이들에겐 닿지 못했고, 마족들은 이해하고 이해받을 수 있던 이들끼리 모였었다. 현재도 마족들을 타 종족의 시선으로 이해하는 건 힘겹다.\n\n'이해한다는 것은 정녕 행복으로 이어지는가?'",
    "emphasisLine": 3,
    "traits": [
      {
        "name": "뿔과 꼬리",
        "description": "마족 특유의 뿔과 꼬리는 과거에는 신비로움의 상징으로 여겨졌었다. 기하학적인데 가끔 빛나기도 하니 그 감성은 현대에도 느낄 수 있다."
      },
      {
        "name": "심공명",
        "description": "마족들은 자신의 뿔을 매개로 다른 마족의 심리를 파악할 수 있고 전달할 수 있다. 도시 괴담으로는 다른 종족들의 심리도 파악하는 이들이 있다고 하나 확인된 바는 없다."
      },
      {
        "name": "정신 취성",
        "description": "이해한다는 것은 저주이기도 하다. 한 가설에 따르면 마족들은 '심공명'을 사용하지 않아도 주변 사람들의 마음에 휩쓸려 정신이 불안정해진다고 한다. 마족으로 살아가는 것은 어쩌면 그것을 버티는 것이다."
      }
    ],
    "divisions": raceDivisionDetails.demon
  },
  "spirit": {
    "description": "자연을 거대한 지성체로 여기던 관점도 존재했다.\n정령은 그런 자연에 대한 관점을 업고 신적 존재로 여겨지던 시절도, 멀리 해야할 위험한 존재로 여기던 때도 있었으나, 무지에서 해방된 지금은 인류의 일부가 되었다.\n\n'당신은 어디까지 당신의 동족으로 반기는가?'",
    "emphasisLine": 3,
    "traitCount": 2,
    "traits": [
      {
        "name": "방출성 형질",
        "description": "신비력에 가까운 여러 형태의 기운을 피부나 신체 끝부분에서 미세하게 방출한다. 그런 에너지가 아예 타오르는 머리나 물빛의 고리 등으로 구현되기도 한다. 그 탓에 주변 전자기기를 망가뜨리기도 하고, 추운 날에 얼어붙기도 한다."
      },
      {
        "name": "신비력 친화",
        "description": "자체적으로 신비력을 내뿜는 이들이기에, 신비술사로 각성하는 비율이 많은 종족이다. 과연 이것은 축복일까? 아니면 저주일까?"
      }
    ],
    "divisions": raceDivisionDetails.spirit
  },
  "automaton": {
    "description": "죽은 자는 절대 원래의 모습으로는 아르카디아를 밟을 수는 없다. 오토마타는 그런 의미에서 육신도 기억도 남지 않은 모습으로 눈을 뜬다. 누가 인형을 만드는 지도 모르는 이 세상에서\n\n'누가 이 잔혹한 세계를 사랑하기에 그들을 이끄나.'",
    "emphasisLine": 2,
    "traits": [
      {
        "name": "인형",
        "description": "몸의 재질부터 생체 조직을 모방한 인형에 가깝다.\n인형의 구체 관절과 심장을 모방한 '코어'라는 조직으로 구성되어 있다. 인간으로서의 생활에는 문제가 없다."
      },
      {
        "name": "탄생",
        "description": "오토마타는 낳아져 태어나는 것 외에도 아무도 모르는 경로에서 눈을 뜨고 태어나는 경우가 있다. 어렴풋한 예전의 기억을 가지는 경우가 꽤 있어 이런 경우 '환생'으로 여겨진다."
      },
      {
        "name": "비재생성",
        "description": "생물을 불완전하게 모방하였기에 알아서 조직이 재생하지 않고, 단지 부서진 채로 타 종족보단 오래 버틸 수 있을 뿐이다. 의사가 아닌 오토마타 조형사를 찾아야 한다는 것도 골칫거리."
      },
      {
        "name": "레플리카",
        "description": "오토마타에겐 혼혈이 존재하지 않는다.\n단지 일정 확률에 따라 오토마타로 태어날 때,\n자신의 다른 부모의 종족이 가진 특징을 모방한\n신체를 가지게 될 뿐이다."
      }
    ],
    "divisionNote": "오토마타는 유의미한 아종을 가지지 않는다. 현재는 그렇게 알려졌다."
  }
};
function raceDefinition(id){const details={...defaultRaceDetails[id],...project.raceDetails?.[id]};return {description:typeof details.description==='string'?details.description:'',divisionNote:typeof details.divisionNote==='string'?details.divisionNote:'',traits:Array.isArray(details.traits)?details.traits.slice(0,id==='automaton'?4:3):[],divisions:Array.isArray(details.divisions)?details.divisions.filter(item=>item&&typeof item.id==='string'&&item.id.length>0&&item.id.length<=100&&typeof item.name==='string').slice(0,100):[]}}
function raceDescriptionMarkup(id,description){
 const entry=defaultRaceDetails[id];
 if(description!==entry?.description)return esc(description);
 return description.split('\n').map((line,index)=>index===entry.emphasisLine
  ?`<strong>${esc(line)}</strong>`
  :esc(line)).join('\n');
}
function raceTraitCard(trait,override,index,label=`고유 특성 ${index+1}`){
 const {name,description,tone}={...trait,...override};
 const accent=tone==='altered'?' race-trait-altered':tone==='faded'?' race-trait-faded':'';
 return `<article class="race-trait-card${accent}" style="--trait-order:${index}">
  <small>${label}</small>
  <h4>${esc(name||'미등록')}</h4>
  <p>${esc(description||'특성 내용이 아직 등록되지 않았습니다.')}</p>
 </article>`;
}
function raceTraitsUI(id,traits,divisions){
 const count=defaultRaceDetails[id]?.traitCount??3;
 const overrides=Object.assign({},...divisions.map(division=>division.traitOverrides));
 const cards=Array.from({length:count},(_,index)=>raceTraitCard(traits[index],overrides[index],index));
 const extraTraits=divisions.flatMap(division=>Array.isArray(division.extraTraits)?division.extraTraits:[]);
 extraTraits.forEach((trait,index)=>cards.push(raceTraitCard(trait,{tone:'altered'},count+index,'추가 특성')));
 return `<div class="race-trait-cards">${cards.join('')}</div>`;
}
function raceDivisionTitle(item){
 const echo=typeof item.englishName==='string'
  ?`<span class="race-division-echo" aria-hidden="true">${geometricGlyphs(item.englishName).replace('<svg ','<svg preserveAspectRatio="xMinYMid meet" ')}</span>`
  :'';
 return `<strong>${echo}<span>${esc(item.name)}</span></strong>`;
}
function raceDetailsUI(id,showTraits=true,revealFourth=false){const race=raceTypes.find(r=>r.id===id),{description,traits,divisions,divisionNote}=raceDefinition(id),selectedIds=selectedRaceDivisionIds(save.build.race,id),selectedDivisions=divisions.filter(item=>selectedIds.includes(item.id));return `<section class="race-reveal" aria-label="${race.name} ${showTraits?'고유 특성':'분화'}"><h3>${race.name}</h3>${showTraits&&description?`<div class="race-introduction"><span class="race-introduction-echo" aria-hidden="true">${geometricGlyphs(raceEnglishNames[id]).replace('<svg ','<svg preserveAspectRatio="xMinYMin meet" ')}</span><p class="race-description">${raceDescriptionMarkup(id,description)}</p></div>`:''}${showTraits?raceTraitsUI(id,traits,selectedDivisions):''}${revealFourth?`<article class="race-trait-card race-replica-trait" style="--trait-order:3"><small>추가 특성</small><h4>${esc(traits[3]?.name||'미등록')}</h4><p>${esc(traits[3]?.description||'특성 내용이 아직 등록되지 않았습니다.')}</p></article>`:''}<section class="race-division"><h4>분화: ${race.name}</h4>${divisions.length?`<div class="race-division-options" data-race-division-list="${esc(id)}">${divisions.map(item=>`<button type="button" data-action="race-division" data-id="${esc(JSON.stringify([id,item.id]))}" aria-pressed="${selectedIds.includes(item.id)}">${raceDivisionTitle(item)}${item.description?`<small>${esc(item.description)}</small>`:''}${choiceThoughtCost(raceDivisionThoughtCost(id,item.id),true)}</button>`).join('')}</div>`:`<p>${esc(divisionNote||'세부 분류가 아직 등록되지 않았습니다.')}</p>`}</section></section>`}
// Original white modifier symbols share the theme's monochrome polarity.
const raceModifierArtwork={immortal:'assets/race-modifier-immortal.png',mixed:'assets/race-modifier-hybrid.png'};
function raceModifierButton(id,name,english,selected,primary){const art=raceModifierArtwork[id];return `<button type="button" data-action="race-option" data-id="${id}" aria-pressed="${selected}"><span class="race-modifier-icon" aria-hidden="true">${art?`<img src="${esc(art)}" alt="" width="64" height="64" decoding="async">`:''}</span><span class="race-modifier-label"><span class="race-modifier-echo" aria-hidden="true">${geometricGlyphs(english).replace('<svg ','<svg preserveAspectRatio="xMinYMid" ')}</span><strong>${name}</strong>${choiceThoughtCost(raceModifierThoughtCost(id,primary))}</span></button>`}
const immortalEnglishName='Aeon';
function immortalDetailsUI(reveal){
 return `<section class="immortal-details ${reveal?'immortal-appearing':''}" aria-labelledby="immortal-title">
  <img class="immortal-symbol" src="${raceModifierArtwork.immortal}" alt="" width="72" height="72" decoding="async">
  <h3 id="immortal-title"><span class="immortal-title-echo" aria-hidden="true">${geometricGlyphs(immortalEnglishName)}</span><span>영생종</span></h3>
  <div class="immortal-description">
   <p class="immortal-quote"><strong>'멈춰선 것은 시간에게 허락되지 않는다.'</strong></p>
   <p>어떤 이들은 태어날 때, '영생 인자'라는 것을 타고난 영생종이 된다. 유전조차 되지 않는 이 형질은 육신이 어느 한 지점에 멈춰 노화하지 않게 된다.</p>
   <p>하지만 정신은 아니다. 영생종들은 평균적으로 일반인의 수명인 78년과 비슷한 시점에 모든 기억과 일부의 육체 성장을 잃는 '퇴행'을 겪기 때문이다. 이 현상은 영생종의 정신이 불건강할수록 가속된다는 연구가 있다.</p>
  </div>
 </section>`;
}
function raceEditorUI(revealImmortal=false){const r=save.build.race,automaton=r.primary==='automaton',replica=automaton&&r.mixed&&!!r.secondary;return `<div class="race-editor"><div class="race-primary-grid" role="group" aria-label="기본 종족 선택">${raceTypes.map(race=>raceChoice(race)).join('')}</div><div class="race-modifiers" role="group" aria-label="추가 종족 분류">${raceModifierButton('immortal','영생종',immortalEnglishName,r.immortal,r.primary)}${raceModifierButton('mixed',automaton?'레플리카':'혼혈',automaton?'Replica':'Hybrid',r.mixed,r.primary)}</div><div class="race-details" aria-live="polite">${r.immortal?immortalDetailsUI(revealImmortal):''}${r.primary?raceDetailsUI(r.primary,true,replica):''}${r.secondary?raceDetailsUI(r.secondary,!replica):''}</div></div>`}
function portraitUI(){const image=save.build.profile.portrait;return `<div class="profile-photo-tools"><div class="character-portrait-actions"><button type="button" data-action="upload-portrait" ${portraitProcessing?'disabled':''}>${portraitProcessing?'처리 중…':image?'증명사진 교체':'수사관 프로필 이미지 업로드'}</button>${image||portraitProcessing?`<button type="button" class="quiet" data-action="clear-portrait">${portraitProcessing?'업로드 취소':'이미지 삭제'}</button>`:''}</div><small>PNG · JPG · WebP / 8MB 이하</small><input type="file" id="characterPortraitFile" accept="image/png,image/jpeg,image/webp" hidden></div>`}
function storePortrait(portrait){const candidate=normalizePlayer({...save,build:{...save.build,profile:{...save.build.profile,portrait}}});if(!put(playerSaveKey(),candidate))throw Error('이미지를 저장하지 못했어요. 더 작은 이미지로 다시 시도해 주세요.');save=candidate}
async function compactCharacterImage(file){if(!['image/png','image/jpeg','image/webp'].includes(file.type))throw Error('PNG, JPG, WebP 이미지를 선택해 주세요.');if(file.size>8*1024*1024)throw Error('이미지는 8MB 이하로 올려 주세요.');let bitmap;try{bitmap=await createImageBitmap(file)}catch{throw Error('이미지를 읽지 못했어요. 다른 파일을 선택해 주세요.')}try{if(!bitmap.width||!bitmap.height||bitmap.width*bitmap.height>24000000)throw Error('이미지 해상도가 너무 큽니다. 2400만 화소 이하로 줄여 주세요.');let scale=Math.min(1,1024/Math.max(bitmap.width,bitmap.height));for(let attempt=0;attempt<6;attempt++){const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));const context=canvas.getContext('2d');if(!context)throw Error('이미지를 처리하지 못했어요.');context.drawImage(bitmap,0,0,canvas.width,canvas.height);const data=canvas.toDataURL('image/webp',.82);if(data.length<=400000&&/^data:image\/(png|jpeg|webp);base64,/.test(data))return data;scale*=.72}throw Error('이미지를 더 작게 줄인 뒤 다시 올려 주세요.')}finally{bitmap.close()}}
async function uploadCharacterPortrait(file){if(!editableProfile())return;const owner=save,build=save.build,token=++portraitUploadToken;portraitProcessing=true;customizationPopup('profile');try{const image=await compactCharacterImage(file);if(token!==portraitUploadToken||owner!==save||build!==save.build||!editableProfile())return;storePortrait(image);toast('수사관 프로필 이미지를 적용했어요.')}catch(e){if(token===portraitUploadToken&&owner===save)toast(e.message||'이미지를 읽지 못했어요. 다른 파일을 선택해 주세요.')}finally{if(token===portraitUploadToken){portraitProcessing=false;if(editableProfile())customizationPopup('profile')}}}
function ownedCollectibles(){return (project.collectibles||[]).filter(item=>save.collectibles.includes(item.id))}
function investigatorCard(){const p=save.build.profile,item=save.build.completed?ownedCollectibles().find(item=>item.id===p.collectible):null;return `<article class="investigator-card card-${p.cardTheme}" style="--card-accent:${p.themeColor}" aria-label="수사관 명함"><div class="idcard-rule" aria-hidden="true"></div><div class="idcard-top"><span>ARCADIA / INVESTIGATOR</span><span class="idcard-emblem" aria-hidden="true">◇</span></div><div class="idcard-main"><div class="idcard-photo">${p.portrait?`<img src="${esc(p.portrait)}" alt="수사관 증명사진" decoding="async">`:'<span aria-hidden="true">◇</span>'}</div><div class="idcard-person"><p class="idcard-name">${esc(save.build.name||'이름 미설정')}</p><dl><div><dt>종족</dt><dd>${esc(p.race||'미설정')}</dd></div><div><dt>성별</dt><dd>${save.build.gender==='male'?'남성':save.build.gender==='female'?'여성':'미설정'}</dd></div><div><dt>신체</dt><dd>${p.height} cm <span>/</span> ${p.weight} kg</dd></div></dl></div></div><p class="idcard-intro">${esc(p.intro||'자기소개를 남겨 주세요.')}</p><div class="idcard-bottom"><span>SUNSHOWER & CURTAIN WALL</span><span class="idcard-exhibit">${item?'◇ '+esc(item.name):'◇'}</span></div></article>`}
function profileEditorUI(){const p=save.build.profile;return `<div class="profile-designer"><div id="profileCardPreview">${investigatorCard()}</div>${portraitUI()}<div class="profile-design-tools"><label class="profile-color-label">테마 컬러<input type="color" id="profileColorPicker" value="${p.themeColor}" data-profile-field="themeColor" aria-label="명함 테마 컬러"><output id="profileColorHex">${p.themeColor.toUpperCase()}</output></label><button type="button" data-action="card-themes" aria-expanded="${cardThemePickerOpen}" aria-controls="cardThemeOptions">명함 테마 고르기</button></div><div id="cardThemeOptions" class="card-theme-options" ${cardThemePickerOpen?'':'hidden'} role="group" aria-label="명함 테마">${cardThemes.map(theme=>`<button type="button" data-action="card-theme" data-id="${theme.id}" class="card-theme-choice card-${theme.id}" aria-pressed="${p.cardTheme===theme.id}" ${themeUnlocked(theme)?'':'disabled aria-disabled="true"'} style="--card-accent:${p.themeColor}"><span aria-hidden="true">◇</span><strong>${theme.name}</strong></button>`).join('')}</div><div class="profile-fields"><div class="profile-fixed-field"><span>종족</span><strong>${esc(p.race||'미선택')}</strong></div><div class="profile-fixed-field"><span>성별</span><strong>${save.build.gender==='male'?'남성':'여성'}</strong></div><label class="field profile-intro-field">자기소개<textarea data-profile-field="intro" maxlength="400" rows="3" placeholder="당신을 소개하는 문장을 적어 주세요">${esc(p.intro)}</textarea></label><label class="field">키 <span><output id="profileHeightValue">${p.height} cm</output></span><input type="range" min="120" max="220" step="1" value="${p.height}" data-profile-field="height" aria-label="키"></label><label class="field">몸무게 (kg)<input type="number" min="20" max="250" step="0.1" inputmode="decimal" value="${p.weight}" data-profile-field="weight"></label></div><div class="profile-collection-reserved"><span aria-hidden="true">◇</span><div><strong>수집품 전시</strong><p>프로필 확정 후, 획득한 수집품을 명함에 전시할 수 있습니다.</p></div></div></div>`}
function editableProfile(){return !busy&&!save.build.completed&&screen==='game'&&playerTab==='building'&&customSection==='profile'&&$('#modal').open&&buildingPosition(project,save.build).stage.type==='customization'}
function handleProfileInput(event){const input=event.target,key=input.dataset?.profileField;if(!key)return false;if(!editableProfile()||!['intro','height','weight','themeColor'].includes(key))return true;let value=input.value;if(key==='height'||key==='weight'){if(value.trim()===''||!Number.isFinite(Number(value)))return true;value=Number(value)}try{const candidate=normalizeProfile({...save.build.profile,[key]:value});save.build.profile=candidate;persist();$('#profileCardPreview').innerHTML=investigatorCard();$('#profileHeightValue').textContent=candidate.height+' cm';$('#profileColorHex').textContent=candidate.themeColor.toUpperCase()}catch(e){if(event.type==='change')toast(e.message)}return true}
function profileSummary(editable=true){return `<section class="profile-summary">${investigatorCard()}${editable&&save.build.completed?'<button type="button" class="profile-exhibit-button" data-action="profile-collection">전시할 수집품 고르기</button>':''}</section>`}
function collectionUI(){const owned=ownedCollectibles();modal(`<div class="custom-popup-heading"><div><h2>수집품 전시</h2></div><button type="button" class="quiet" data-action="close" aria-label="수집품 전시 닫기">✕</button></div><div class="collection-options">${owned.length?owned.map(item=>`<button type="button" class="collection-choice" data-action="display-collectible" data-id="${esc(item.id)}" aria-pressed="${save.build.profile.collectible===item.id}"><span aria-hidden="true">◇</span><strong>${esc(item.name)}</strong><small>${esc(item.description||'')}</small></button>`).join(''):'<p>아직 획득한 수집품이 없습니다.</p>'}<button type="button" class="quiet" data-action="display-collectible" data-id="">전시하지 않음</button></div>`);$('#modal').setAttribute('aria-label','수집품 전시')}
const identityLevelNames={negative:'네거티브',neutral:'뉴트럴',positive:'포지티브'};
const identityLevelSymbols={negative:'-',neutral:'○',positive:'+'};
function statBarSegments(min,max){
 return Array.from({length:max-min+1},(_,index)=>
  `<i style="--identity-stat-step:${index+min}"></i>`
 ).join('');
}
function identityStatsUI(){
 const segments=statBarSegments(IDENTITY_STAT_MIN,IDENTITY_STAT_MAX);
 return `<section class="identity-stats" aria-labelledby="identity-stats-title">
  <div class="identity-stats-heading">
   <h3 id="identity-stats-title">스테이터스</h3>
   <small class="choice-thought-cost">단계당 사고 요구량: ${IDENTITY_STAT_STEP_COST}</small>
  </div>
  <div class="identity-stat-grid">${identityStatDefinitions.map(({id,name,englishName})=>{
   const current=save.build.identityStats[id],{rank,label}=identityStatGrade(current);
   const glyphs=geometricGlyphs(englishName).replace('<svg ','<svg preserveAspectRatio="xMinYMid meet" ');
   return `<div class="identity-stat">
    <label class="identity-stat-name" for="identity-stat-${id}">
     <span class="identity-stat-echo" data-english-name="${englishName}" aria-hidden="true">${glyphs}</span>
     <span>${name}</span>
    </label>
    <div class="identity-stat-bar" style="--identity-stat-level:${current}">
     <input type="range" id="identity-stat-${id}" data-identity-stat="${id}" min="${IDENTITY_STAT_MIN}" max="${IDENTITY_STAT_MAX}" step="1" value="${current}" aria-valuetext="${current}단계 · ${label}">
     <span class="identity-stat-segments" aria-hidden="true">${segments}</span>
    </div>
    <output for="identity-stat-${id}"><b id="identity-stat-rank-${id}" class="identity-stat-rank${current===IDENTITY_STAT_MAX?' identity-stat-rank-outlier':''}">${rank}</b><span id="identity-stat-grade-${id}">${label}</span></output>
   </div>`;
  }).join('')}</div>
 </section>`;
}
function identityEditorUI(){
 return `${identityStatsUI()}<div class="identity-traits">${identityTraits.map(({id,levels,image,imageAlt=''})=>{
  const selected=save.build.traitChoices[id]??'neutral';
  const {name,description,cost}=levels[selected];
  return `<article class="identity-trait" data-tone="${selected}">
   <div class="identity-trait-art">${image?`<img src="${esc(image)}" alt="${esc(imageAlt)}" loading="lazy" decoding="async">`:''}</div>
   <div class="identity-trait-heading">
    <h3>${esc(name)}</h3>
    <div class="identity-trait-cost-slot">${choiceThoughtCost(cost)}</div>
   </div>
   <div class="identity-trait-switch" role="group" aria-label="${esc(levels.neutral.name)} 상태">${identityTraitLevels.map(level=>
    `<button type="button" data-action="identity-trait" data-id="${esc(id)}:${level}" aria-label="${identityLevelNames[level]}" aria-pressed="${selected===level}" aria-describedby="identity-description-${esc(id)}">${identityLevelSymbols[level]}</button>`
   ).join('')}</div>
   <p id="identity-description-${esc(id)}">${displayText(description)}</p>
  </article>`;
 }).join('')}</div>`;
}
const authorizationTiers=[
 {id:'mystic',rank:1,name:'신비술',image:'assets/authorization-mystic.webp'},
 {id:'magic',rank:2,name:'마법',image:'assets/authorization-magic.webp',unlockPerk:'authorization-magic'},
 {id:'authority',rank:3,name:'권능',image:'assets/authorization-authority.webp'}
];
const MYSTIC_PROPOSAL_HOLD_MS=800;
function beginMysticProposalHold(button,source,value){
 if(button.disabled||mysticProposalHold||!editableCustomization('authorization'))return;
 const hold={button,[source]:value};
 mysticProposalHold=hold;
 button.classList.add('is-holding');
 hold.timer=setTimeout(()=>{
  if(mysticProposalHold!==hold)return;
  cancelMysticProposalHold();
  if(button.isConnected&&requestMysticProposalConfirmation())suppressMysticReleaseClick=source==='pointerId';
 },MYSTIC_PROPOSAL_HOLD_MS);
}
function cancelMysticProposalHold(){
 if(!mysticProposalHold)return;
 clearTimeout(mysticProposalHold.timer);
 mysticProposalHold.button.classList.remove('is-holding');
 mysticProposalHold=null;
}
function syncMysticProposalButton(input){
 const button=$('#mysticProposalHold');
 button.disabled=!input.value.trim();
 if(button.disabled)cancelMysticProposalHold();
}
document.addEventListener('input',e=>{
 if(e.target.id==='mysticProposal')syncMysticProposalButton(e.target);
 if(e.target.dataset?.mysticSample)updateMysticSample(e.target);
 const field=e.target.dataset?.overlore;
 if((field==='title'||field==='effect')&&editableCustomization('authorization')&&save.build.authorityAwakened&&!save.build.overlore.defined){
  save.build.overlore[field]=e.target.value;
  $('.overlore-editor button').disabled=!overloreReady(save.build.overlore);
  if(!put(playerSaveKey(),save))magicNotice('오버로어를 저장하지 못했습니다. 저장 공간을 확인해 주세요.');
 }
});
function updateMysticSample(input){
 const id=input.dataset.mysticSample;
 const sample=mysticSampleDefinitions.find(item=>item.id===id);
 if(!sample||!editableCustomization('authorization')||!save.build.mysticProposal.trim())return;
 const {levels}=sample;
 const level=Number(input.value),previous=save.build.mysticSamples[id];
 if(!Number.isInteger(level)||level<1||level>levels.length||level===previous)return;
 const mysticSamples={...save.build.mysticSamples,[id]:level};
 const candidate=normalizePlayer({...save,build:{...save.build,mysticSamples,thoughtLimit:undefined}});
 if(save.build.authorityAwakened&&!candidate.build.authorityAwakened){
  input.value=String(previous);
  magicNotice('권능을 유지하려면 제1·2위계 합계가 400 이상이어야 합니다.');
  return;
 }
 if(!put(playerSaveKey(),candidate)){
  input.value=String(previous);
  return;
 }
 commitMagicState(candidate);
 const stage=levels[level-1],row=input.closest('.mystic-sample');
 input.setAttribute('aria-valuetext',mysticSampleValueText(level,stage));
 input.parentElement.style.setProperty('--identity-stat-level',String(level));
 row.querySelector('output').value=mysticSampleRanks[level-1];
 row.querySelector('.mystic-sample-detail').innerHTML=mysticSampleStageUI(stage);
 syncMagicTier();
 refreshBuildingPoints();
}
function requestMysticProposalConfirmation(){
 if(!editableCustomization('authorization'))return;
 const input=$('#mysticProposal'),status=$('#mysticProposalStatus');
 const mysticProposal=input.value.trim();
 if(!mysticProposal)return;
 if(mysticProposal.length>MYSTIC_PROPOSAL_MAX_LENGTH){
  status.textContent=`제언은 ${MYSTIC_PROPOSAL_MAX_LENGTH}자 이내로 적어 주세요.`;
  input.focus();
  return;
 }
 const form=$('#mysticProposalForm');
 form.hidden=true;
 form.insertAdjacentHTML('afterend',mysticProposalConfirmationUI());
 $('#mysticProposalQuestion').focus({preventScroll:true});
 return true;
}
function finishMysticProposal(confirmed){
 const panel=$('#mysticProposalConfirmation');
 if(!panel||!editableCustomization('authorization'))return;
 const form=$('#mysticProposalForm'),input=$('#mysticProposal');
 if(!confirmed){
  panel.remove();
  form.hidden=false;
  input.value='';
  $('#mysticProposalStatus').textContent='';
  syncMysticProposalButton(input);
  input.focus({preventScroll:true});
  return;
 }
 const candidate=normalizePlayer({...save,build:{...save.build,mysticProposal:input.value.trim()}});
 if(!put(playerSaveKey(),candidate))return;
 save=candidate;
 form.remove();
 panel.outerHTML=mysticProposalRecordUI();
 syncMagicTier();
 $('#mysticProposalRecord').focus({preventScroll:true});
 refreshBuildingPoints();
}
const mysticSampleRanks=['I','II','III','IV','V','VI'];
function mysticSampleValueText(level,stage){
 return stage.name?`${level}단계 · ${stage.name}`:`${level}단계`;
}
function mysticSampleStageUI({name,description,cost}){
 return `<div>${name?`<strong>${esc(name)}</strong>`:''}${choiceThoughtCost(cost,true)}</div>${description?`<p>${esc(description)}</p>`:''}`;
}
function mysticProposalRecordUI(){
 return `<div class="mystic-proposal-record">
  <h4 id="mysticProposalRecord" tabindex="-1">${esc(save.build.mysticProposal)}</h4>
  <section class="mystic-samples" aria-labelledby="mysticSamplesTitle">
   <h5 id="mysticSamplesTitle">신비 정제</h5>
   ${mysticSampleDefinitions.map(({id,name,levels})=>{
    const level=save.build.mysticSamples[id],controlId=`mystic-sample-${id}`;
    const max=levels.length,stage=levels[level-1];
    return `<div class="mystic-sample">
     <label for="${controlId}">${name}</label>
     <div class="identity-stat-bar" style="--identity-stat-level:${level};--identity-stat-steps:${max}">
      <input type="range" id="${controlId}" data-mystic-sample="${id}" min="1" max="${max}" step="1" value="${level}" aria-valuetext="${esc(mysticSampleValueText(level,stage))}" aria-describedby="${controlId}-detail">
      <span class="identity-stat-segments" aria-hidden="true">${statBarSegments(1,max)}</span>
     </div>
     <output for="${controlId}" aria-hidden="true">${mysticSampleRanks[level-1]}</output>
     <div id="${controlId}-detail" class="mystic-sample-detail">${mysticSampleStageUI(stage)}</div>
    </div>`;
   }).join('')}
  </section>
 </div>`;
}
function mysticProposalSigil(id){
 return crystalFlowerMarkup().split('<div class="prism-magic">')[0]
  .replace('class="prism-sigil crystal-flower"','class="mystic-proposal-sigil"')
  .replaceAll('id="crystal-',`id="${id}-crystal-`)
  .replaceAll('url(#crystal-',`url(#${id}-crystal-`);
}
function mysticProposalConfirmationUI(){
 return `<section id="mysticProposalConfirmation" class="mystic-proposal-confirmation" aria-labelledby="mysticProposalQuestion">
  ${mysticProposalSigil('proposal-confirm')}
  <h4 id="mysticProposalQuestion" tabindex="-1">${displayText('정말 [플레이어 이름]의 기억이야?')}</h4>
  <div class="mystic-proposal-decisions">
   <button type="button" data-action="confirm-mystic-proposal"><strong>그렇다고 답한다</strong><small>신비술을 확정합니다</small></button>
   <button type="button" data-action="cancel-mystic-proposal"><strong>다시 고민한다</strong><small>제언을 중단합니다</small></button>
  </div>
 </section>`;
}
function mysticProposalUI(){
 return `<form id="mysticProposalForm" class="mystic-proposal" aria-labelledby="authorization-mystic">
  <label class="field" for="mysticProposal">신비 제언</label>
  <input type="text" id="mysticProposal" maxlength="${MYSTIC_PROPOSAL_MAX_LENGTH}" placeholder="기억을 인양한다." value="${esc(save.build.mysticProposal)}">
  <div class="mystic-proposal-actions">
   <button type="button" id="mysticProposalHold" disabled aria-description="길게 눌러 제언을 검토합니다." style="--proposal-duration:${MYSTIC_PROPOSAL_HOLD_MS}ms">
    ${mysticProposalSigil('proposal-hold')}<span>제언</span>
    <svg class="mystic-proposal-edge" viewBox="0 0 142 66" preserveAspectRatio="none" aria-hidden="true"><rect x="1" y="1" width="140" height="64" rx="6" pathLength="1" vector-effect="non-scaling-stroke"/></svg>
   </button>
   <span id="mysticProposalStatus" role="status"></span>
  </div>
 </form>`;
}
function commitMagicState(next,removedId){
 const forced=save.build.activeMagicNodes.some(id=>id!==removedId&&!next.build.activeMagicNodes.includes(id));
 save=next;
 if(forced)magicNotice('조건을 만족하지 않아 일부 노드가 비활성화되었습니다');
}
function magicNotice(message){
 const host=$('#magicTree')||$('#modal');
 host.querySelector('.magic-notice')?.remove();
 const notice=document.createElement('div');
 notice.className='magic-notice';
 notice.setAttribute('role','status');
 notice.textContent=message;
 host.append(notice);
 if(notice.showPopover){
  notice.popover='manual';
  notice.showPopover();
 }
 const fade=notice.animate([{opacity:1},{opacity:0}],{delay:3400,duration:700,easing:'ease-in-out',fill:'forwards'});
 fade.onfinish=()=>notice.remove();
}
function authorizationLocked({id,unlockPerk}){
 if(id==='authority')return !save.build.authorityAwakened;
 if(id==='magic')return !canUseMagic(mysticThoughtCost(save.build),save.perks);
 return !!unlockPerk&&!save.perks.includes(unlockPerk);
}
function syncMagicTier(){
 const tier=authorizationTiers.find(item=>item.id==='magic');
 const panel=$('#authorization-magic').closest('.authorization-tier');
 if(panel.classList.contains('is-locked')!==authorizationLocked(tier)){
  panel.outerHTML=authorizationTierUI(tier);
 }
}
function titleEcho(word){
 return `<span class="authorization-title-echo" aria-hidden="true">${geometricGlyphs(word)}</span>`;
}
async function revealMagic(button,tier){
 const veil=document.createElement('dialog');
 veil.id='magicReveal';
 veil.setAttribute('aria-labelledby','magicVerse');
 veil.innerHTML='<p id="magicVerse">세상을 규정하고, 방직한다</p>';
 veil.addEventListener('cancel',event=>event.preventDefault());
 document.body.append(veil);
 try{
  veil.showModal();
  const verse=$('#magicVerse');
  await Promise.allSettled(verse.getAnimations().map(animation=>animation.finished));
  if(!button.isConnected)return false;
  const heading=$('#authorization-magic');
  button.closest('.authorization-tier').classList.remove('awaiting-reveal');
  heading.innerHTML=authorizationTitle(tier);
  heading.scrollIntoView({block:'nearest',behavior:'instant'});
  heading.classList.add('magic-decoding');
  veil.classList.add('clearing');
  await Promise.allSettled(heading.getAnimations().map(animation=>animation.finished));
  heading.classList.remove('magic-decoding');
  if(!button.isConnected)return false;
  const next={...save,build:{...save.build,magicRevealed:true}};
  if(!put(playerSaveKey(),next)){
   button.closest('.authorization-tier').outerHTML=authorizationTierUI(tier);
   return false;
  }
  save=next;
  button.setAttribute('aria-label','2위계 마법 열기');
  return true;
 }finally{
  veil.close();
  veil.remove();
 }
}
function magicNodeIcons(){
 return {
  magic:authorizationTiers.find(t=>t.id===(save.build.authorityAwakened?'authority':'magic')).image,
  emission:'assets/magic-emission.webp',
  absorption:'assets/magic-absorption.webp',
  manipulation:'assets/magic-manipulation.webp',
  focus:'assets/magic-focus.webp',
  density:'assets/magic-density.webp',
  dispersion:'assets/magic-dispersion.webp',
  expansion:'assets/magic-expansion.webp',
  adaptation:'assets/magic-adaptation.webp',
  accumulation:'assets/magic-accumulation.webp',
  delay:'assets/magic-delay.webp',
  infusion:'assets/magic-infusion.webp',
  understanding:'assets/magic-understanding.webp',
  construction:'assets/magic-construction.webp',
  synthesis:'assets/magic-synthesis.webp',
  inscription:'assets/magic-inscription.webp',
  intake:'assets/magic-intake.webp',
  amplification:'assets/magic-amplification.webp',
  interference:'assets/magic-interference.webp',
  encroachment:'assets/magic-encroachment.webp',
  barrier:'assets/magic-barrier.webp',
  forging:'assets/magic-forging.webp',
  siphon:'assets/magic-siphon.webp',
  multicast:'assets/magic-multicast.webp',
  cancellation:'assets/magic-cancellation.webp',
  derivation:'assets/magic-derivation.webp'
 };
}
async function openMagicTree(){
 const tier=authorizationTiers.find(item=>item.id==='magic');
 if(!editableCustomization('authorization')||authorizationLocked(tier)||$('#magicTree')||$('#magicReveal'))return;
 const button=$('.magic-entry');
 const firstVisit=!save.build.magicRevealed;
 if(firstVisit&&!await revealMagic(button,tier))return;
 let selectedNode=null;
 const branches=magicNodes.filter(node=>node.requires.length);
 const authority=authorizationTiers.find(item=>item.id==='authority');
 const nodeIcons=magicNodeIcons();
 const mainBranches=branches.filter(node=>node.requires.includes('magic'));
 const sky=document.createElement('dialog');
 sky.id='magicTree';

 sky.setAttribute('aria-label','마법 지도');
 const stars=Array.from({length:260},(_,i)=>{
  const size=i%13===0?7:1+Math.random()*1.6;
  return `<i style="left:${Math.random()*100}%;top:${Math.random()*100}%;width:${size}px;animation-delay:-${Math.random()*5}s"></i>`;
 }).join('');
 sky.innerHTML=`
  <div class="magic-viewport" tabindex="0" autofocus role="region" aria-label="마법 지도">
   <div class="magic-map">
    <div class="magic-stars" aria-hidden="true">${stars}</div>
    <div class="magic-orbits" aria-hidden="true"></div>
    ${magicNodes.map(({id,name,type})=>`
     <div class="magic-anchor${type==='sub'?' magic-sub':''}" data-anchor="${id}" hidden>
      <div class="magic-core">
       <div class="magic-gold-orbit" aria-hidden="true"><i></i><i></i><i></i></div>
       <button type="button" class="magic-node" data-node="${id}" title="${esc(name)}" aria-expanded="false" aria-controls="magicDetails">
        ${nodeIcons[id]?`<img src="${nodeIcons[id]}" draggable="false" alt="">`:esc(name)}
       </button>
      </div>
     </div>`).join('')}
   </div>
  </div>
  <section id="magicDetails" inert aria-labelledby="magicDetailsTitle">
      <h3 id="magicDetailsTitle"></h3>
      <span></span>
      <p></p>
      ${save.build.authorityAwakened?authorityVerse():''}
      <button type="button" class="authority-trigger" hidden aria-haspopup="dialog">???</button>
      <button type="button" class="magic-activate">노드 활성화</button>
      <small class="authority-lock" hidden></small>
  </section>
  ${buildingPointsUI('magic')}
  <form method="dialog">
   <button type="button" class="magic-center" aria-label="중앙 노드로 돌아가기" title="중앙 노드로 돌아가기">⌖</button>
   <button aria-label="권한으로 돌아가기">✕</button>
  </form>`;
 const viewport=sky.querySelector('.magic-viewport');
 const details=sky.querySelector('#magicDetails');
 const verse=details.querySelector('.authority-verse');
 let verseTimer;
 function alternateVerse(){
  if(!sky.open||verse.hidden)return;
  const word=verse.querySelector('.authority-word');
  const next=word.cloneNode(false);
  next.dataset.echo=word.textContent;
  next.textContent=word.textContent==='정의'?'이해':'정의';
  word.replaceWith(next);
  verseTimer=setTimeout(alternateVerse,850+Math.random()*2300);
 }
 const activate=sky.querySelector('.magic-activate');
 const awaken=sky.querySelector('.authority-trigger');
 const lock=sky.querySelector('.authority-lock');
 function toggledNode(id){
  const active=new Set(save.build.activeMagicNodes);
  if(!active.delete(id))active.add(id);
  return normalizePlayer({...save,build:{...save.build,activeMagicNodes:[...active],thoughtLimit:undefined}});
 }
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 const anchors=new Map([...sky.querySelectorAll('.magic-anchor')].map(el=>[el.dataset.anchor,el]));
 const links=new Map();
 // Angles start at six o'clock. Each connecting line uses its parent's coordinates.
 const angles={
  focus:55,density:0,infusion:0,dispersion:-55,expansion:0,
  adaptation:145,accumulation:215,
  delay:130,construction:180,synthesis:180,understanding:225,inscription:-45,
  intake:215,amplification:200,interference:270,encroachment:270,barrier:90,
  forging:180,siphon:180,multicast:-28,cancellation:0,derivation:130
 };
 mainBranches.forEach(({id},index)=>{angles[id]=360*index/mainBranches.length});
 const map=sky.querySelector('.magic-map');
 const mapStyle=map.style;
 const firstAnchor=map.querySelector('.magic-anchor');
 function drawLink(id,parent,angle,length){
  const link=document.createElement('div');
  link.className='magic-link';
  link.hidden=true;
  link.dataset.link=id;
  link.dataset.from=parent;
  link.setAttribute('aria-hidden','true');
  link.style.left=`calc(var(--${parent}-x) - 1px)`;
  link.style.top=`var(--${parent}-y)`;
  link.style.height=length;
  link.style.rotate=angle;
  map.insertBefore(link,firstAnchor);
  links.get(id).push(link);
 }
 mapStyle.setProperty('--magic-x','50%');
 mapStyle.setProperty('--magic-y','50%');
 for(const {id,requires:[parent]} of branches){
  const angle=angles[id]+'deg';
  let length=parent==='magic'?'var(--branch-length)':'var(--sub-length)';
  if(id==='derivation')length='calc(var(--sub-length) * 1.3)';
  // Match the horizontal spread of 집중 and 분산 so both paths meet below 상쇄.
  if(id==='multicast')length=`calc(var(--sub-length) * sin(${angles.focus}deg) / sin(${-angles.multicast}deg))`;
  const x=`var(--${parent}-x)`;
  const y=`var(--${parent}-y)`;
  mapStyle.setProperty(`--${id}-x`,`calc(${x} - sin(${angle}) * ${length})`);
  mapStyle.setProperty(`--${id}-y`,`calc(${y} + cos(${angle}) * ${length})`);
  const anchor=anchors.get(id).style;
  anchor.left=`var(--${id}-x)`;
  anchor.top=`var(--${id}-y)`;
  // The first prerequisite sets the position. Additional requirements may be unlinked.
  links.set(id,[]);
  drawLink(id,parent,angle,length);
  if(id==='intake')drawLink(id,'accumulation',angles.adaptation+'deg',length);
  if(id==='multicast')drawLink(id,'expansion',-angles.multicast+'deg',length);
  // Both rightward paths start at mirror points 45 degrees above and below manipulation.
  if(id==='encroachment')drawLink(id,'interference','0deg','calc(var(--sub-length) * 2 * cos(45deg))');
 }
 // Moving the map or opening details must not restart or cancel a reveal.
 map.addEventListener('animationend',event=>{
  if(event.animationName==='magic-arrival')event.target.closest('.magic-anchor')?.classList.remove('appearing');
  if(event.animationName==='magic-path')event.target.classList.remove('connecting');
 });
 function syncNodes(animate=false){
  const active=save.build.activeMagicNodes;
  for(const item of magicNodes){
   const anchor=anchors.get(item.id);
   const node=anchor.querySelector('button');
   const available=item.requires.every(id=>active.includes(id));
   const enabled=active.includes(item.id);
   const hidden=!available;
   if(anchor.hidden!==hidden){
    const appearing=animate&&available&&!motion.matches;
    anchor.classList.toggle('appearing',appearing);
    for(const link of links.get(item.id)??[]){
     link.hidden=hidden;
     link.classList.toggle('connecting',appearing);
    }
    anchor.hidden=hidden;
   }
   node.parentElement.classList.toggle('is-active',enabled);
   node.setAttribute('aria-label',enabled?item.name+', 활성화됨':item.name);
   node.setAttribute('aria-expanded',String(selectedNode===item));
  }
  const awakened=save.build.authorityAwakened;
  const ready=!awakened&&canAwakenAuthority(save.build);
  const center=anchors.get('magic');
  center.classList.toggle('authority-ready',ready);
  center.classList.toggle('authority-awake',awakened);
  if(verse){
   clearTimeout(verseTimer);
   verse.hidden=selectedNode?.id!=='magic';
   if(!verse.hidden)verseTimer=setTimeout(alternateVerse,850+Math.random()*2300);
  }
  awaken.hidden=selectedNode?.id!=='magic'||!ready;
  details.inert=!selectedNode;
  if(!selectedNode)return;
  details.querySelector('h3').textContent=selectedNode.name;
  details.querySelector('span').textContent='사고 할당량: '+selectedNode.cost;
  details.querySelector('p').textContent=selectedNode.description;
  const enabled=active.includes(selectedNode.id);
  activate.textContent=enabled?'노드 활성화 취소':'노드 활성화';
  activate.disabled=enabled&&save.build.authorityAwakened&&!toggledNode(selectedNode.id).build.authorityAwakened;
  lock.hidden=!activate.disabled;
  lock.textContent=selectedNode.id==='magic'?'권능을 깨운 마법은 비활성화할 수 없습니다.':
   '취소하면 제1·2위계 합계가 400 미만이 되어 권능을 유지할 수 없습니다.';
 }
 syncNodes();
 activate.addEventListener('click',()=>{
  if(!selectedNode||authorizationLocked(tier)||sky.classList.contains('closing'))return;
  const removing=save.build.activeMagicNodes.includes(selectedNode.id);
  const next=toggledNode(selectedNode.id);
  if(save.build.authorityAwakened&&!next.build.authorityAwakened)return;
  if(!put(playerSaveKey(),next))return;
  commitMagicState(next,removing?selectedNode.id:null);
  refreshBuildingPoints();
  sky.querySelector('.thought-limit-magic').outerHTML=buildingPointsUI('magic');
  const unlocked=removing?[]:branches.filter(node=>anchors.get(node.id).hidden&&
   node.requires.every(id=>next.build.activeMagicNodes.includes(id)));
  // Focus can reveal both density and a distant inscription on the same click.
  const revealing=unlocked.find(node=>node.requires.length>1)??unlocked[0];
  const followPath=revealing&&(revealing.id==='synthesis'||links.get(revealing.id).length>1||
   (revealing.type!=='sub'&&revealing.requires.length>1));
  let origin=selectedNode.type==='sub'&&!followPath?selectedNode.requires[0]:selectedNode.id;
  if(revealing&&revealing.requires.length>1){
   origin={intake:'absorption',multicast:'emission'}[revealing.id]??revealing.requires[0];
  }
  if(revealing){
   selectedNode=null;
   viewport.focus({preventScroll:true});
  }
  syncNodes(true);
  if(revealing)centerMap(true,origin,followPath?revealing.id:origin);
 });
 let ascending=false;
 awaken.addEventListener('click',()=>{
  if(ascending||selectedNode?.id!=='magic'||save.build.authorityAwakened||!canAwakenAuthority(save.build))return;
  stopPan();
  const gate=document.createElement('dialog');
  gate.id='authorityGate';
  gate.setAttribute('aria-labelledby','authorityQuestions');
  gate.setAttribute('aria-describedby','authorityWarning');
  gate.innerHTML=`
   <div class="authority-question">
    <h3 id="authorityQuestions"><span>정말, 그대는 정의할 수 있는가?</span><span>정말, 이해할 수 있는거야?</span></h3>
    <p id="authorityWarning">${obscuredWord(2)} 각성을 확정하면 중앙 마법을 끌 수 없으며, 제1·2위계 합계를 400 미만으로 낮출 수 없습니다.</p>
    <div><button type="button" class="authority-yes">그렇다</button>
    <button type="button" class="authority-no" autofocus>다시 생각한다</button></div>
    <small role="alert"></small>
   </div>
   <div class="authority-seal" aria-hidden="true"><img src="${authority.image}" alt=""></div>`;
  gate.addEventListener('cancel',event=>{if(ascending)event.preventDefault()});
  gate.addEventListener('close',()=>gate.remove(),{once:true});
  gate.querySelector('.authority-no').onclick=()=>gate.close();
  gate.querySelector('.authority-yes').onclick=async()=>{
   if(ascending||!canAwakenAuthority(save.build))return;
   const next=normalizePlayer({...save,build:{...save.build,authorityAwakened:true}});
   if(!next.build.authorityAwakened||!put(playerSaveKey(),next)){
    gate.querySelector('small').textContent='저장하지 못했습니다. 저장 공간을 확인해 주세요.';
    return;
   }
   save=next;
   ascending=true;
   gate.querySelector('.authority-question').inert=true;
   gate.classList.add('ascending');
   const seal=gate.querySelector('.authority-seal');
   await Promise.allSettled(seal.getAnimations().map(a=>a.finished));
   sky.close();
   const old=$('#authorization-authority')?.closest('.authorization-tier');
   if(old)old.outerHTML=authorizationTierUI(authority);
   const heading=$('#authorization-authority');
   heading?.scrollIntoView({block:'center',behavior:'instant'});
   if(!motion.matches)await gate.animate([{opacity:1},{opacity:0}],{duration:720,easing:'ease-in-out',fill:'forwards'}).finished.catch(()=>{});
   gate.close();
   if(heading){
    heading.tabIndex=-1;
    heading.focus({preventScroll:true});
    if(!motion.matches)heading.classList.add('magic-decoding');
   }
  };
  document.body.append(gate);
  gate.showModal();
 });
 viewport.addEventListener('click',event=>{
  const node=event.target.closest('.magic-node');
  if(!node&&!selectedNode)return;
  const item=node&&magicNodes.find(entry=>entry.id===node.dataset.node);
  selectedNode=selectedNode===item?null:item;
  syncNodes();
  if(node)centerMap(true);
 });
 let panFrame=0;
 function stopPan(){
  cancelAnimationFrame(panFrame);
  panFrame=0;
 }
 function centerMap(smooth=false,origin=selectedNode?.id??'magic',end=origin){
  stopPan();
  const anchor=anchors.get(origin);
  const target=anchors.get(end);
  const offset=details.inert?0:details.offsetWidth/2;
  const left=(anchor.offsetLeft+target.offsetLeft-viewport.clientWidth)/2+offset;
  const top=(anchor.offsetTop+target.offsetTop-viewport.clientHeight)/2;
  const x=viewport.scrollLeft,y=viewport.scrollTop;
  const distance=Math.hypot(left-x,top-y);
  if(!smooth||motion.matches||distance<2){
   viewport.scrollTo({left,top,behavior:'instant'});
   return;
  }
  // Bound each step so a late first paint cannot skip most of the pan.
  const duration=Math.min(510,285+distance*.3);
  let elapsed=0,previous;
  function step(now){
   if(previous!==undefined)elapsed+=Math.min(duration / 6,now-previous);
   previous=now;
   const t=Math.min(1,elapsed/duration);
   const progress=t*t*(3-2*t);
   viewport.scrollTo({left:x+(left-x)*progress,top:y+(top-y)*progress,behavior:'instant'});
   panFrame=t<1?requestAnimationFrame(step):0;
  }
  panFrame=requestAnimationFrame(step);
 }
 sky.querySelector('.magic-center').addEventListener('click',()=>{
  selectedNode=null;
  syncNodes();
  centerMap(true);
 });
 async function closeMap(event){
  event.preventDefault();
  if(sky.classList.contains('closing'))return;
  sky.classList.add('closing');
  stopPan();
  if(iris&&!motion.matches){
   iris.effect.updateTiming({fill:"backwards"});
   iris.reverse();
   await Promise.allSettled([iris.finished]);
  }
  sky.close();
 }
 sky.addEventListener('cancel',closeMap);
 sky.querySelector('form').addEventListener('submit',closeMap);
 viewport.addEventListener('wheel',stopPan,{passive:true});
 viewport.addEventListener('keydown',stopPan);
 viewport.addEventListener('pointerdown',event=>{
  stopPan();
  if(event.pointerType!=='mouse'||event.button!==0||event.target.closest('.magic-anchor'))return;
  viewport.setPointerCapture(event.pointerId);
  viewport.classList.add('dragging');
 });
 viewport.addEventListener('pointermove',event=>{
  if(event.pointerType==='mouse'&&viewport.hasPointerCapture(event.pointerId)){
   viewport.scrollBy(-event.movementX,-event.movementY);
  }
 });
 viewport.addEventListener('lostpointercapture',()=>viewport.classList.remove('dragging'));
 const resizeMap=new ResizeObserver(()=>{
  if(!details.inert)centerMap();
 });
 resizeMap.observe(viewport);
 sky.addEventListener('close',()=>{
  clearTimeout(verseTimer);
  stopPan();
  resizeMap.disconnect();
  sky.remove();
  if(!ascending)button?.focus({preventScroll:true});
 },{once:true});
 document.body.append(sky);
 sky.showModal();
 centerMap();
 // Keep the reversible iris, but release its full-screen clip while exploring.
 const iris=motion.matches?null:sky.animate(
  [{clipPath:'circle(0% at center)'},{clipPath:'circle(71% at center)'}],
  {duration:600,easing:'ease-in-out'}
 );
}
function obscuredWord(length){
 return `<b class="authority-noise" role="img" aria-label="판독 불가" style="width:${length}em"></b>`;
}
function authorityVerse(){
 return `<div class="authority-verse" hidden>${obscuredWord(5)}는 이 힘을 <strong style="white-space:nowrap"><b class="authority-word">정의</b>했다</strong></div>`;
}
function authorizationTitle({id,rank,name}){
 const echo=titleEcho({mystic:'ARCANICS',magic:'MAGIC',authority:'Authority'}[id]);
 return `<span class="authorization-rank">${rank}위계</span> <span class="authorization-title">${echo}${name}</span>`;
}
function overloreReady({title,effect}){
 return !!title.trim()&&!!effect.trim();
}
function overloreEditorUI(){
 const {title,effect,defined}=save.build.overlore;
 const content=defined?`<strong>${esc(title)}</strong><p>${esc(effect)}</p>`:`
  <label>명칭<input type="text" data-overlore="title" maxlength="${overloreLimits.title}" value="${esc(title)}"></label>
  <label>묘사<textarea data-overlore="effect" rows="5" maxlength="${overloreLimits.effect}">${esc(effect)}</textarea></label>
  `;
 return `${content}<button type="button" data-action="toggle-overlore" ${overloreReady(save.build.overlore)?'':'disabled'}>${defined?'재정의':'정의'}</button>`;
}
function overloreUI(){
 return `<section class="immortal-details immortal-appearing overlore" aria-labelledby="overlore-title">
  <div class="overlore-aura"><img class="immortal-symbol" src="assets/overlore.webp" alt="" width="108" height="108"></div>
  <h4 id="overlore-title"><span class="immortal-title-echo" aria-hidden="true">${geometricGlyphs('Overlore')}</span>오버로어</h4>
  <p>존재와 신비. 당신이 가진 것을 이용해 불가해한 개념으로 승화시켰다. 당신이 이것을 각성했다는 것은 아르카디아의 인류도 점차 빠르게 이 힘을 알게 된다는 뜻이다.</p>
  <div class="overlore-editor">${overloreEditorUI()}</div>
  </section>`;
}
function authorizationTierUI(tier){
  const {id,image}=tier;
  const noise='<i></i><i></i><i></i>';
  const locked=authorizationLocked(tier);
  const mystic=id==='mystic';
  const magic=id==='magic';
  const unseen=magic&&!locked&&!save.build.magicRevealed;
  const title=locked||unseen
   ?`<span class="authorization-scramble" aria-hidden="true">${noise}</span><span class="authorization-sr-only">판독 불가</span>`
   :authorizationTitle(tier);
  return `
  <section class="authorization-tier${locked?' is-locked':''}${unseen?' awaiting-reveal':''}" aria-labelledby="authorization-${id}">
   ${magic?`<button type="button" class="magic-entry" data-action="open-magic" aria-haspopup="dialog" aria-label="${locked||unseen?'2위계 열기':'2위계 마법 열기'}" ${locked?'disabled':''}></button>`:''}
   <div class="authorization-emblem" aria-hidden="true">
    ${locked?'':'<div class="authorization-halo"><i></i></div>'}
    <img src="${image}" alt="" width="128" height="128" decoding="async">
    ${locked?`<span class="authorization-scramble authorization-emblem-noise">${noise}</span>`:''}
   </div>
   <h3 id="authorization-${id}">${title}</h3>
   ${id==='authority'&&!locked?overloreUI():''}
   ${mystic?(save.build.mysticProposal.trim()?mysticProposalRecordUI():mysticProposalUI()):''}
  </section>`;
}
function authorizationEditorUI(){
 return `<div class="authorization-tiers">${authorizationTiers.map(authorizationTierUI).join('')}</div>`;
}
const monadArt={
 'futurist-nostalgia':`
  <path d="M18 4h12l3 4-6 6h-6l-6-6zM16 8h16M21 14v4m6-4v4M18 18h12v3H18z"/>
  <path d="M20 21C8 24 6 33 12 41l4 3h16l4-3c6-8 4-17-8-20Z"/>
  <path fill="currentColor" opacity=".35" d="M13 32q5-3 11 0t11 0q0 6-5 9H18q-5-3-5-9Z"/>
  <path d="M14 30q1-3 5-4m5 2q0 6 5 6-5 0-5 6 0-6-5-6 5 0 5-6Z" fill="currentColor"/>
  <path d="M37 12v8m-4-4h8M7 21v4m-2-2h4"/>`,
 'unreceivable-offering':`
  <path d="M4 14 24 5l20 9v21L24 45 4 35ZM4 14l20 10 20-10M24 24v21"/>
  <path fill="currentColor" opacity=".2" d="M24 24v21l20-10V14Z"/>
  <path d="M12 39l-2-22L31 8m-15 33-3-22 22-9M11 11l21 9 3 19M16 9l19 9-4 23M4 23l20 13 20-13M4 27l20 5 20-4M4 30l20 9 20-14" stroke-width="1.5"/>
  <path d="M23 14C7 10 14-4 23 14c11-18 15-3 0 0l-7 2m7-2 7 1" fill="none"/>`,
 'indefinite-time':`
  <g transform="rotate(-12 22 22)">
   <path d="M8 4h28v3H8zM8 38h28v3H8zM11 7c0 12 9 11 9 15s-9 3-9 16m22-31c0 12-9 11-9 15 0 3 6 4 8 10l-4 1 5 3v2"/>
   <path fill="currentColor" stroke="none" d="M14 12h16c-2 5-6 5-8 10-2-5-6-5-8-10Zm0 24 8-6 8 6Z"/>
   <path d="M22 22v6" stroke-dasharray="1 3"/>
  </g>
  <path d="M34 31q6 2 6 10" stroke-dasharray="1 3"/>
  <path d="m36 45 4-2 5 2Z" fill="currentColor"/>`,
 'unknown-prophecy':`
  <rect x="4" y="10" width="40" height="28" rx="2"/>
  <path d="M5 12 22 26Q24 28 26 26L43 12" fill="currentColor" fill-opacity=".15"/>
  <path d="M5 37 19 24m10 0 14 13"/>`,
 'passing-obituary':`
  <rect x="10" y="3" width="28" height="42" rx="1"/>
  <path d="M11 5 24 15 37 5M11 43l9-7m8 0 9 7M10 21h28m-28 3h28"/>
  <path d="M10 3h11L10 14Z" fill="currentColor"/>
  <path d="M24 24C13 10 35 10 24 24L18 34l4-1 2 3 1-7 4 5 2-2-7-8Z" fill="currentColor" stroke-width="1.2"/>`,
 'spear-butterfly':`
  <path d="M24 18 17 34l5 6h4l5-6Z M24 19v20M21 41h6m-5 1v4m4-4v4"/>
  <path d="M24 21v18l-6-5Z" fill="currentColor" opacity=".45"/>
  <path d="M24 10v8m0-8q0-5-4-7m4 7q0-5 4-7"/>
  ${['','translate(48 0) scale(-1 1)'].map(transform=>`<g transform="${transform}" stroke-width="1.5">
   <path d="M23 16C18 6 4 1 4 5Q5 16 12 17C5 20 11 29 16 25Q20 23 23 16Z" fill="currentColor" fill-opacity=".2"/>
   <path d="M12 17 22 16 11 10M21 17l-6 4"/>
   <circle cx="9" cy="9" r="1.4" fill="currentColor"/><circle cx="14" cy="22" r="1.6"/>
  </g>`).join('')}`,
 'bare-cradle':`
  <ellipse cx="24" cy="14" rx="21" ry="6"/>
  <path d="M3 14Q5 34 24 34T45 14M16 33l-3 6m19-6 3 6M5 35q19 14 38 0"/>
  <g stroke-width="1.4">
   <path d="M5 21q19 8 38 0M8 26q16 7 32 0M10 19q1 7 7 14m0-13 4 13m3-13v14m7-14-4 13m11-14q-1 7-7 14"/>
   <path d="M6 16q18-8 36 0" opacity=".55"/>
  </g>`,
 'gifted-tickets':`
  <g transform="rotate(-13 24 24)">
   <path d="M5 31v4h38v-4M7 36v3h34v-3"/>
   <path d="M4 10h40v7a4 4 0 0 0 0 8v6H4v-6a4 4 0 0 0 0-8Z" fill="currentColor" fill-opacity=".1"/>
   <path d="M33 11v19" stroke-dasharray="2 3"/>
   <rect x="14" y="14" width="12" height="11" rx="3"/>
   <path d="M14 20h12m-6-6v6m-3 5-3 3m9-3 3 3m11-13v11"/>
  </g>`,
 'sinners-garden':`
  <path d="M21 10V4h6v6m0 15v19h-6V25M5 10h31l9 8-9 7H5l3-7Z"/>
  <path d="M14 15h19m-17 5h11" opacity=".55"/>
  <path d="M12 44c0-13 24-6 18-16C26 21 44 16 37 5M19 31C7 30 15 13 4 6"/>
  <path d="m14 37-6-2 5 6m10-7-4-5 1 6m10-3 6-5-6 1m4-9 7 1-5-4m2-5-6-5 6 2M12 23l-7 6 7-2m-2-14 4-7-1 8" fill="currentColor" stroke-width="1"/>`,
 'empty-parfait':`
  <ellipse cx="24" cy="7" rx="17" ry="4"/>
  <path d="M7 7c7 6 4 19 14 22h6c10-3 7-16 14-22M21 29q4 9-5 11c-12 5 28 5 16 0q-9-2-5-11M21 32h6"/>
  <path d="M15 13q2 10 6 13m-1-12 3 11m9-11-4 11" stroke-width="1.3" opacity=".75"/>
  <path d="M39 20v7m-3-3.5h6M9 27v4m-2-2h4" stroke-width="1.5"/>`,
 'frozen-notebooks':`
  <path d="M13 37 3 13l17-7 2 5M12 32 9 7l19-3 1 7M7 15l3 8"/>
  <g transform="rotate(12 27 26)">
   <rect x="15" y="11" width="24" height="31" rx="2" fill="currentColor" fill-opacity=".09"/>
   <path d="M19 11v31m-6-26h4m-4 6h4m-4 6h4m-4 6h4m-4 5h4"/>
   <path d="M29 17v18m-7-13 14 8m0-8-14 8m4-12 3 3 3-3m-6 16 3-3 3 3M22 26l3-2-1-4m10 12-1-4 3-2" stroke-width="1.4"/>
  </g>
  <path d="M5 23C0 42 42 43 44 26M37 4v6m-3-3h6M7 36l2 8 2-6"/>`,
 'salty-record':`
  <rect x="4" y="8" width="39" height="25" rx="3"/>
  <rect x="9" y="14" width="29" height="10" rx="5"/>
  <circle cx="15" cy="19" r="2.4"/><circle cx="32" cy="19" r="2.4"/>
  <path d="M20 19h7M12 33l3-5h17l3 5M14 33C2 46 32 48 24 38c-4-4-8 8 12 5q9-2 8-8"/>
  <path d="M6 9 9 2l6 3-2 7Zm10-1 4-4 3 4-4 4Zm21 21 6-4 3 6-6 4Z" fill="currentColor" fill-opacity=".65" stroke-width="1.3"/>`,
 'possible-paradise':`
  <ellipse cx="17" cy="10" rx="13" ry="6"/>
  <ellipse cx="17" cy="10" rx="6" ry="2.5"/>
  <path d="M4 10v24c0 8 19 8 26 8q10 0 14-4V14c-8 5-16 2-27 2M30 10v6"/>
  <path d="M5 15q3 5 17 5t21-1M5 31q3 6 17 6t21-3" stroke-dasharray="2 3" stroke-width="2.3"/>
  <path d="M7 21q3 3 10 3v9q-7 0-10-3Zm14 3h10v9H21Zm14 0 6-1v8l-6 2Z" fill="currentColor" fill-opacity=".18" stroke-width="1.3"/>`,
 'stopped-doomsday-clock':`
  <path d="M7 38V22a17 17 0 0 1 34 0v16M4 38h40v5H4z" fill="currentColor" fill-opacity=".1"/>
  <circle cx="24" cy="22" r="13"/>
  <path d="M24 10v2m12 10h-2m-10 12v-2m-12-10h2M24 14v8l-4-5"/>
  <circle cx="24" cy="22" r="1.4" fill="currentColor"/>
  <path d="M7 34h4m26 0h4M19 5V3h10v2"/>`,
 'banishment-broom':`
  <path d="M23 21 39 3q3-2 4 2L26 24M21 19l8 7-3 3-8-7Z"/>
  <path d="M19 23C12 22 10 32 3 33Q8 42 21 44C20 38 30 34 25 28Z" fill="currentColor" fill-opacity=".18"/>
  <path d="M8 38q6-2 8-7m-3 10q5-4 7-9"/>
  <path d="M36 28q0 7 7 7-7 0-7 8 0-8-7-8 7 0 7-7ZM12 6q0 6 5 6-5 0-5 6 0-6-5-6 5 0 5-6Z" fill="currentColor" stroke-width="1"/>
  <path d="M43 22v5m-2.5-2.5h5"/>`
};
function monadIcon(id){
 return `<svg class="monad-icon" viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round">${monadArt[id]||'<path d="M24 5Q24 24 43 24Q24 24 24 43Q24 24 5 24Q24 24 24 5Z"/>'}</svg>`;
}
function monadEditorUI(){
 return `<section class="monad-editor" aria-labelledby="monad-title">
  <h3 id="monad-title" class="authorization-title">${titleEcho('Monad')}모나드</h3>
  <p>이야기를 구성하는 최소 단위의 '흔적'들.<br>당신과 공명할 수 있는 듯 하다.</p>
  <div class="monad-shelf">
   <div class="monad-count" role="status"></div>
   <div class="monad-price">모나드 1개당 사고 소모량 ${MONAD_COST}</div>
   <div class="monad-track" role="group" aria-label="선택한 모나드"></div>
  </div>
  <div class="monad-list">${monadDefinitions.map(({id,name,lore,effect})=>`
   <button type="button" class="monad-card monad-choice" data-action="toggle-monad" data-id="${id}" aria-label="${esc(name)}" aria-describedby="monad-${id}">
    ${monadIcon(id)}
    <span class="monad-name">${esc(name)}</span>
    <span class="monad-state"></span>
    <span class="monad-description" id="monad-${id}"><span>${esc(lore)}</span> <span class="monad-effect">${esc(effect)}</span></span>
   </button>`).join('')}</div>
 </section>`;
}
function syncMonads(changed){
 const {monads,earnedMonads}=save.build;
 const editor=$('.monad-editor');
 const track=editor.querySelector('.monad-track');
 const previous=track.scrollLeft;
 const focused=track.contains(document.activeElement);
 editor.querySelector('.monad-count').textContent=`선택한 모나드 ${monads.length}개`+(earnedMonads.length?` · 추가 습득 ${earnedMonads.length}`:'');
 const names=new Map(monadDefinitions.map(m=>[m.id,esc(m.name)]));
 const cardTitle=id=>`${monadIcon(id)}<strong>${names.get(id)}</strong>`;
 track.innerHTML=[
  ...monads.map(id=>`<button class="monad-pick" type="button" data-action="toggle-monad" data-id="${id}" aria-label="${names.get(id)} 선택 해제">${cardTitle(id)}<span aria-hidden="true">×</span></button>`),
  ...earnedMonads.map(id=>`<div class="monad-pick" data-id="${id}">${cardTitle(id)}<small>추가 습득</small></div>`)
 ].join('')||'<small>아래에서 모나드를 선택하세요.</small>';
 track.scrollLeft=previous;
 if(monads.includes(changed)){
  const card=track.children[monads.indexOf(changed)];
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  track.scrollTo({left:card.offsetLeft+card.offsetWidth-track.clientWidth,behavior:reduce?'instant':'smooth'});
  if(!reduce)card.animate([
   {transform:'translateY(95%)',opacity:0},
   {transform:'translateY(0)',opacity:1}
  ],{duration:480,easing:'cubic-bezier(.2,.75,.25,1)'});
 }else if(focused){
  (track.querySelector('button')||editor.querySelector('.monad-choice')).focus({preventScroll:true});
 }
 for(const button of editor.querySelectorAll('.monad-choice')){
  const id=button.dataset.id,earned=earnedMonads.includes(id),selected=monads.includes(id);
  button.disabled=earned;
  button.setAttribute('aria-pressed',String(selected||earned));
  button.querySelector('.monad-state').textContent=earned?'추가 습득':selected?'✓':'';
 }
}
function customizationPopup(id,revealImmortal=false){const category=customCategories.find(item=>item.id===id);if(!category)return;const content={profile:profileEditorUI,race:()=>raceEditorUI(revealImmortal),identity:identityEditorUI,authorization:authorizationEditorUI,privilege:monadEditorUI};modal(`<div class="custom-popup-heading"><div><span class="custom-popup-english" role="img" aria-label="${category.english}">${geometricGlyphs(category.english).replace('<svg ','<svg preserveAspectRatio="xMinYMid" ')}</span><h2>${category.name}</h2></div><button type="button" class="quiet" data-action="close" aria-label="${category.name} 선택 창 닫기">✕</button></div><div class="custom-popup-options">${content[id]?.()??'<p>세부 항목은 아직 준비되지 않았습니다.</p>'}</div>${buildingPointsUI('popup')}`);if(id==='privilege')syncMonads();$('#modal').classList.add('customization-dialog');$('#modal').setAttribute('aria-label',category.name+' 선택')}
function customizationUI(){return `<article class="customization-hub"><div class="cutscene-top"><span>SHAPE / SOLIPISIS</span></div><div class="customization-heading"><p class="cutscene-speaker">${displayText(save.build.name)}</p><h1>커스터마이징</h1></div><div class="custom-category-grid" role="group" aria-label="커스터마이징 종류">${customCategories.map(item=>`<button type="button" class="custom-category ${item.id==='profile'?'custom-profile-wide':''}" data-action="custom-section" data-id="${item.id}" aria-haspopup="dialog" aria-controls="modal"><span class="custom-category-mark" aria-hidden="true">◇</span><strong>${item.name}</strong><span class="custom-category-english" role="img" aria-label="${item.english}">${geometricGlyphs(item.english)}</span></button>`).join('')}</div><div class="customization-footer"><button class="quiet" data-action="build-back">← 이전 장면</button><button class="primary" data-action="build-next">형성 개시 <span aria-hidden="true">→</span></button></div></article>`}
const postFormationScenes=[
 {id:'after-formation',response:'nod',subtitle:'미래와의 작별',
  number:'07',image:'cutscene-name-8b0527f716.jpg',height:721,alt:'지하철 안에서 눈을 감고 미소 짓는 미래',
  title:'형성 완료',body:`다행이다!

[오빠/언니]가 이제 잘 보여!
앞으로는 확신이 안 든다고 그냥 눈만 감고 있지 마!`,
  action:'formation-nod',label:'마냥 끄덕인다'
 },
 {id:'farewell',response:'cover-eyes',subtitle:'미래와의 작별',
  number:'08',image:'cutscene-farewell.jpg',height:720,alt:'검은 코트를 입은 사람의 손을 잡고 유리창 너머로 손을 흔드는 미래',
  title:'그럼 이제 가볼게!',body:`'미래'는 방금 막 반겨주러 온 듯한 검은 코트를 입은 자의 손을 잡고 내렸다.

"빠빠이!"

내리는 순간... 유리창 너머에서 빛이 쏟아져왔다.`,
  action:'cover-eyes',label:'눈을 가린다'
 },
 {id:'subway',response:'exit-train',subtitle:'관리청을 향하여',
  number:'09',title:'전철...?',body:`빛이 사라지자 평범한 바깥 풍경이 펼쳐진다.
흐린 눈을 뜨는 내 귀에 무언가 들려온다.

'다음 역은 신관청역, 신관청역입니다. 내리실 문은...'

떠오르는 기억...
나는 '신비술사 관리청'으로 향해야 했다.
일과 관련있는 이유였을 것이다.`,
  action:'exit-train',label:'열리는 문으로.'
 },
 {id:'agency-entrance',response:'enter-agency',subtitle:'관리청을 향하여',
  number:'10',title:'관리청',body:`역의 출구로 나와 걷자 눈에 띄던 건물로 향했다.
'관리청'이라는 건물이 이렇게나 높을 필요가 있을까?

'신비'라는 단어는 도대체 뭐길래 이리도 많이 떠오르는지 모르겠다.

입구로 들어가면 해결되리라고 생각하며...`,
  action:'enter-agency',label:'문으로 들어간다'
 }
];
function currentPostScene(choices){
 return postFormationScenes.find(scene=>choices?.[scene.id]!==scene.response)??postFormationScenes.at(-1);
}
function showPostFormation(show,action){
 if(busy||!save.build.completed)return;
 const cutscene={...save.build.cutscene,scene:show?'after-formation':'review'};
 const scene=currentPostScene(cutscene.choices);
 if(action){
  if(!inPostFormation()||action!==scene.action||cutscene.choices?.[scene.id]===scene.response)return;
  cutscene.choices={...cutscene.choices,[scene.id]:scene.response};
 }
 const next={...save,build:{...save.build,cutscene}};
 if(!put(playerSaveKey(),next))return;
 save=next;render();
 if(!action||currentPostScene(cutscene.choices)!==scene)window.scrollTo(0,0);
}
function inPostFormation(){
 return save.build.completed&&save.build.cutscene.scene==='after-formation';
}
function postFormationUI(){
 const {choices}=save.build.cutscene;
 const scene=currentPostScene(choices);
 const selected=choices?.[scene.id]===scene.response;
 return `<article class="build-cutscene ${scene.image?'has-art':''}" aria-label="${scene.subtitle}">
  <div class="cutscene-top"><span>SHAPE / ${scene.number}</span></div>
  ${scene.image?`<figure class="cutscene-art"><img src="assets/${scene.image}" width="1280" height="${scene.height}" alt="${scene.alt}"></figure>`:''}
  <div class="cutscene-body"><p class="cutscene-speaker">${scene.subtitle}</p>
   <h1 tabindex="-1">${scene.title}</h1>
   <p class="cutscene-prose">${displayText(scene.body)}</p>
   <div class="narrative-options"><button class="choice narrative-choice ${selected?'selected':''}" data-action="${scene.action}" aria-pressed="${selected}" ${selected?'disabled':''}><strong>${scene.label}</strong><span class="arrow" aria-hidden="true">${selected?'✓':'↗'}</span></button></div>
  </div>
  <div class="cutscene-bottom"><div class="cutscene-buttons"><button class="quiet" data-action="view-profile">← 인적 정보 보기</button></div></div>
 </article>`;
}
function buildingUI(){
 if(inPostFormation())return postFormationUI();
 if(save.build.completed)return `<div class="tab-heading"><span class="eyebrow">PERSONNEL FILE</span><h1>수사관의 인적 정보</h1>${playStartUI()}</div>${formationSummary()}<p class="thought-limit-archived">${thoughtUsageLabel}: ${save.build.thoughtLimit}/${thoughtMaximumUI()}</p><div class="profile-actions"><button data-action="build-reopen">인적 정보 다시 작성</button><button class="primary" data-action="continue-dialogue">대화 이어가기 →</button></div>`;
 const {stages,index,stage}=buildingPosition(project,save.build),icon=investigatorTabs.find(tab=>tab.id==='building').icon;
 if(stage.type==='customization')return customizationUI();
 let controls='';
 if(stage.type==='identity')controls=`<form id="buildNameForm" class="name-entry-form" autocomplete="off" novalidate><label class="field cutscene-field">이름<input id="buildName" name="investigatorName" type="text" maxlength="100" value="${esc(save.build.name)}" placeholder="떠오르는 이름을 적어 주세요" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" required aria-describedby="nameEntryHint"></label><p class="name-entry-hint" id="nameEntryHint">이름을 입력한 뒤 버튼을 눌러 진행하세요.</p><div class="name-entry-actions"><button type="button" class="primary name-speak-button" data-action="speak-name">이름을 말한다 <span aria-hidden="true">→</span></button></div></form>`;
 if(stage.type==='gender')controls=`<div class="gender-options" role="group" aria-label="성별 선택">${stage.choices.map(choice=>`<button type="button" class="choice gender-choice ${choice.image?'has-image':''} ${save.build.gender===choice.value?'selected':''}" data-action="choose-gender" data-id="${esc(choice.value)}" aria-pressed="${save.build.gender===choice.value?'true':'false'}">${choice.image?`<span class="gender-choice-art" aria-hidden="true"><img src="${esc(choice.image)}" alt="" width="832" height="832" decoding="async" draggable="false"></span>`:''}<span class="gender-choice-copy"><span class="gender-choice-heading"><strong>${displayText(choice.label)}</strong><span class="arrow" aria-hidden="true">↗</span></span>${choice.description?`<small class="gender-choice-description">${displayText(choice.description)}</small>`:''}</span></button>`).join('')}</div>`;
 if(stage.type==='branch')controls=`<div class="narrative-options" role="group" aria-label="반응 선택">${stage.choices.map(choice=>`<button type="button" class="choice narrative-choice ${save.build.cutscene.choices?.[stage.id]===choice.id?'selected':''}" data-action="choose-building-scene" data-id="${esc(choice.id)}" aria-pressed="${save.build.cutscene.choices?.[stage.id]===choice.id?'true':'false'}"><strong>${displayText(choice.label)}</strong><span class="arrow" aria-hidden="true">↗</span></button>`).join('')}</div>`;
 if(stage.type==='stat'){const stat=stage.stat,value=save.build.stats[stat.id]??stat.initial;controls=`<label class="field cutscene-field">${displayText(stat.name)}<input id="cutsceneStat" type="number" step="any" data-stat="${esc(stat.id)}" min="${stat.min}" max="${stat.max}" value="${esc(value)}"></label><p class="hint">설정 범위 ${stat.min} ~ ${stat.max}</p>`}
 if(stage.type==='review')return `<article class="formation-review">
  <div class="cutscene-top"><span>SHAPE / REVIEW</span></div>
  <h1 tabindex="-1">${displayText(stage.title)}</h1>
  ${formationSummary()}
  <div class="cutscene-buttons"><button class="quiet" data-action="build-back">← 이전 장면</button><button class="primary" data-action="build-complete">이 기록으로 확정한다 <span aria-hidden="true">→</span></button></div>
 </article>`;
 const advanceButton=['identity','gender','branch'].includes(stage.type)?'':`<button class="primary" data-action="build-next">${displayText(stage.nextLabel||(stage.type==='opening'?'비와 함께 사라진다':stage.type==='identity'?'이 이름으로 기록한다':'다음 장면'))} <span aria-hidden="true">→</span></button>`;
 return `<article class="build-cutscene ${stage.image?'has-art':''}" aria-label="인적 정보 컷씬"><div class="cutscene-top"><span>SHAPE / SOLIPISIS</span></div>${stage.image?`<figure class="cutscene-art"><img src="${esc(stage.image)}" alt="${displayText(stage.imageAlt||stage.title)}" width="1280" height="720" decoding="async" fetchpriority="high"></figure>`:`<div class="cutscene-visual" aria-hidden="true"><img src="${icon}" alt=""><span class="cutscene-vertical">THE INVESTIGATOR</span></div>`}<div class="cutscene-body"><p class="cutscene-speaker">인적 정보 기록</p><h1 tabindex="-1">${displayText(stage.title)}</h1><p class="cutscene-prose">${cutsceneProse(stage)}</p>${controls}</div><div class="cutscene-bottom"><div class="cutscene-progress" role="progressbar" aria-label="프로필 작성 진행" aria-valuemin="0" aria-valuemax="${stages.length-1}" aria-valuenow="${index}"><span style="width:${100*index/(stages.length-1)}%"></span></div><div class="cutscene-buttons"><button class="quiet" data-action="build-back" ${index===0?'disabled':''}>← 이전 장면</button>${advanceButton}</div></div></article>`}

