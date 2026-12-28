"use client";
import {useEffect,useRef,useState} from 'react';
import Link from 'next/link';
import {useLanguage} from '../../components/UI';
import {Icon} from '../../components/Icons';
import {api} from '../../lib/api';
import {profileId} from '../../lib/session';
import {localizeError} from '../../lib/localize';

const qualifications=['no_formal','class_5','class_8','class_10','class_12','diploma','graduate','postgraduate'] as const;
const subjects=['general','engineering','law','medical','other'] as const;
type Qualification=typeof qualifications[number];
type Subject=typeof subjects[number];
type Choices={qualification:Qualification;subject:Subject|''};
type Job={title:string;source:string;notice_url:string;apply_url:string|null;deadline:string|null;published?:string|null;education_match:'match'|'review';source_status:string};
type Source={id:string;name:string;url:string;status:string;reason?:string|null};
type Feed={jobs:Job[];sources:Source[]};

function OrganizationLinks({url,hi}:{url:string;hi:boolean}){
 const [links,setLinks]=useState<Record<string,string>|null>(null);
 const [busy,setBusy]=useState(false);const [failed,setFailed]=useState(false);
 async function find(){
  setBusy(true);setFailed(false);
  try{
   const path=new URL(url).pathname;
   setLinks(await api<Record<string,string>>('/student-jobs/sarkari-result/links?'+new URLSearchParams({path})));
  }catch{setFailed(true)}finally{setBusy(false)}
 }
 return <div className="feed-detail">
  {!links&&<button className="btn secondary" disabled={busy} onClick={()=>void find()}>{busy?(hi?'खोज रहे हैं…':'Finding links…'):(hi?'संस्था के लिंक खोजें':'Find organization links')}</button>}
  {failed&&<p role="alert">{hi?'लिंक नहीं मिले। मूल सूची में जाँचें।':'Links could not be loaded. Check the source listing.'}</p>}
  {links&&Object.keys(links).length===0&&<p>{hi?'सीधा लिंक नहीं मिला। स्रोत सूची देखें।':'No direct organization link found. Open the source listing.'}</p>}
  {links&&<div className="card-actions">{Object.entries(links).map(([kind,href])=><a className="portal-link" key={kind} href={href} target="_blank" rel="noopener noreferrer">
   {({apply:hi?'आवेदन':'Apply',notice:hi?'अधिसूचना':'Notification',website:hi?'संस्था की वेबसाइट':'Organization website'} as Record<string,string>)[kind]||kind} ↗</a>)}</div>}
 </div>
}

