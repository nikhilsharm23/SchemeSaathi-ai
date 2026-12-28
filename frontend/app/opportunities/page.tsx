"use client";
import {useCallback,useEffect,useMemo,useState} from 'react';
import Link from 'next/link';
import {api} from '../../lib/api';
import {profileId} from '../../lib/session';
import {useLanguage} from '../../components/UI';
import {localize,localizeError} from '../../lib/localize';

type Job={title:string;source:string;notice_url:string;apply_url:string;deadline:string|null;qualification_hint:string;match:string};
type Scheme={slug:string;title:string;url:string;source:string;relevant:boolean};
type News={title:string;url:string;published:string|null;source:string;relevant:boolean;summary?:string};
type Source={id:string;name:string;url:string;browse_url?:string;status:string;checked_at:string;reason?:string|null};
type Feed={jobs:Job[];schemes:Scheme[];news:News[];sources:Source[];profile_missing?:boolean;saved_schemes?:{id:string;title:string;description:string;url:string;relevant:boolean}[]};
type Detail={url:string;description?:string;blocks:{type:string;text:string}[];notification_url?:string|null;truncated?:boolean};
type Tab='jobs'|'schemes'|'news';

function date(value:string|null,hi:boolean,withTime=false){
 if(!value)return '—';
 const d=new Date(value);
 return Number.isNaN(d.getTime())?'—':d.toLocaleString(hi?'hi-IN':'en-IN',{
  timeZone:'Asia/Kolkata',day:'numeric',month:'short',year:'numeric',
  ...(withTime?{hour:'2-digit',minute:'2-digit'}:{})
 });
}

function SchemeDetails({scheme,hi}:{scheme:Scheme;hi:boolean}){
 const [open,setOpen]=useState(false);
 const [detail,setDetail]=useState<Detail|null>(null);
 const [error,setError]=useState('');
 const [busy,setBusy]=useState(false);
 async function toggle(){
  if(open){setOpen(false);return}
  setOpen(true);
  if(detail)return;
  setBusy(true);setError('');
  try{setDetail(await api<Detail>('/opportunities/schemes/'+encodeURIComponent(scheme.slug)))}
  catch{setError(hi?'जानकारी अभी उपलब्ध नहीं है। आधिकारिक पेज खोलें।':'Details are unavailable right now. Open the official page.')}
  finally{setBusy(false)}
 }
 return <article className="card opportunity-card">
  <span className="scheme-level">myScheme</span><h3>{scheme.title}</h3>
  {scheme.relevant&&<p className="match-note">{hi?'आपकी ज़रूरत से संबंधित विषय':'Related to your stated purpose'}</p>}
  <div className="card-actions"><button className="btn secondary" onClick={toggle} aria-expanded={open}>{open?(hi?'बंद करें':'Close details'):(hi?'जानकारी देखें':'View details')}</button>
   <a className="portal-link" href={scheme.url} target="_blank" rel="noopener noreferrer">{hi?'आधिकारिक पेज':'Official page'} ↗</a></div>
  {open&&<div className="feed-detail">
   {busy&&<p role="status">{hi?'लोड हो रहा है…':'Loading details…'}</p>}
   {error&&<p role="alert">{error}</p>}
   {detail&&(detail.blocks.length?detail.blocks.map((b,i)=>b.type.startsWith('h')?<h4 key={i}>{b.text}</h4>:<p key={i}>{b.text}</p>):<p>{detail.description||(hi?'विस्तृत जानकारी आधिकारिक पेज पर देखें।':'See the official page for full details.')}</p>)}
  </div>}
 </article>
}

