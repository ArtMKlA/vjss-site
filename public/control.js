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

try{const savedView=Number(sessionStorage.getItem('vujisView'));if(Number.isInteger(savedView)&&savedView>=0&&savedView<titles.length)view=savedView}catch{}
try{document.body.classList.toggle('light',localStorage.vujisTheme==='light')}catch{}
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
$('#login').textContent=restoring?'Восстанавливаю…':authPending?'Вход…':(live||token)?'Выйти':'Войти';$('#login').disabled=restoring||authPending;$('#theme').innerHTML=icon(document.body.classList.contains('light')?'moon':'sun');$('#refresh').innerHTML=icon('sync');
$('#mode').innerHTML=restoring?'Проверка сеанса':token&&!live?'Данные недоступны':live?'Центр управления':'Личный кабинет';$('#heading').textContent=view?titles[view]:'Обзор системы';
$('#foot').textContent=live?'Последний опрос · '+(db.stamp||'нет данных'):'';
let paused=db.system==='Пауза',late=live&&(delay()>25||delay() < -2),groups=db.groups,logs=db.logs;
const head=(t,i)=>'<div class="line sectionHead"><h2>'+t+'</h2>'+btn('n'+i,'Все','bare','next')+'</div>';
let html='';
if(!token&&!restoring){
 $('#view').innerHTML='<section class="prose"><h2>Вход в VUJIS</h2><p>Введите логин и пароль для доступа к панели управления.</p>'+btn('signIn','Войти','primary')+'</section>';$('#refresh').disabled=true;return;
}
if(restoring&&!live||token&&!live){
 $('#view').innerHTML='<section class="prose"><h2>Подключение VUJIS</h2><p>'+ (restoring?'Загружаю рабочие данные…':'Данные ещё не получены. Нажмите «Обновить».')+'</p>'+(!restoring&&token?btn('radarRefresh','Обновить','primary','sync')+' '+btn('sheet','Открыть таблицу',''):'')+'</section>';$('#refresh').disabled=restoring||busy;return;
}
if(!view){
html='<div class="hero">'+pill(paused?'Пауза':late?'Нет свежих данных':'По расписанию')+'<h2>'+(paused?'Система на паузе':late?'Проверьте связь':'Расписание включено')+'</h2><p>'+esc(live?(db.contact+' · '+db.stamp+(late?' · Ответ устарел или отсутствует':'')):'Попробуйте управление на примере. Для работы со своими сообществами подключите Google.')+'</p><div class="actions">'+btn('system',paused?'Возобновить':'На паузу','primary',paused?'play':'pause')+btn('cmd','Запустить этап','alt','bolt')+'</div>'+land()+'</div>';
html+='<div class="metrics">'+[['Сообществ',groups.length,'group'],['В работе',groups.filter(g=>g[3]==='Работа').length,'play'],['Без ID',groups.filter(g=>!g[2]).length,'edit'],['Ошибок',logs.filter(r=>r[1]==='Ошибка').length,'log']].map(([t,n,k])=>'<article><div class="line">'+t+icon(k)+'</div><b>'+n+'</b></article>').join('')+'</div><div class="cols"><section>'+head('Сообщества',1)+groups.map((g,i)=>group(g,i)).join('')+'</section><section>'+head('Последние результаты',3)+logs.map(log).join('')+'</section></div>'
}else if(view===1)html='<div class="line"><p class="muted">Режим, ID и время публикации</p>'+btn('add','Добавить','primary')+'</div><div class="cards">'+groups.map((g,i)=>group(g,i,true)).join('')+'</div>'+note('Для нового персонажа потребуется паспорт и эталон. Диспетчер 22.2 поддерживает шесть исходных профилей.');
else if(view===2)html=radarFeed()+materials();
else if(view===3)html='<section>'+headLog()+logs.map(log).join('')+'</section>'+note('Показан последний результат каждого этапа. Команда следующего цикла — '+db.cmd+'. Опрос каждые 10 минут при включённом диспетчере.');
else html='<section class="prose"><h2>Подключение</h2><p>'+(live?'Доступ к таблице подтверждён.':'Загружаю данные…')+'</p><div class="actions">'+btn('sheet','Открыть таблицу')+btn('signOut','Выйти')+'</div><details><summary>Как работает управление</summary><p>Команды записываются в лист «Центр» для диспетчера. Пауза влияет на новые задачи. Отложенные записи в ВК остаются. Для отправки нужны работающий ноутбук, режим «Работа», одобренные материалы и локальный LIVE.</p></details></section>';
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
async function request(path,data){
 const r=await fetch(path,{method:data===undefined?'GET':'POST',headers:data===undefined?{}:{'Content-Type':'application/json'},body:data===undefined?undefined:JSON.stringify(data),credentials:'same-origin',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(55000)});
 const v=await r.json().catch(()=>({}));if(!r.ok){
  const messages={LOGIN_FAILED:'Неверный логин или пароль.',RATE_LIMIT:'Слишком много попыток. Подождите 5 минут.',LOGIN_REQUIRED:'Сеанс завершён. Войдите снова.',NOT_CONFIGURED:'Подключение панели ещё не настроено.',SHEETS_ERROR:'Google Sheets вернул HTTP '+(v.status||'?'),GOOGLE_KEY:'Не удалось прочитать ключ сервисного аккаунта (GOOGLE_KEY).',GOOGLE_SIGN:'Не удалось подписать запрос Google (GOOGLE_SIGN).',GOOGLE_GRANT:'Google отклонил подпись сервисного аккаунта (GOOGLE_GRANT, HTTP '+(v.status||'?')+').',GOOGLE_TOKEN_HTTP:'Google отклонил получение токена (HTTP '+(v.status||'?')+').',GOOGLE_TOKEN_REPLY:'Некорректный ответ авторизации Google (HTTP '+(v.status||'?')+').',GOOGLE_TOKEN_NETWORK:'Сервер не смог соединиться с Google OAuth (GOOGLE_TOKEN_NETWORK).',SHEETS_NETWORK:'Сервер не смог соединиться с Google Sheets (SHEETS_NETWORK).',SHEETS_REPLY:'Некорректный ответ Google Sheets (HTTP '+(v.status||'?')+').',SERVICE_UNAVAILABLE:'Сервис временно недоступен.',BAD_UPDATE:'Команда не прошла проверку.'};
  const err=Error(messages[v.error]||'Ошибка подключения. Код '+r.status);err.status=r.status;throw err
 }return v;
}
function resetSession(){epoch++;readSeq++;clearTimeout(expire);token='';expiresAt=0;restoring=false;authPending=false;live=false;busy=false;db=example();mat=null;config={};modal.close();draw()}
function endSession(message){resetSession();info(message)}
async function logout(){if(busy)return;await request('/api/logout',{});resetSession();info('Вы вышли из VUJIS.')}
function armExpiry(key){clearTimeout(expire);expire=setTimeout(()=>{if(key===epoch)endSession('Сеанс завершён. Войдите снова.')},Math.max(0,expiresAt-Date.now()))}
async function restore(){
 const key=++epoch;restoring=true;draw();
 try{
  const v=await request('/api/session');if(key!==epoch)return;
  token='connected';config.sheet=v.sheet;expiresAt=v.expiresAt;armExpiry(key);await refresh(true)
 }catch(e){if(key===epoch){if(e.status===401)resetSession();else info(e.message)}}
 finally{if(key===epoch){restoring=false;draw()}}
}
function signIn(){
 if(authPending||restoring||token)return;
 openForm('Вход в VUJIS','<label>Логин<input name="username" autocomplete="username" autocapitalize="none" spellcheck="false" required maxlength="80"></label><label>Пароль<input type="password" name="password" autocomplete="current-password" required maxlength="256"></label>','Войти',async v=>{
 authPending=true;
 try{await request('/api/login',{username:v.username.trim(),password:v.password});modal.close();await restore()}
 finally{authPending=false;draw()}
 })
}
async function login(){if(restoring||authPending)return;if(token)return logout();signIn()}
async function api(tail,data){
 const key=epoch;if(!token||Date.now()>=expiresAt){const e=Error('Сеанс завершён. Войдите снова.');e.status=401;throw e}
 try{const v=await request(data===undefined?'/api/read':'/api/update',data);if(key!==epoch)throw Error('Сеанс изменён.');return v}
 catch(e){if(e.status===401&&key===epoch)endSession(e.message);throw e}
}
async function read(){
const q=new URLSearchParams();for(const r of ["'Центр'!A1:D50","'Сообщества'!A1:F"])q.append('ranges',r);
const [center,list]=(await api(':batchGet?'+q)).valueRanges.map(v=>v.values||[]);
if(! /22\.[12]$/.test(String(center?.[0]?.[0]||'').trim())||!['Пауза','По расписанию'].includes(center[1]?.[1])||list?.[0]?.join('|')!=='Код|Сообщество|ID или ссылка ВК|Режим|Время МСК|Тематика'||steps.some((s,i)=>center[6+i]?.[0]!==s))throw Error('Проверьте структуру листов «Центр» и «Сообщества» версии 22.1/22.2.');
const groups=list.slice(1).map((g,i)=>[...Array.from({length:6},(_,j)=>g[j]||''),i+2]).filter(g=>g[0]);
return {groups,radar:/^VUJIS RADAR 22\.2(?:\.\d+)?$/.test(String(center[32]?.[0]||''))?center.slice(32,50).map(r=>Array.isArray(r)?r:[]):null,system:center[1][1],cmd:center[2][1],contact:center[1][3],stamp:center[2][3],logs:center.slice(6,11),last:list.length}}
async function refresh(first=false){
if(!first&&!live&&!token){info('Войдите в VUJIS, чтобы получать данные n8n.');return}
if(busy)return;
const seq=++readSeq,next=await read();if(seq!==readSeq)return;
db=next;live=true;info('');draw()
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
if(!config.sheet)return;
window.open('https://docs.google.com/spreadsheets/d/'+encodeURIComponent(config.sheet)+'/edit#gid=220122','_blank','noopener,noreferrer')
}
document.addEventListener('click',e=>{
const a=e.target.closest('button')?.dataset.a;
if(!a)return;
if(a==='radarRefresh'&&!restoring)return sync();
if(restoring&&!/^n\d$/.test(a)&&a!=='close')return;
if(a==='close')return modal.close();
if(a==='signIn')return signIn();
if(!token)return;
if(a==='signOut')return logout().catch(e=>info(e.message));
if(/^n\d$/.test(a)){view=Number(a[1]);try{sessionStorage.setItem('vujisView',String(view))}catch{}draw();info('');window.scrollTo(0,0);return}
if(/^g\d+$/.test(a))return edit(Number(a.slice(1)));
({system,cmd,add:()=>edit(-1),sheet,clear:()=>{mat=null;draw()},upload})[a]?.()
});
$('#theme').onclick=()=>{const light=document.body.classList.toggle('light');localStorage.vujisTheme=light?'light':'dark';draw()};
$('#login').onclick=()=>login().catch(e=>info(e.message));
const sync=()=>{const key=epoch;return refresh().catch(e=>{if(key!==epoch)return;if(e.status===401)endSession(e.message);else info('Данные могли устареть. '+e.message)})};
$('#refresh').onclick=sync;
setInterval(()=>{if((live||token)&&!restoring&&!document.hidden&&!modal.open&&!busy)sync()},60000);
setInterval(()=>{$('#clock').textContent=msk()},10000);
$('#clock').textContent=msk();draw();
restore();
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&(live||token)&&!restoring&&!busy&&!modal.open)sync()});


