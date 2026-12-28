"use client";
import {useCallback,useEffect,useMemo,useState} from "react";
import Link from "next/link";
import {api} from "../../lib/api";
import {profileId} from "../../lib/session";
import {useLanguage} from "../../components/UI";
import {localizeError} from "../../lib/localize";

type Job={title:string;source:string;notice_url:string;apply_url?:string;deadline?:string|null;published?:string|null;match:string};
type Scheme={slug:string;title:string;url:string;source:string;relevant:boolean};
type News={title:string;url:string;source:string;published?:string|null;relevant:boolean;summary?:string};
type Notice={title:string;url:string;source:string;published?:string|null};
type Feed={jobs:Job[];schemes:Scheme[];news:News[];notices?:Notice[];
 saved_schemes?:{id:string;title:string;description:string;url:string;relevant:boolean}[];
 sources:{id:string;name:string;url:string;status:string;checked_at:string}[];profile_missing?:boolean};
type Kind="job"|"scheme"|"notice"|"news";
type Entry={id:string;kind:Kind;title:string;url:string;source:string;date?:string|null;deadline?:string|null;
 description?:string;personal?:boolean;apply?:string};
const topics=[
 {id:"education",en:"Education",hi:"शिक्षा",pattern:/scholar|education|student|school|college|शिक्षा|छात्र/i},
 {id:"jobs",en:"Jobs and skills",hi:"नौकरी और कौशल",pattern:/recruit|vacanc|exam|employment|job|skill|apprentice|नौकरी/i},
 {id:"health",en:"Health",hi:"स्वास्थ्य",pattern:/health|ayushman|hospital|medical|insurance|स्वास्थ्य/i},
 {id:"agriculture",en:"Agriculture",hi:"कृषि",pattern:/farm|agricultur|kisan|crop|dairy|किसान/i},
 {id:"women",en:"Women and children",hi:"महिला और बच्चे",pattern:/women|woman|girl|child|mother|महिला/i},
 {id:"housing",en:"Housing",hi:"आवास",pattern:/housing|house|shelter|awas|आवास/i},
 {id:"pension",en:"Pensions and welfare",hi:"पेंशन और कल्याण",pattern:/pension|disability|welfare|widow|divyang|पेंशन/i},
 {id:"business",en:"Business",hi:"व्यवसाय",pattern:/business|enterprise|msme|entrepreneur|industry|व्यवसाय/i}
];
function topic(e:Entry){return topics.find(t=>t.pattern.test(e.title))?.id||"other"}
function entries(feed:Feed):Entry[]{
 const all:Entry[]=[
 ...feed.jobs.map(j=>({id:"job:"+j.notice_url+":"+j.title,kind:"job" as const,title:j.title,url:j.notice_url,
  source:j.source,date:j.published,deadline:j.deadline,personal:j.match==="education_match",apply:j.apply_url})),
 ...(feed.notices||[]).map(n=>({id:"notice:"+n.url,kind:"notice" as const,title:n.title,url:n.url,source:n.source,date:n.published})),
 ...feed.schemes.map(s=>({id:"scheme:"+s.url,kind:"scheme" as const,title:s.title,url:s.url,source:s.source,personal:s.relevant})),
 ...(feed.saved_schemes||[]).map(s=>({id:"local:"+s.id,kind:"scheme" as const,title:s.title,url:"/schemes/"+s.id,
  source:"SchemeSaathi",description:s.description,personal:s.relevant})),
 ...feed.news.map(n=>({id:"news:"+n.url,kind:"news" as const,title:n.title,url:n.url,source:n.source,
  date:n.published,description:n.summary,personal:n.relevant}))
 ];
 const seen=new Set<string>();
 return all.filter(e=>{if(seen.has(e.id))return false;seen.add(e.id);return true});
}
export default function Discover(){
 const {lang}=useLanguage();const hi=lang==="hi";
 const [feed,setFeed]=useState<Feed|null>(null);
 const [error,setError]=useState("");const [busy,setBusy]=useState(false);
 const [kind,setKind]=useState("all");const [category,setCategory]=useState("all");
 const [source,setSource]=useState("all");const [query,setQuery]=useState("");
 const [sort,setSort]=useState("recent");const [personal,setPersonal]=useState(false);
 const [windowFilter,setWindowFilter]=useState("all");
 const [hasProfile,setHasProfile]=useState(false);const [saved,setSaved]=useState<Entry[]>([]);
 const [limit,setLimit]=useState(24);
 const load=useCallback(async(force=false)=>{
  setBusy(true);setError("");
  try{
   const id=profileId();setHasProfile(!!id);
   const params=new URLSearchParams();
   if(id)params.set("profile_id",id);
   if(force)params.set("refresh","true");
   const data=await api<Feed>("/opportunities?"+params.toString());
   setFeed(data);if(data.profile_missing){setHasProfile(false);setPersonal(false)}
  }catch(e){setError(localizeError(String(e),lang))}finally{setBusy(false)}
 },[lang]);
 useEffect(()=>{
  void load();
  const timer=window.setInterval(()=>void load(),15*60*1000);
  return()=>window.clearInterval(timer);
 },[load]);
 useEffect(()=>{
  try{const value=JSON.parse(localStorage.getItem("discovery-bookmarks")||"[]");if(Array.isArray(value))setSaved(value)}catch{}
 },[]);
 useEffect(()=>setLimit(24),[kind,category,source,query,sort,personal,windowFilter]);
 function toggle(e:Entry){
  const next=saved.some(s=>s.id===e.id)?saved.filter(s=>s.id!==e.id):[...saved,e];
  setSaved(next);localStorage.setItem("discovery-bookmarks",JSON.stringify(next));
 }
 const all=useMemo(()=>feed?entries(feed):[],[feed]);
 const sources=useMemo(()=>Array.from(new Set(all.map(e=>e.source))).sort(),[all]);
 const filtered=useMemo(()=>{
  const q=query.trim().toLowerCase();
  const now=Date.now();
  function inWindow(e:Entry){
   if(windowFilter==="all")return true;
   if(windowFilter==="closing"){
    const deadline=e.deadline?Date.parse(e.deadline):NaN;
    return deadline>=now&&deadline<=now+7*86400000;
   }
   const published=e.date?Date.parse(e.date):NaN;
   return published>=now-30*86400000&&published<=now+86400000;
  }
  return (kind==="saved"?saved:all).filter(e=>
   (kind==="all"||kind==="saved"||e.kind===kind)&&
   (category==="all"||topic(e)===category)&&(source==="all"||e.source===source)&&
   (!personal||e.personal)&&inWindow(e)&&(e.title+" "+e.source+" "+(e.description||"")).toLowerCase().includes(q)
  ).sort((a,b)=>sort==="title"?a.title.localeCompare(b.title):sort==="deadline"?
   (a.deadline||"9999").localeCompare(b.deadline||"9999"):
   (b.date||"").localeCompare(a.date||""));
 },[all,saved,kind,category,source,personal,query,sort,windowFilter]);
 const kinds=[["all","All","सभी"],["job","Jobs","नौकरियाँ"],["scheme","Schemes and benefits","योजनाएँ और सुविधाएँ"],
  ["notice","Recruitment notices","भर्ती सूचनाएँ"],["news","Announcements","घोषणाएँ"],["saved","Bookmarks","बुकमार्क"]];
 function reset(){setKind("all");setCategory("all");setSource("all");setQuery("");setPersonal(false);setSort("recent");setWindowFilter("all")}
 function date(v:string){const d=new Date(v);return Number.isNaN(d.getTime())?v:d.toLocaleDateString(hi?"hi-IN":"en-IN",{timeZone:"Asia/Kolkata"})}
 return <>
  <div className="page-heading"><span className="section-kicker">{hi?"सरकारी अवसर":"PUBLIC OPPORTUNITIES"}</span>
   <h1>{hi?"नौकरियाँ और सरकारी सुविधाएँ खोजें":"Discover jobs and government benefits"}</h1>
   <p>{hi?"भर्ती, योजनाएँ और नई घोषणाएँ एक जगह खोजें। आवेदन की शर्तें आधिकारिक नोटिस में जाँचें।":"Search recruitment listings, schemes and public announcements in one place. Confirm application details in the official notice."}</p>
  </div>
  <div className="feed-controls">
   <div className="feed-tabs" role="group" aria-label={hi?"प्रकार":"Listing type"}>{kinds.map(([id,en,h])=>
    <button key={id} aria-pressed={kind===id} onClick={()=>{setKind(id);setSource("all");setPersonal(false)}}>{hi?h:en}{id==="saved"?" · "+saved.length:""}</button>)}</div>
   <label className="search-field">{hi?"खोजें":"Search"}<input type="search" value={query} onChange={e=>setQuery(e.target.value)}
    placeholder={hi?"नाम या विभाग":"Title or department"}/></label>
   <div className="filter-row">
    <label>{hi?"विषय":"Topic"}<select value={category} onChange={e=>setCategory(e.target.value)}>
     <option value="all">{hi?"सभी":"All"}</option>{topics.map(t=><option key={t.id} value={t.id}>{hi?t.hi:t.en}</option>)}
     <option value="other">{hi?"अन्य":"Other"}</option></select></label>
    <label>{hi?"स्रोत":"Source"}<select value={source} onChange={e=>setSource(e.target.value)}>
     <option value="all">{hi?"सभी":"All"}</option>{sources.map(s=><option key={s}>{s}</option>)}</select></label>
    <label>{hi?"क्रम":"Sort"}<select value={sort} onChange={e=>setSort(e.target.value)}>
     <option value="recent">{hi?"नई तारीख पहले":"Latest dated first"}</option>
     <option value="deadline">{hi?"अंतिम तारीख":"Deadline"}</option><option value="title">{hi?"नाम":"Title"}</option></select></label>
    <label>{hi?"समय":"Date range"}<select value={windowFilter} onChange={e=>setWindowFilter(e.target.value)}>
     <option value="all">{hi?"सभी तारीखें":"All dates"}</option>
     <option value="recent">{hi?"पिछले 30 दिन":"Published in the last 30 days"}</option>
     <option value="closing">{hi?"अगले 7 दिन में अंतिम तारीख":"Closing in 7 days"}</option></select></label>
   </div>
   <div className="row"><label><input type="checkbox" checked={personal} disabled={!hasProfile} onChange={e=>setPersonal(e.target.checked)}/>
    {" "}{hi?"मेरी प्रोफ़ाइल से संबंधित":"Related to my profile"}</label>
    <Link href="/profile" className="text-link">{hi?"प्रोफ़ाइल बदलें":"Edit profile"}</Link>
    <button className="chip" onClick={reset}>{hi?"फ़िल्टर हटाएँ":"Clear filters"}</button>
    <button className="btn secondary" disabled={busy} onClick={()=>void load(true)}>{busy?(hi?"लोड हो रहा है…":"Loading…"):(hi?"स्रोत ताज़ा करें":"Refresh sources")}</button></div>
  </div>
  {error&&<p role="alert" className="form-error">{error}</p>}
  {!feed&&!error&&<p role="status">{hi?"सूचियाँ आ रही हैं…":"Loading listings…"}</p>}
  {(feed||kind==="saved")&&<>
   {feed?.profile_missing&&<p className="notice">{hi?"प्रोफ़ाइल नहीं मिली।":"Your saved profile was not found."} <Link href="/profile">{hi?"प्रोफ़ाइल खोलें":"Open profile"}</Link></p>}
   <p role="status">{filtered.length} {hi?"परिणाम":"results"}</p>
   {!filtered.length&&<p className="notice">{hi?"कोई परिणाम नहीं मिला। फ़िल्टर बदलें या स्रोत ताज़ा करें।":"No matching listings. Change the filters or refresh sources."}</p>}
   <div className="grid">{filtered.slice(0,limit).map(e=><article className="card opportunity-card" key={e.id}>
    <div className="card-tags"><span className="scheme-level">{e.source}</span><span className="badge">{kinds.find(k=>k[0]===e.kind)?.[hi?2:1]}</span></div>
    <h3>{e.title}</h3>
    {e.description&&<p>{e.description.length>240?e.description.slice(0,240)+"…":e.description}</p>}
    {e.date&&<p>{hi?"प्रकाशित":"Published"} · {date(e.date)}</p>}
    {e.deadline&&<p>{hi?"अंतिम तारीख":"Deadline"} · {date(e.deadline)}</p>}
    {!e.date&&!e.deadline&&<p>{hi?"तारीख मूल स्रोत में देखें।":"Check the source for dates."}</p>}
    <div className="card-actions">{e.url.startsWith("/")?<Link className="btn secondary" href={e.url}>{hi?"विवरण":"Details"}</Link>:
     <a className="btn secondary" href={e.url} target="_blank" rel="noopener noreferrer">{hi?"स्रोत खोलें":"Open source"} ↗</a>}
     {e.apply&&<a className="portal-link" href={e.apply} target="_blank" rel="noopener noreferrer">{hi?"आवेदन पोर्टल":"Application portal"} ↗</a>}
     <button className="chip" aria-pressed={saved.some(s=>s.id===e.id)} onClick={()=>toggle(e)}>
      {saved.some(s=>s.id===e.id)?(hi?"सहेजा गया":"Bookmarked"):(hi?"बुकमार्क करें":"Bookmark")}</button></div>
   </article>)}</div>
   {filtered.length>limit&&<button className="btn secondary" onClick={()=>setLimit(v=>v+24)}>{hi?"और दिखाएँ":"Show more"}</button>}
  </>}
  {feed&&<section className="source-status"><h2>{hi?"स्रोत की स्थिति":"Source status"}</h2>
   <p>{hi?"कुछ पोर्टल उपलब्ध न होने पर सूची अधूरी हो सकती है।":"Coverage depends on source availability. Notices may include exam updates and closed applications."}</p>
   <div className="source-list">{feed.sources.map(s=><div key={s.id}><a href={s.url} target="_blank" rel="noopener noreferrer">{s.name} ↗</a>
    <span>{({live:hi?"लोड हुआ":"Loaded",stale:hi?"पुरानी प्रति":"Cached",no_items:hi?"सूची नहीं मिली":"No entries parsed",unavailable:hi?"उपलब्ध नहीं":"Unavailable"} as Record<string,string>)[s.status]||s.status}</span>
    <small>{date(s.checked_at)}</small></div>)}</div>
  </section>}
  <p><Link className="text-link" href="/opportunities">{hi?"अवसर पेज":"Open opportunities page"} →</Link></p>
 </>;
}