function JobDetails({job,hi}:{job:Job;hi:boolean}){
 const [open,setOpen]=useState(false);
 const [detail,setDetail]=useState<Detail|null>(null);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState('');
 async function read(url:string){
  setBusy(true);setError('');
  try{
   const params=new URLSearchParams({url,title:job.title});
   setDetail(await api<Detail>('/opportunities/job-details?'+params.toString()));
  }catch(e){setError(hi?'जानकारी उपलब्ध नहीं है। आधिकारिक नोटिस खोलें।':String(e))}
  finally{setBusy(false)}
 }
 function toggle(){setOpen(v=>!v);if(!open&&!detail)void read(job.notice_url)}
 return <div className="job-details">
  <button className="btn secondary" onClick={toggle} aria-expanded={open}>{open?(hi?'बंद करें':'Close details'):(hi?'विवरण देखें':'View details')}</button>
  {open&&<div className="feed-detail">
   {busy&&<p role="status">{hi?'लोड हो रहा है…':'Loading notice…'}</p>}
   {error&&<p role="alert">{error}</p>}
   {detail?.blocks.map((b,i)=>b.type.startsWith('h')?<h4 key={i}>{b.text}</h4>:<p className="notice-text" key={i}>{b.text}</p>)}
   {detail?.notification_url&&<button className="btn secondary" disabled={busy} onClick={()=>void read(detail.notification_url!)}>{hi?'अधिसूचना पढ़ें':'Read notification text'}</button>}
   {detail?.truncated&&<p>{hi?'पूरी जानकारी आधिकारिक नोटिस में है।':'For the complete notice, open the official document.'}</p>}
   {!busy&&!detail?.blocks.length&&<p>{hi?'पूरी जानकारी आधिकारिक नोटिस में देखें।':'Open the official notice for full details.'}</p>}
  </div>}
 </div>
}