export default function StudentJobs(){
 const {lang}=useLanguage();const hi=lang==='hi';
 const [qualification,setQualification]=useState<Qualification|''>('');
 const [subject,setSubject]=useState<Subject|''>('');
 const [choices,setChoices]=useState<Choices|null>(null);
 const [feed,setFeed]=useState<Feed|null>(null);
 const [busy,setBusy]=useState(false);const [error,setError]=useState('');
 const [showReview,setShowReview]=useState(false);
 const [sarkariLimit,setSarkariLimit]=useState(8);
 const requestId=useRef(0);
 const qLabels=hi?['औपचारिक पढ़ाई नहीं / कक्षा 5 से कम','कक्षा 5','कक्षा 8','कक्षा 10','कक्षा 12','डिप्लोमा','स्नातक','स्नातकोत्तर']:
  ['No formal schooling / below Class 5','Class 5','Class 8','Class 10','Class 12','Diploma','Graduate','Postgraduate'];
 const sLabels=hi?['सामान्य','इंजीनियरिंग','कानून','चिकित्सा','अन्य']:['General','Engineering','Law','Medical','Other'];
 useEffect(()=>{
  let active=true;
  function useChoices(q:unknown,s:unknown){
   if(!active||!qualifications.includes(q as Qualification))return false;
   const next={qualification:q as Qualification,subject:subjects.includes(s as Subject)?s as Subject:'' as const};
   setQualification(next.qualification);setSubject(next.subject);setChoices(next);return true;
  }
  try{
   const saved=JSON.parse(localStorage.getItem('student-job-education')||'null');
   if(saved&&useChoices(saved.qualification,saved.subject))return()=>{active=false};
  }catch{}
  const id=profileId();
  if(id)api<Record<string,unknown>>('/profile/'+id).then(p=>useChoices(p.highest_qualification,p.study_stream)).catch(()=>{});
  return()=>{active=false};
 },[]);
 async function load(selected:Choices,refresh=false){
  const id=++requestId.current;setBusy(true);setError('');setFeed(null);
  try{
   const params=new URLSearchParams({qualification:selected.qualification});
   if(selected.subject)params.set('subject',selected.subject);
   if(refresh)params.set('refresh','true');
   const result=await api<Feed>('/student-jobs?'+params.toString());
   if(id===requestId.current)setFeed(result);
  }catch(e){if(id===requestId.current)setError(localizeError(String(e),lang))}
  finally{if(id===requestId.current)setBusy(false)}
 }
 useEffect(()=>{if(choices)void load(choices);return()=>{requestId.current++}},[choices,lang]);
 function submit(e:React.FormEvent){
  e.preventDefault();if(!qualification)return;
  const next={qualification,subject};localStorage.setItem('student-job-education',JSON.stringify(next));setChoices(next);
 }
 function date(value:string){
  const d=new Date(value);
  return Number.isNaN(d.getTime())?'—':d.toLocaleDateString(hi?'hi-IN':'en-IN',{timeZone:'Asia/Kolkata',day:'numeric',month:'short',year:'numeric'});
 }
 const matches=feed?.jobs.filter(j=>j.education_match==='match'&&j.source!=='Sarkari Result')||[];
 const review=feed?.jobs.filter(j=>j.education_match==='review'&&j.source!=='Sarkari Result')||[];
 const sarkari=feed?.jobs.filter(j=>j.source==='Sarkari Result')||[];
 function card(j:Job){
  return <article className="card opportunity-card" key={j.source+j.title}>
   <div className="card-tags"><span className="scheme-level">{j.source}</span>
    <span className="badge">{j.education_match==='match'?(hi?'शिक्षा का प्रारंभिक मिलान':'Broad education match'):(hi?'योग्यता जाँचें':'Review qualifications')}</span></div>
   <h3>{j.title}</h3>
   <p>{j.deadline?(hi?'आवेदन की अंतिम तारीख':'Application deadline')+' · '+date(j.deadline):(hi?'अंतिम तारीख आधिकारिक नोटिस में जाँचें।':'Check the official notice for the deadline.')}</p>
   {j.published&&<p>{hi?'विज्ञापन की तारीख':'Advertisement date'} · {date(j.published)}</p>}
   {j.source_status==='stale'&&<p className="match-note">{hi?'स्रोत की पुरानी प्रति। नोटिस में तारीख जाँचें।':'Cached listing. Confirm the deadline in the notice.'}</p>}
   <div className="card-actions"><a className="btn secondary" href={j.notice_url} target="_blank" rel="noopener noreferrer">{j.source==='Sarkari Result'?(hi?'स्रोत सूची':'Source listing'):(hi?'आधिकारिक नोटिस':'Official notice')} ↗</a>
    {j.apply_url&&<a className="btn" href={j.apply_url} target="_blank" rel="noopener noreferrer">{hi?'आवेदन पोर्टल':'Application portal'} ↗</a>}
    {j.source==='UPPSC'&&<a className="portal-link" href="https://otr.pariksha.nic.in/" target="_blank" rel="noopener noreferrer">{hi?'एक बार पंजीकरण':'One-time registration'} ↗</a>}</div>
   {j.source==='Sarkari Result'&&<OrganizationLinks url={j.notice_url} hi={hi}/>}
  </article>;
 }
 return <div className="student-jobs-page">
  <div className="page-heading"><span className="section-kicker">{hi?'विद्यार्थियों के लिए':'STUDENT JOBS'}</span>
   <h1>{hi?'अपनी शिक्षा के अनुसार सरकारी नौकरियाँ':'Government jobs for your education'}</h1>
   <p>{hi?'अपनी पूरी की गई शिक्षा चुनें और नई या आगामी भर्ती सूचनाएँ देखें।':'Select your highest completed qualification to see recent notices and upcoming deadlines.'}</p></div>
  <form className="card student-job-form" onSubmit={submit}>
   <div className="student-form-heading">
    <span className="icon-tile tone-0"><Icon name="graduation"/></span>
    <div><h2>{hi?'अपनी योग्यता चुनें':'Your qualifications'}</h2>
     <p>{hi?'मिलती-जुलती भर्तियाँ देखने के लिए जानकारी भरें।':'Choose your education to personalize the listings.'}</p></div>
   </div>
   <div className="form-grid">
    <label>{hi?'उच्चतम पूर्ण योग्यता':'Highest completed qualification'}
     <select required value={qualification} onChange={e=>setQualification(e.target.value as Qualification|'')}>
      <option value="">{hi?'योग्यता चुनें':'Select qualification'}</option>
      {qualifications.map((q,i)=><option value={q} key={q}>{qLabels[i]}</option>)}
     </select></label>
    <label>{hi?'विषय (वैकल्पिक)':'Subject (optional)'}
     <select value={subject} onChange={e=>setSubject(e.target.value as Subject|'')}>
      <option value="">{hi?'चुनें':'Select subject'}</option>
      {subjects.map((s,i)=><option value={s} key={s}>{sLabels[i]}</option>)}
     </select></label>
   </div>
   <button className="btn" disabled={busy}>{hi?'नौकरियाँ खोजें':'Find jobs'} <Icon name="arrow" size={18}/></button>
  </form>
  <aside className="notice">{hi?'मिलान केवल शिक्षा के आधार पर है। उम्र, विषय, आरक्षण और अन्य शर्तें आधिकारिक नोटिस में जाँचें। सूचनाओं के शीर्षक मूल भाषा में हैं।':'Matches use broad education hints. Check age, subject and other requirements in the official notice. Listing titles appear in their original language.'}</aside>
  {choices&&<section aria-live="polite">
   <div className="section-heading"><div><h2>{hi?'हाल की और आगामी भर्तियाँ':'Recent and upcoming notices'}</h2>
    <p>{hi?'UPSC, UPPSC और Sarkari Result की उपलब्ध सूचनाएँ। स्रोत की तारीख और शर्तें जाँचें।':'Available UPSC, UPPSC and Sarkari Result listings. Check dates and requirements at the source.'}</p></div>
    <button className="btn secondary" disabled={busy} onClick={()=>void load(choices,true)}>{hi?'ताज़ा करें':'Refresh'}</button></div>
   {busy&&<p role="status">{hi?'सूचनाएँ आ रही हैं…':'Loading listings…'}</p>}
   {error&&<p className="form-error" role="alert">{error}</p>}
   {feed&&<>
    {matches.length>0&&<div className="grid">{matches.map(card)}</div>}
    {!matches.length&&<p className="notice">{hi?'अभी शिक्षा के आधार पर कोई स्पष्ट मिलान नहीं मिला। नीचे अन्य सूचनाएँ और आधिकारिक पोर्टल देखें।':'No clear education matches found. Review other listings or the official portals below.'}</p>}
    {review.length>0&&<details className="notice" open={showReview} onToggle={e=>setShowReview(e.currentTarget.open)}>
     <summary>{hi?'अन्य सूचनाएँ जिनकी योग्यता जाँचनी है':'Other listings to review'} ({review.length})</summary>
     {showReview&&<div className="grid">{review.map(card)}</div>}
    </details>}
    {sarkari.length>0&&<section className="home-section">
     <h2>{hi?'Sarkari Result से सूचनाएँ':'Listings from Sarkari Result'}</h2>
     <p>{hi?'यह स्वतंत्र तृतीय-पक्ष स्रोत है। योग्यता और अंतिम तारीख संस्था के नोटिस से जाँचें।':'This is an independent third-party source. Confirm eligibility and deadlines with the recruiting organization.'}</p>
     <div className="grid">{sarkari.slice(0,sarkariLimit).map(card)}</div>
     {sarkariLimit<sarkari.length&&<button className="btn secondary" onClick={()=>setSarkariLimit(n=>n+8)}>{hi?'और सूचनाएँ देखें':'Show more listings'}</button>}
    </section>}
    <div className="source-list">{feed.sources.map(s=><div key={s.id}><a href={s.url} target="_blank" rel="noopener noreferrer">{s.name} ↗</a>
     <small>{({live:hi?'सूची मिली':'Listings loaded',stale:hi?'पुरानी प्रति':'Cached copy',no_items:hi?'सूची नहीं मिली':'No listings parsed',unavailable:hi?'स्रोत उपलब्ध नहीं':'Source unavailable'} as Record<string,string>)[s.status]||s.status}</small></div>)}</div>
   </>}
  </section>}
  <section className="home-section"><h2>{hi?'अन्य आधिकारिक भर्ती पोर्टल':'More official recruitment portals'}</h2>
   <p>{hi?'इन पोर्टल पर नवीनतम विज्ञापन और आवेदन देखें।':'Browse current advertisements and applications on these portals.'}</p>
   <div className="source-list">{[
    ['SSC','https://ssc.gov.in/home/notice-board'],
    ['Railway Recruitment Board, Chandigarh','https://www.rrbcdg.gov.in/'],
    ['National Career Service','https://ncs.gov.in/job-listing?isGovernmentJob=true']
   ].map(([name,url])=><div key={name}><a href={url} target="_blank" rel="noopener noreferrer">{name} ↗</a></div>)}</div>
   <p><Link className="text-link" href="/opportunities">{hi?'सभी अवसर देखें':'Explore all opportunities'} →</Link></p>
  </section>
 </div>;
}
