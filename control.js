'use strict';
const $=q=>document.querySelector(q),esc=s=>String(s??'').replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[c]));
const paths={home:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',group:'M16 21v-2a5 5 0 00-5-5H7a5 5 0 00-5 5v2 M13 7a4 4 0 11-8 0 4 4 0 018 0 M17 4q6 3 0 7 M18 14q5 1 4 7',log:'M3 12a9 9 0 109-9q-5 0-8 5L3 9M3 4v5h5M12 7v5l3 2',gear:'M4 6h7m4 0h5M4 12h2m4 0h10M4 18h10m4 0h2M11 4v4h4V4zM6 10v4h4v-4zM14 16v4h4v-4z',sun:'M17 12a5 5 0 11-10 0 5 5 0 0110 0 M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',moon:'M20 14A9 9 0 1110 3a8 8 0 0010 11Z',sync:'M20 11a8 8 0 00-14-5L3 9m0-5v5h5m-4 4a8 8 0 0014 5l3-3m0 5v-5h-5',next:'M9 5l7 7-7 7',play:'M6 4v16l13-8z',pause:'M7 5v14M17 5v14',check:'M4 12l5 5L20 6',radar:'M21 10a9 9 0 11-7-7M17 11a5 5 0 11-5-4M12 12l9-9',write:'M4 20l5-1L21 7l-4-4L5 15zM14 6l4 4',photo:'M3 4h18v16H3zM3 17l6-6 5 5 3-3 4 4M16 8h1v1h-1z',send:'M3 10l18-7-7 18-3-8zM11 13L21 3',bolt:'M14 2L4 14h7l-1 8 10-12h-7z',x:'M5 5l14 14M19 5L5 19',edit:'M4 4h10M4 10h8M4 16h4M11 20l4-1 7-7-3-3-7 7z'};
const icon=(k,s=19)=>'<svg width="'+s+'" height="'+s+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[k]+'"/></svg>';
function land(){
let lines='',stars='';
for(let j=0;j<3;j++)for(let i=0;i<27;i++){
 let pts=[];for(let x=0;x<=900;x+=5){
 const y=147+47*j+i*3.6+Math.sin(x/89+j*2+i*.024)*34+Math.cos(x/53+j*.78+i*.017)*13-Math.exp(-(((x-710+i*1.3)/100)**2))*45;
 pts.push(x+','+y.toFixed(1))}
 lines+='<path d="M'+pts.join(' ')+'V400H0Z" fill="'+['#203f3c','#173534','#132c2c'][j]+'" stroke="'+['#91c894','#6dc99d','#56ab91'][j]+'" stroke-opacity="'+(.64-i*.016)+'" stroke-width=".75"/>'}
for(let i=0;i<75;i++)stars+='<circle fill="#c6ffdb" opacity=".55" cx="'+(i*379%900)+'" cy="'+(i*i*23%158)+'" r="'+(.4+i%3*.38)+'"/>';
return '<svg class="land" aria-hidden="true" viewBox="0 0 900 310" preserveAspectRatio="xMaxYMid slice"><defs><radialGradient id="glow"><stop stop-color="#acd993" stop-opacity=".44"/><stop offset="1" stop-color="#467665" stop-opacity="0"/></radialGradient><linearGradient id="sun" x2="0" y2="1"><stop stop-color="#d5ff9b"/><stop offset="1" stop-color="#89daa5"/></linearGradient></defs><circle cx="664" cy="111" r="290" fill="url(#glow)"/>'+stars+'<g stroke="#c9f1bf" stroke-opacity=".23" fill="none"><circle cx="664" cy="111" r="93"/><circle cx="664" cy="111" r="142"/><circle cx="664" cy="111" r="202"/><path d="M318 111H890M664 0V230" stroke-dasharray="4 7"/></g><circle cx="664" cy="111" r="59" fill="url(#sun)"/><circle cx="571" cy="111" r="4" fill="#dcff9c"/>'+lines+'</svg>'}
const titles=['Обзор','Сообщества','Материалы','Журнал','Настройки'],keys=['home','group','photo','log','gear'],steps=['Проверка','Радар ВК','Тексты','Фотографии','Публикации'],syms=['check','radar','write','photo','send'],colors=['#83c6fa','#ba94fb','#e7ac63','#69c9b4','#ef898a','#7f9ef1'];
const rowIcon=(k,i)=>'<span class="ic" style="color:'+colors[i%6]+'">'+icon(k)+'</span>';
let view=0,live=false,busy=false,token='',epoch=0,expire,readSeq=0,mat=null,config={},restoring=false,authPending=false,expiresAt=0;
const SESSION_KEY='vujisGoogleSession.v1';
try{const savedView=Number(sessionStorage.getItem('vujisView'));if(Number.isInteger(savedView)&&savedView>=0&&savedView<titles.length)view=savedView}catch{}
try{config=JSON.parse(localStorage.vujisConfig||'{}');document.body.classList.toggle('light',localStorage.vujisTheme==='light')}catch{}
function example(){return {system:'Пауза',cmd:'По плану',contact:'Пример',stamp:'',groups:['Дом и уют','Автомобили','Мастерская','Путешествия','Городские прогулки','Спорт'].map((name,i)=>['demo'+i,name,'',i===4?'Пауза':'Проверка','19:00','Демо']),logs:steps.map((s,i)=>[s,['Готово','Готово','Готово','Проверить','Ожидание'][i],['09:00','09:10','09:20','09:30','10:00'][i],['Настройки проверены','Найдено 8 источников','Подготовлено 3 текста','Кадр ожидает проверки','Нет одобренных заданий'][i]])}}
let db=example();
const pill=s=>'<span class="pill '+(s==='Готово'||s==='Работа'?'':s==='Ошибка'?'bad':/Провер|Пауза/.test(s)?'warn':'grey')+'">'+esc(s)+'</span>';
const btn=(a,t,c='',k='')=>'<button class="'+c+'" data-a="'+a+'">'+(k?icon(k,17):'')+esc(t)+'</button>';
const note=t=>'<div class="note">'+esc(t)+'</div>';
const info=s=>{$('#alert').textContent=s};
const msk=()=>new Date().toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit',timeZone:'Europe/Moscow'})+' МСК';
function delay(){let m=/^(\d\d)\.(\d\d)\.(\d{4}) (\d\d):(\d\d)/.exec(db.stamp);return m?(Date.now()-Date.UTC(+m[3],+m[2]-1,+m[1],+m[4]-3,+m[5]))/60000:Infinity}
function group(g,i,card=false){const content='<div class="grow"><strong>'+esc(g[1])+'</strong><small>'+esc(g[4])+' МСК · '+esc(g[2]||'Нет ID')+'</small></div>';
return card?'<div class="card"><div class="line">'+rowIcon('group',i)+pill(g[3])+'</div>'+content+btn('g'+i,'Изменить','','edit')+'</div>':'<button class="row" data-a="g'+i+'">'+rowIcon('group',i)+content+pill(g[3])+'</button>'}
const log=(r,i)=>'<div class="row">'+rowIcon(syms[i],i)+'<div class="grow"><strong>'+esc(r[0])+'</strong><small>'+esc(r[2])+' · '+esc(r[3])+'</small></div>'+pill(r[1])+'</div>';

function draw(){
$('#nav').innerHTML=titles.map((t,i)=>btn('n'+i,t,i===view?'sel':'',keys[i])).join('');
$('#login').textContent=restoring?'Восстанавливаю…':authPending?'Вход в Google…':(live||token)?'Выйти':'Подключить Google';$('#login').disabled=restoring||authPending;$('#theme').innerHTML=icon(document.body.classList.contains('light')?'moon':'sun');
$('#mode').innerHTML=restoring?'Восстановление сеанса Google':token&&!live?'Данные Google недоступны':live?'Центр управления':'<b>Деморежим</b> · Пример данных';$('#heading').textContent=view?titles[view]:'Обзор системы';
$('#foot').textContent=live?'Последний опрос · '+(db.stamp||'нет данных'):'Изменения только в демо';
let paused=db.system==='Пауза',late=live&&(delay()>25||delay() < -2),groups=db.groups,logs=db.logs;
const head=(t,i)=>'<div class="line sectionHead"><h2>'+t+'</h2>'+btn('n'+i,'Все','bare','next')+'</div>';
let html='';
if(restoring&&!live||token&&!live){
 $('#view').innerHTML='<section class="prose"><h2>Подключение Google</h2><p>'+ (restoring?'Загружаю рабочие данные…':'Данные ещё не получены. Нажмите «Обновить».')+'</p></section>';$('#refresh').disabled=restoring||busy;return;
}
if(!view){
html='<div class="hero">'+pill(paused?'Пауза':late?'Нет свежих данных':'По расписанию')+'<h2>'+(paused?'Система на паузе':late?'Проверьте связь':'Расписание включено')+'</h2><p>'+esc(live?(db.contact+' · '+db.stamp+(late?' · Ответ устарел или отсутствует':'')):'Попробуйте управление на примере. Для работы со своими сообществами подключите Google.')+'</p><div class="actions">'+btn('system',paused?'Возобновить':'На паузу','primary',paused?'play':'pause')+btn('cmd','Запустить этап','alt','bolt')+'</div>'+land()+'</div>';
html+='<div class="metrics">'+[['Сообществ',groups.length,'group'],['В работе',groups.filter(g=>g[3]==='Работа').length,'play'],['Без ID',groups.filter(g=>!g[2]).length,'edit'],['Ошибок',logs.filter(r=>r[1]==='Ошибка').length,'log']].map(([t,n,k])=>'<article><div class="line">'+t+icon(k)+'</div><b>'+n+'</b></article>').join('')+'</div><div class="cols"><section>'+head('Сообщества',1)+groups.map((g,i)=>group(g,i)).join('')+'</section><section>'+head('Последние результаты',3)+logs.map(log).join('')+'</section></div>'
}else if(view===1)html='<div class="line"><p class="muted">Режим, ID и время публикации</p>'+btn('add','Добавить','primary')+'</div><div class="cards">'+groups.map((g,i)=>group(g,i,true)).join('')+'</div>'+note('Для нового персонажа потребуется паспорт и эталон. Диспетчер 22.2 поддерживает шесть исходных профилей.');
else if(view===2)html=radarFeed()+materials();
else if(view===3)html='<section>'+headLog()+logs.map(log).join('')+'</section>'+note('Показан последний результат каждого этапа. Команда следующего цикла — '+db.cmd+'. Опрос каждые 10 минут при включённом диспетчере.');
else html='<section class="prose"><h2>Подключение</h2><p>'+(live?'Доступ к таблице подтверждён.':'Сейчас показан пример. Рабочие данные доступны после входа в Google.')+'</p><div class="actions">'+btn('config','Настроить Google','primary')+btn('sheet','Открыть таблицу')+btn('forget','Сбросить настройки')+'</div><details open><summary>Первое подключение</summary><p>В проекте Google Cloud включите Google Sheets API. Создайте OAuth-клиент типа «Веб-приложение». В разрешённые источники JavaScript добавьте '+esc(location.origin)+'. Если приложение в тестовом режиме, добавьте свой адрес в тестовые пользователи.</p><a href="https://console.cloud.google.com/auth/clients" target="_blank" rel="noopener">Google Cloud → Клиенты</a><p>Нужны только публичный Client ID и ссылка на вашу таблицу. Настройки сохраняются в этом браузере. Краткоживущий токен сохраняется только в сеансе этой вкладки при обновлении страницы. После истечения срока или выхода потребуется подключение Google. Не используйте на общедоступном устройстве.</p></details><details><summary>Как работает управление</summary><p>Команды записываются в лист «Центр» для диспетчера 22.2. Пауза влияет на новые задачи. Отложенные записи в ВК остаются. Для отправки нужны работающий ноутбук, режим «Работа», одобренные материалы и локальный LIVE.</p></details></section>';
$('#view').innerHTML=html;$('#refresh').disabled=busy||restoring
}
function headLog(){return '<div class="line sectionHead"><h2>Этапы · МСК</h2>'+btn('cmd','Команда','','bolt')+'</div>'}
function radarFeed(){
 if(!live)return '<section class="prose"><h2>Радар ВК</h2><p>'+ (restoring?'Восстанавливаю сеанс Google…':'Подключите Google, чтобы получать отчёты автоматически.')+'</p></section>';
 if(!db.radar?.length){
 const log=db.logs[1]||[],queued=db.cmd==='Радар';
 return '<section class="prose"><div class="line"><h2>Радар ВК</h2>'+pill(log[1]||'Ожидание')+'</div><p>'+esc(queued?'Команда «Радар» в очереди. Ждём выполнения диспетчером.':'Первый отчёт ещё не получен.')+'</p><small>'+esc([log[2],log[3]].filter(x=>x&&x!=='—').join(' · '))+'</small><p>Данные появятся автоматически после записи в Google Sheets.</p>'+btn('radarRefresh','Обновить','','sync')+'</section>';
 }
 const [head,...rows]=db.radar;
 let s='<section class="prose"><div class="line"><h2>Радар ВК</h2>'+pill(head[2]||'Ожидание')+'</div><small>'+esc(head[1])+' МСК · '+esc(head[3])+'</small>';
 if(db.cmd==='Радар')s+='<p>Запрошен новый цикл. Ниже последний сохранённый отчёт.</p>';
 else if(db.logs[1]?.[1]==='Ошибка')s+='<p>Последний запуск завершился ошибкой. Ниже предыдущий отчёт. '+esc(db.logs[1]?.[3]||'')+'</p>';
 let count=0;
 for(const [title,stats,signal,url] of rows){
 if(!/^https:\/\/vk\.com\/wall-\d+_\d+$/.test(url||''))continue;
 count++;
 s+='<div class="row"><div class="grow" style="overflow-wrap:anywhere"><a target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">'+esc(title||'Запись ВК')+'</a><small>'+esc(stats)+'</small><small style="color:inherit">'+esc(signal)+'</small></div></div>';
 }
 return s+(count?'':'<p>Пока нет подходящих записей. Подробности в журнале.</p>')+'<div class="actions">'+btn('radarRefresh','Обновить','','sync')+'</div></section>';
}
function materials(){
let s='<section class="prose"><h2>Просмотр выпуска</h2><p>Дополнительно можно открыть локальный JSON-отчёт. Радар выше обновляется автоматически из Google Sheets.</p>'+btn('upload','Открыть отчёт','primary','photo');
if(mat){s+=' '+btn('clear','Закрыть')+'<p>Локальный файл · '+esc(mat.day||mat.time)+'</p>';
if(mat.profiles)for(let p of mat.profiles)s+='<details><summary>'+esc(p.name)+' · '+p.posts.length+' постов</summary>'+p.posts.map(a=>'<h3>'+esc(a.title)+'</h3><p>'+esc(a.text)+'</p>').join('')+'<h3>Клип дня</h3><p>'+esc(p.video?.description||p.video?.title)+'</p></details>';
else for(let t of mat.top)s+='<div class="row"><div class="grow">'+esc(t.topic)+'<small>'+esc(t.views)+' просмотров · '+esc(t.rate??'—')+' в час</small></div>'+(/^https:\/\/vk\.com\/wall-\d+_\d+$/.test(t.url)?'<a href="'+esc(t.url)+'" target="_blank" rel="noopener">ВК</a>':'')+'</div>'}
return s+'</section>'}
const modal=$('#modal');
function openForm(title,content,submit,fn){
$('#inner').innerHTML='<div class="line"><h2>'+esc(title)+'</h2>'+btn('close','Закрыть','bare','x')+'</div><form>'+content+'<p id="err" role="alert"></p><div class="actions"><button type="submit" class="primary">'+esc(submit)+'</button></div></form>';
if(!modal.open)modal.showModal();
$('form').onsubmit=async e=>{e.preventDefault();if(busy)return;let b=e.submitter;b.disabled=true;try{await fn(Object.fromEntries(new FormData(e.target)));}catch(e){if($('#err'))$('#err').textContent=e.message}finally{b.disabled=false}}
}
function sel(label,k,options,v){return '<label>'+label+'<select name="'+k+'">'+options.map(o=>'<option '+(o===v?'selected':'')+'>'+o+'</option>').join('')+'</select></label>'}
function field(label,k,v,req=true){return '<label>'+label+'<input autocomplete="off" name="'+k+'" '+(req?'required':'')+' value="'+esc(v)+'"></label>'}
const demo=()=>live?'':note('Демо. Команда останется в этой вкладке.');
function configure(){
openForm('Настроить Google',field('OAuth Client ID для сайта','client',config.client)+field('Ссылка на Google Таблицу','sheet',config.sheet)+'<p>Вводить Client Secret, пароли и токены не нужно. Доступ к листам будет запрошен при входе. Используйте личное устройство.</p>','Сохранить',v=>{
let m=v.sheet.trim().match(/^(?:https:\/\/docs\.google\.com\/spreadsheets\/d\/)?([\w-]{25,100})(?:\/.*)?$/);
if(!m||!/^\d+-[a-z0-9-]+\.apps\.googleusercontent\.com$/i.test(v.client.trim()))throw Error('Проверьте Web Client ID и ссылку на таблицу.');
logout();config={client:v.client.trim(),sheet:m[1]};localStorage.vujisConfig=JSON.stringify(config);info('Настройки сохранены. Нажмите «Подключить Google».');sdk().catch(()=>{});modal.close()})
}
let loading;
function sdk(){if(window.google?.accounts?.oauth2)return Promise.resolve();return loading??=new Promise((resolve,reject)=>{let s=document.createElement('script');s.src='https://accounts.google.com/gsi/client';s.onload=resolve;s.onerror=()=>{loading=null;reject(Error('Не удалось загрузить вход Google'))};document.head.append(s)})}
function forgetSession(){try{sessionStorage.removeItem(SESSION_KEY)}catch{}}
function rememberSession(){
 try{sessionStorage.setItem(SESSION_KEY,JSON.stringify({token,expiresAt,client:config.client,sheet:config.sheet}))}catch{}
}
function logout(){cancelLogin();epoch++;readSeq++;clearTimeout(expire);forgetSession();token='';expiresAt=0;restoring=false;authPending=false;live=false;busy=false;db=example();mat=null;modal.close();draw();info('')}
function endSession(message){logout();info(message)}
function armExpiry(key){
 clearTimeout(expire);
 expire=setTimeout(()=>{if(key===epoch)endSession('Сеанс Google завершён. Подключитесь снова.')},Math.max(0,expiresAt-Date.now()));
}
async function restore(){
 let saved;
 try{saved=JSON.parse(sessionStorage.getItem(SESSION_KEY)||'null')}catch{}
 if(!saved||saved.client!==config.client||saved.sheet!==config.sheet||typeof saved.token!=='string'||!saved.token||!Number.isFinite(saved.expiresAt)||saved.expiresAt<=Date.now()){forgetSession();return}
 const key=++epoch;
 token=saved.token;expiresAt=saved.expiresAt;restoring=true;armExpiry(key);draw();
 try{await refresh(true)}
 catch(e){
 if(key!==epoch)return;
 if(e.status===401||e.status===403){endSession(e.message);return}
 info('Не удалось восстановить данные. '+e.message+' Нажмите «Обновить».');
 }finally{if(key===epoch){restoring=false;draw()}}
}
const LOGIN_MARK='vujisGooglePending';
function markLogin(active){
 try{if(active)sessionStorage.setItem(LOGIN_MARK,String(Date.now()));else sessionStorage.removeItem(LOGIN_MARK)}catch{}
}
function loginInterrupted(){
 try{const t=Number(sessionStorage.getItem(LOGIN_MARK));return t>0&&Date.now()-t<600000}catch{return false}
}
let cancelLogin=()=>{};
async function login(){
if(restoring||authPending)return;
if(live||token){logout();return}
if(!config.client||!config.sheet){view=4;draw();configure();return}
if(!window.google?.accounts?.oauth2){info('Загружаю Google…');await sdk();info('Google готов. Нажмите «Подключить Google» ещё раз.');return}
const key=++epoch;
authPending=true;
cancelLogin();
let finished=false,away=false,returnTimer;
function resumed(){
 if(document.hidden){away=true;return}
 if(!away||finished||!authPending||key!==epoch)return;
 clearTimeout(returnTimer);
 returnTimer=setTimeout(()=>{
  if(!document.hidden)release('Google не вернул ответ на вкладку VUJIS. Можно повторить вход. [G2]');
 },4000);
}
function cleanup(){
 clearTimeout(timer);clearTimeout(returnTimer);markLogin(false);
 document.removeEventListener?.('visibilitychange',resumed);
 cancelLogin=()=>{};
}
document.addEventListener('visibilitychange',resumed);
cancelLogin=cleanup;
function release(message){
 if(key!==epoch||finished||!authPending)return;
 cleanup();authPending=false;draw();info(message);
}
const timer=setTimeout(()=>release('Google пока не ответил. Можно повторить вход. [G3]'),90000);
try{
const client=google.accounts.oauth2.initTokenClient({
 client_id:config.client,scope:'https://www.googleapis.com/auth/spreadsheets',
 include_granted_scopes:false,
 error_callback:e=>{
  if(key!==epoch||finished)return;
  clearTimeout(timer);
  if(e?.type==='popup_closed'){
   // The Google message may arrive after Safari resumes the original tab.
   setTimeout(()=>release('Окно Google закрылось без ответа. [G1]'),1500);
  }else release(e?.type==='popup_failed_to_open'?'Браузер заблокировал окно Google. Разрешите всплывающие окна для vujis.ru.':'Не удалось открыть вход Google. Попробуйте ещё раз.');
 },
 callback:async r=>{
if(key!==epoch||finished)return;
finished=true;cleanup();authPending=false;
if(r.error){draw();return info(r.error==='access_denied'?'Доступ к таблицам не предоставлен.':'Google не завершил вход. Повторите попытку.')}
const ttl=Number(r.expires_in);
if(!r.access_token||!Number.isFinite(ttl)||ttl<=30){draw();return info('Вход не выполнен. Проверьте настройки клиента Google.')}
token=r.access_token;expiresAt=Date.now()+Math.min(ttl-30,3600)*1000;
armExpiry(key);restoring=true;draw();
try{await refresh(true);if(key===epoch)rememberSession()}catch(e){if(key===epoch)endSession(e.message)}
finally{if(key===epoch){restoring=false;draw()}}
}});
markLogin(true);
client.requestAccessToken({prompt:'select_account'});
if(!finished&&key===epoch){info('');draw()}
}catch(e){cleanup();finished=true;if(key===epoch){authPending=false;draw()}throw e}
}
async function api(tail,data){
const key=epoch;if(!token||Date.now()>=expiresAt){const e=Error('Сеанс Google истёк. Подключитесь снова.');e.status=401;throw e}
const r=await fetch('https://sheets.googleapis.com/v4/spreadsheets/'+encodeURIComponent(config.sheet)+'/values'+tail,{method:data?'POST':'GET',headers:{Authorization:'Bearer '+token,...(data?{'Content-Type':'application/json'}:{})},body:data?JSON.stringify(data):undefined,cache:'no-store',redirect:'error',signal:AbortSignal.timeout(18000)});
if(!r.ok){
let e;try{e=(await r.json()).error}catch{}
const reasons=(e?.details||[]).map(x=>x.reason).concat((e?.errors||[]).map(x=>x.reason));
const msg=String(e?.message||'');
let hint='Проверьте доступ к таблице и повторите вход.';
if(reasons.includes('SERVICE_DISABLED')||reasons.includes('accessNotConfigured')||/API has not been used|API.*disabled/i.test(msg))hint='Google Sheets API выключен. Включите его в том же проекте Google Cloud, где создан Client ID.';
else if(reasons.includes('ACCESS_TOKEN_SCOPE_INSUFFICIENT')||reasons.includes('insufficientPermissions')||/insufficient authentication scopes/i.test(msg))hint='Не выдано право на работу с таблицами. Повторите вход и разрешите доступ к Google Sheets.';
else if(r.status===403)hint='Google отказал в доступе. Проверьте, что выбран аккаунт с правом редактирования таблицы.';
else if(r.status===401)hint='Сеанс Google истёк. Подключитесь снова.';
else if(r.status===404)hint='Таблица не найдена или недоступна этому аккаунту. Проверьте ссылку и права.';
else if(r.status===429)hint='Превышен лимит запросов Google. Попробуйте через минуту.';
const err=Error('Google Sheets · '+r.status+'. '+hint);err.status=r.status;if(r.status===401&&key===epoch)endSession(err.message);throw err;
}
const v=await r.json();if(key!==epoch)throw Error('Сеанс изменён.');return v}
async function read(){
const q=new URLSearchParams();for(const r of ["'Центр'!A1:D50","'Сообщества'!A1:F"])q.append('ranges',r);
const [center,list]=(await api(':batchGet?'+q)).valueRanges.map(v=>v.values||[]);
if(! /22\.[12]$/.test(String(center?.[0]?.[0]||'').trim())||!['Пауза','По расписанию'].includes(center[1]?.[1])||list?.[0]?.join('|')!=='Код|Сообщество|ID или ссылка ВК|Режим|Время МСК|Тематика'||steps.some((s,i)=>center[6+i]?.[0]!==s))throw Error('Проверьте структуру листов «Центр» и «Сообщества» версии 22.1/22.2.');
const groups=list.slice(1).map((g,i)=>[...Array.from({length:6},(_,j)=>g[j]||''),i+2]).filter(g=>g[0]);
return {groups,radar:/^VUJIS RADAR 22\.2(?:\.\d+)?$/.test(String(center[32]?.[0]||''))?center.slice(32,50).map(r=>Array.isArray(r)?r:[]):null,system:center[1][1],cmd:center[2][1],contact:center[1][3],stamp:center[2][3],logs:center.slice(6,11),last:list.length}}
async function refresh(first=false){
if(!first&&!live&&!token){info('Деморежим. Подключите Google, чтобы получать данные n8n.');return}
if(busy)return;
const seq=++readSeq,next=await read();if(seq!==readSeq)return;
db=next;live=true;rememberSession();info('');draw()
}
async function change(mutator){
if(busy||restoring)return;
if(token&&!live)throw Error('Сначала обновите данные из Google.');
const was=live,key=epoch,snapshot=db;
busy=true;readSeq++;let attempted=false;
try{
if(was){
const current=await read();
for(let k of ['system','cmd','groups','last'])if(JSON.stringify(snapshot[k])!==JSON.stringify(current[k]))throw Error('Настройки изменились. Закройте окно и обновите данные.');
}
const next=structuredClone(snapshot),changes=mutator(next);
if(was){
attempted=true;
await api(':batchUpdate',{valueInputOption:'RAW',data:changes.map(([range,values])=>({range,values:[values]}))});
const after=await read();
if(key!==epoch)return;
db=after;
}else db=next;
modal.close();draw();info(was?'Сверьтесь с журналом после следующего опроса n8n.':'Изменения показаны только в деморежиме.')
}catch(e){if(attempted)throw Error('Проверьте таблицу перед повтором. '+e.message);throw e}
finally{busy=false;$('#refresh').disabled=false}
}
function system(){
const v=db.system==='Пауза'?'По расписанию':'Пауза';
openForm(v==='Пауза'?'Поставить на паузу?':'Включить расписание?',demo()+note(v==='Пауза'?'Начатые задачи и отложенные записи останутся. Ожидающая команда будет отменена.':'Генерация расходует квоту. В режиме «Работа» возможна отправка одобренных материалов. Ожидающая команда сбросится.'),'Подтвердить',()=>change(d=>{d.system=v;d.cmd='По плану';return [["'Центр'!B2",[v]],["'Центр'!B3",[d.cmd]]]}))
}
function cmd(){
const options=['По плану','Проверить',...(db.system==='Пауза'?[]:['Радар','Тексты','Фото'])];
openForm('Разовая команда',demo()+sel('Следующий цикл','cmd',options,'Проверить')+note('Сейчас в очереди — '+db.cmd+'. Новая команда заменит её. На паузе доступна только проверка. «По плану» снимает команду.'),'Применить',v=>change(d=>{d.cmd=v.cmd;return [["'Центр'!B3",[d.cmd]]]}))
}
const gid=v=>v.trim().match(/^(?:(?:https?:\/\/)?(?:www\.)?vk\.(?:com|ru)\/)?(?:club|public|event)?([1-9]\d{0,12})\/?$/i)?.[1];
function edit(i){
const fresh=i===-1,g=fresh?['','','','Пауза','19:00','']:db.groups[i];
openForm(fresh?'Добавить сообщество':g[1],demo()+(fresh?field('Код профиля','code','')+field('Название','name','')+field('Тематика','topic','')+note('Новый профиль добавляется на паузе. Для запуска нужен паспорт в диспетчере.'):'')+field('ID ВК или ссылка club / public','id',g[2],false)+sel('Режим','mode',fresh?['Пауза']:['Пауза','Проверка','Работа'],g[3])+field('По Москве · ЧЧ:ММ','time',g[4])+'<p>«Работа» разрешает публикации при выполнении условий диспетчера. Смена ID требует паузы или проверки.</p>','Сохранить',v=>{
const id=gid(v.id);
if(v.id.trim()&&!id||v.mode==='Работа'&&!id)throw Error('Нужен числовой ID ВК.');
if(id&&db.groups.some((x,j)=>j!==i&&gid(x[2])===id))throw Error('Этот ID уже занят.');
if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(v.time))throw Error('Введите время в формате 19:00.');
if(v.mode==='Работа'&&(gid(g[2])!==id))throw Error('Сначала сохраните ID на паузе и проверьте паспорт.');
if(v.mode==='Работа'&&g[3]!=='Работа'&&!confirm('Разрешить диспетчеру отправку одобренных материалов в группу '+id+'?'))return;
if(fresh&&(!/^[a-z][a-z0-9_]{0,40}$/.test(v.code)||!v.name.trim()||!v.topic.trim()||db.groups.some(x=>x[0]===v.code)))throw Error('Проверьте уникальный код латиницей, название и тему.');
return change(d=>{
const cols=[id||'',v.mode,v.time];
if(fresh){const a=[v.code,v.name.trim(),...cols,v.topic.trim()],r=(d.last||d.groups.length+1)+1;d.groups.push([...a,r]);return [["'Сообщества'!A"+r+':F'+r,a]]}
d.groups[i].splice(2,3,...cols);return [["'Сообщества'!C"+g[6]+':E'+g[6],cols]]
})})
}
function upload(){
const f=document.createElement('input');f.type='file';f.accept='.json';f.onchange=async()=>{
try{let file=f.files[0];if(!file||file.size>7000000)throw Error();
const d=JSON.parse(await file.text());
if(d.schema==='vk.studio/14.1'&&Array.isArray(d.profiles)&&d.profiles.every(p=>Array.isArray(p.posts)&&p.posts.every(a=>a&&typeof a.text==='string')))mat={profiles:d.profiles,day:d.day};
else if(d.schema==='vk.smart-radar/10.2'&&Array.isArray(d.top)&&d.top.every(t=>t&&typeof t.topic==='string'))mat={top:d.top,time:d.time};
else throw Error();
info('');draw()
}catch{mat=null;draw();info('Нужен JSON выпуска или радара до 7 МБ.')}};f.click()}
function sheet(){
if(!config.sheet){configure();return}
window.open('https://docs.google.com/spreadsheets/d/'+encodeURIComponent(config.sheet)+'/edit#gid=220122','_blank','noopener,noreferrer')
}
document.addEventListener('click',e=>{
const a=e.target.closest('button')?.dataset.a;
if(!a)return;
if(a==='radarRefresh'&&!restoring)return sync();
if(restoring&&!/^n\d$/.test(a)&&a!=='close')return;
if(a==='close')return modal.close();
if(/^n\d$/.test(a)){view=Number(a[1]);try{sessionStorage.setItem('vujisView',String(view))}catch{}draw();info('');window.scrollTo(0,0);return}
if(/^g\d+$/.test(a))return edit(Number(a.slice(1)));
({system,cmd,add:()=>edit(-1),config:configure,sheet,clear:()=>{mat=null;draw()},upload,forget:()=>{logout();config={};localStorage.removeItem('vujisConfig');info('Настройки подключения удалены.')}})[a]?.()
});
$('#theme').onclick=()=>{const light=document.body.classList.toggle('light');localStorage.vujisTheme=light?'light':'dark';draw()};
$('#login').onclick=()=>login().catch(e=>info(e.message));
const sync=()=>{const key=epoch;return refresh().catch(e=>{if(key!==epoch)return;if(e.status===401)endSession(e.message);else info('Данные могли устареть. '+e.message)})};
$('#refresh').onclick=sync;
setInterval(()=>{if((live||token)&&!restoring&&!document.hidden&&!modal.open&&!busy)sync()},60000);
setInterval(()=>{$('#clock').textContent=msk()},10000);
$('#clock').textContent=msk();draw();
if(config.client)sdk().catch(()=>{});
if(loginInterrupted()){markLogin(false);info('Вкладка VUJIS перезагрузилась во время входа. Повторите вход. [G4]')}
restore();
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&(live||token)&&!restoring&&!busy&&!modal.open)sync()});