export default function Opportunities(){
 const {lang}=useLanguage();const hi=lang==='hi';
 const [feed,setFeed]=useState<Feed|null>(null);
 const [error,setError]=useState('');
 const [busy,setBusy]=useState(false);
 const [hasProfile,setHasProfile]=useState(false);
 const [personal,setPersonal]=useState(false);
 const [tab,setTab]=useState<Tab>('jobs');
 const [query,setQuery]=useState('');
 const load=useCallback(async(force=false)=>{
  const id=profileId();setHasProfile(!!id);setBusy(true);setError('');
  try{
   const params=new URLSearchParams();
   if(id)params.set('profile_id',id);
   if(force)params.set('refresh','true');
   const data=await api<Feed>('/opportunities?'+params.toString());
   if(data.profile_missing){setHasProfile(false);setPersonal(false)}
   setFeed(data);
  }catch(e){setError(localizeError(String(e),lang))}finally{setBusy(false)}
 },[lang]);
 useEffect(()=>{
  const id=profileId();setPersonal(!!id);void load();
  const timer=window.setInterval(()=>void load(),15*60*1000);
  return()=>window.clearInterval(timer);
 },[load]);
 const matches=useMemo(()=>{
  const q=query.trim().toLowerCase();
  const filter=(title:string)=>title.toLowerCase().includes(q);
  return {
   jobs:(feed?.jobs||[]).filter(j=>filter(j.title)&&(!personal||j.match!=='unlikely')),
   schemes:(feed?.schemes||[]).filter(s=>filter(s.title)&&(!personal||s.relevant)),
   news:(feed?.news||[]).filter(n=>filter(n.title)&&(!personal||n.relevant))
  };
 },[feed,query,personal]);
 const tabs:[Tab,string,string][]=[['jobs','Government jobs','सरकारी नौकरियाँ'],['schemes','Scheme directory','योजना सूची'],['news','Announcements','नई सूचनाएँ']];
 return <>
  <div className="page-heading"><span className="section-kicker">{hi?'सरकारी अवसर':'GOVERNMENT OPPORTUNITIES'}</span>
   <h1>{hi?'नौकरियाँ और योजनाएँ':'Jobs and schemes'}</h1>
   <p>{hi?'सरकारी स्रोतों से नई सूचनाएँ देखें और आधिकारिक पेज पर आवेदन की शर्तें जाँचें।':'Explore public government listings and announcements, then check the official notice before applying.'}</p>
  </div>
  {hi&&<aside className="notice">सरकारी स्रोतों से प्राप्त सूचनाओं के शीर्षक और विस्तृत पाठ मूल भाषा में दिखाए जाते हैं। पूरी जानकारी आधिकारिक नोटिस में देखें।</aside>}
  <div className="feed-controls">
   <div className="feed-tabs" role="group" aria-label={hi?'श्रेणी':'Listing type'}>{tabs.map(([k,en,h])=><button key={k} aria-pressed={tab===k} onClick={()=>{setTab(k);setQuery('')}}>{hi?h:en}</button>)}</div>
   <div className="row"><label className="feed-search">{hi?'खोजें':'Search'}<input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder={hi?'नाम से खोजें':'Search by title'}/></label>
    <button className="btn secondary" disabled={busy} onClick={()=>void load(true)}>{busy?(hi?'लोड हो रहा है…':'Refreshing…'):(hi?'ताज़ा करें':'Refresh sources')}</button></div>
   <div className="row"><label><input type="checkbox" checked={personal} disabled={!hasProfile} onChange={e=>setPersonal(e.target.checked)}/> {hi?'मेरी प्रोफ़ाइल के अनुसार':'Use my profile'}</label>
    <Link className="text-link" href="/profile">{hasProfile?(hi?'प्रोफ़ाइल बदलें':'Edit profile'):(hi?'प्रोफ़ाइल बनाएँ':'Create profile')} →</Link></div>
  </div>
  {error&&<p className="form-error" role="alert">{error}</p>}
  {!feed&&!error&&<p role="status">{hi?'सरकारी स्रोतों से जानकारी आ रही है…':'Loading government sources…'}</p>}
  {feed&&<>
   {feed.profile_missing&&<div className="notice" role="status">
    {hi?'सहेजी गई प्रोफ़ाइल नहीं मिली।':'Your saved profile could not be found.'} <Link href="/profile">{hi?'प्रोफ़ाइल बनाएँ':'Update your profile'}</Link>
   </div>}
   {feed.sources.every(s=>s.status==='unavailable')&&<div className="notice" role="status">
    <strong>{hi?'सरकारी स्रोत अभी उपलब्ध नहीं हैं':'Live government sources are unavailable'}</strong>
    <p>{hi?'इंटरनेट कनेक्शन जाँचें और फिर से ताज़ा करें। नीचे आधिकारिक पोर्टल के लिंक उपलब्ध हैं।':'Check the internet connection and refresh. Official portal links and the saved scheme catalogue remain available.'}</p>
   </div>}
   <p className="feed-caption">{tab==='jobs'?(hi?'UPSC और UPPSC की प्रकाशित परीक्षाएँ। योग्यता और अंतिम तारीख की पुष्टि नोटिस में करें।':'UPSC and UPPSC examination listings. Confirm eligibility and deadlines in the notice.'):tab==='schemes'?(hi?'myScheme से उपलब्ध सूची। विषय के आधार पर सुझाव पात्रता की पुष्टि नहीं हैं।':'Available myScheme directory entries. Topic suggestions do not confirm eligibility.'):(hi?'PIB की सूचनाएँ आवेदन खुलने की पुष्टि नहीं करतीं।':'PIB announcements do not confirm that applications are open.')}</p>
   {tab==='jobs'&&<div className="grid">{matches.jobs.map(j=><article className="card opportunity-card" key={j.source+j.title}>
    <span className="scheme-level">{j.source}</span><h3>{j.title}</h3>
    <p>{j.deadline?(hi?'आवेदन की अंतिम तारीख':'Application deadline')+' · '+date(j.deadline,hi,true)+' IST':(hi?'अंतिम तारीख नोटिस में देखें':'Check the notice for the deadline')}</p>
    {personal&&<p className="match-note">{j.match==='education_match'?(hi?'शिक्षा का प्रारंभिक मिलान':'Broad education match'):(hi?'नोटिस में योग्यता जाँचें':'Review qualifications in notice')}</p>}
    <div className="card-actions"><a className="btn secondary" href={j.notice_url} target="_blank" rel="noopener noreferrer">{hi?'नोटिस देखें':'Read notice'} ↗</a>
     <a className="portal-link" href={j.apply_url} target="_blank" rel="noopener noreferrer">{hi?'आवेदन पोर्टल':'Application portal'} ↗</a></div>
    <JobDetails job={j} hi={hi}/>
   </article>)}</div>}
   {tab==='schemes'&&<div className="grid">{matches.schemes.map(s=><SchemeDetails key={s.slug} scheme={s} hi={hi}/>)}</div>}
   {tab==='schemes'&&!matches.schemes.length&&!!feed.saved_schemes?.length&&<section className="source-status">
    <h2>{hi?'सहेजी गई योजना सूची':'Saved scheme catalogue'}</h2>
    <p>{hi?'स्थानीय जानकारी। वर्तमान शर्तें आधिकारिक पोर्टल पर जाँचें।':'Locally saved guidance. Confirm current conditions on the official portal.'}</p>
    <div className="grid">{feed.saved_schemes.filter(s=>(!personal||s.relevant)&&s.title.toLowerCase().includes(query.trim().toLowerCase())).map(s=><article className="card opportunity-card" key={s.id}>
     <h3>{localize(s.title,lang)}</h3><p>{localize(s.description,lang)}</p><div className="card-actions">
      <Link className="btn secondary" href={'/schemes/'+s.id}>{hi?'विवरण देखें':'View details'}</Link>
      <a className="portal-link" href={s.url} target="_blank" rel="noopener noreferrer">{hi?'आधिकारिक पोर्टल':'Official portal'} ↗</a>
     </div>
    </article>)}</div>
   </section>}
   {tab==='news'&&<div className="grid">{matches.news.map(n=><article className="card opportunity-card" key={n.url}>
    <span className="scheme-level">PIB</span><h3>{n.title}</h3><p>{date(n.published,hi)}</p>
    {n.summary&&<details><summary>{hi?'सूचना का विवरण':'Announcement details'}</summary><p>{n.summary}</p></details>}
    <a className="portal-link" href={n.url} target="_blank" rel="noopener noreferrer">{hi?'पूरी सूचना':'Read announcement'} ↗</a>
   </article>)}</div>}
   {!matches[tab].length&&<div className="notice"><p>{hi?'इस फ़िल्टर में कोई सूची उपलब्ध नहीं है। नीचे स्रोत देखें या प्रोफ़ाइल फ़िल्टर हटाएँ।':'No entries are available for these filters. Check source status below or turn off the profile filter.'}</p></div>}
   <section className="source-status"><h2>{hi?'स्रोत की स्थिति':'Source status'}</h2>
    <p>{hi?'स्रोत हर 15 मिनट में जाँचे जाते हैं जब यह पेज खुला हो।':'Sources refresh every 15 minutes while this page is open.'}</p>
    <div className="source-list">{feed.sources.map(s=><div key={s.id}><a href={s.browse_url||s.url} target="_blank" rel="noopener noreferrer">{s.name} ↗</a>
     <span>{({live:hi?'जानकारी मिली':'Loaded',stale:hi?'पुरानी प्रति':'Cached copy',no_items:hi?'कोई सूची नहीं मिली':'No entries parsed',unavailable:hi?'उपलब्ध नहीं':'Unavailable'} as Record<string,string>)[s.status]||s.status}</span>
     {s.reason&&<small>{s.reason==='connection'?(hi?'नेटवर्क से संपर्क नहीं हो सका':'Connection failed'):s.reason==='timeout'?(hi?'समय सीमा पूरी हुई':'Request timed out'):s.reason==='layout'?(hi?'पेज का प्रारूप बदल सकता है':'Page format could not be read'):s.reason.startsWith('http_')?'HTTP '+s.reason.slice(5):s.reason}</small>}
     <small>{date(s.checked_at,hi,true)}</small></div>)}</div>
   </section>
  </>}
  <section className="source-status"><h2>{hi?'अन्य भर्ती पोर्टल':'More recruitment portals'}</h2>
   <p>{hi?'इन पोर्टल पर नवीनतम विज्ञापन सीधे देखें।':'Browse the latest notices directly on these official portals.'}</p>
   <div className="source-list">{[
    ['UPSC','https://www.upsc.gov.in/active-examinations/'],
    ['UPPSC','https://uppsc.up.nic.in/CandidatePages/Notifications.aspx'],
    ['SSC','https://ssc.gov.in/home/notice-board'],
    ['Railway Recruitment Board, Chandigarh','https://www.rrbcdg.gov.in/'],
    ['National Career Service','https://ncs.gov.in/job-listing?isGovernmentJob=true']
   ].map(([name,url])=><div key={name}><a href={url} target="_blank" rel="noopener noreferrer">{name} ↗</a></div>)}</div>
  </section>
  <aside className="notice">{hi?'यह सूची सभी सरकारी भर्तियों और योजनाओं को शामिल नहीं करती। अंतिम पात्रता और तारीख आधिकारिक पोर्टल से जाँचें।':'Coverage depends on the listed sources. Check the official portal for final eligibility, dates and application steps.'}</aside>
 </>;
}
