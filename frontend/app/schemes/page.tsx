 "use client";
import {Suspense,useEffect,useMemo,useState} from 'react';
import {useSearchParams} from 'next/navigation';
import Link from 'next/link';
import {useLanguage,useLoad,LoadState,SchemeCard,Disclaimer} from '../../components/UI';
import {Icon} from '../../components/Icons';
import {api,ApiError} from '../../lib/api';
import {profileId} from '../../lib/session';
import {Scheme} from '../../lib/types';
import {Key} from '../../lib/i18n';
import {localize} from '../../lib/localize';
type PortalCheck={checked_at:string;url:string;listed_scheme_ids:string[]};
const levels=['class_9','class_10','class_11','class_12','undergraduate','postgraduate'] as const;
export default function Schemes(){
 return <Suspense fallback={<p role="status">Loading…</p>}><SchemeLibrary/></Suspense>;
}
function SchemeLibrary(){
 const searchParams=useSearchParams();
 const queryString=searchParams.toString();
 const {t,lang}=useLanguage();
 const [portal,setPortal]=useState<PortalCheck|null>(null);
 const [portalError,setPortalError]=useState(false);
 const [checking,setChecking]=useState(false);
 const [mode,setMode]=useState<{id:string|null;level:string}|null>(null);
 const [query,setQuery]=useState('');
 const [level,setLevel]=useState('');
 const [status,setStatus]=useState('');
 const [category,setCategory]=useState('');
 const [missingProfile,setMissingProfile]=useState(false);
 const [selected,setSelected]=useState<string[]>([]);
 useEffect(()=>{
  const params=new URLSearchParams(queryString);
  const selected=params.get('level')||'';
  const valid=levels.includes(selected as typeof levels[number])?selected:'';
  const forProfile=params.get('for')==='me'&&!valid;
  const id=forProfile?profileId():null;
  setMissingProfile(forProfile&&!id);
  setLevel(valid);setMode({id,level:valid});
 },[queryString]);
 useEffect(()=>{
  try{setSelected(JSON.parse(localStorage.getItem('compare-schemes')||'[]'))}catch{setSelected([])}
 },[]);
 function toggleCompare(id:string){
  const next=selected.includes(id)?selected.filter(v=>v!==id):selected.length<3?[...selected,id]:selected;
  setSelected(next);localStorage.setItem('compare-schemes',JSON.stringify(next));
 }
 const {data,error}=useLoad(()=>!mode?Promise.resolve(null):mode.id?
  api<Scheme[]>('/schemes/recommend','POST',{profile_id:mode.id}).catch(e=>{
   if(e instanceof ApiError&&e.status===404){setMissingProfile(true);setMode({id:null,level:mode.level});return null}
   throw e;
  }):api<Scheme[]>('/schemes'),[mode]);
 const filtered=useMemo(()=> (data||[]).filter(s=>{
  const hay=[s.scheme_name,s.scheme_name_hi,localize(s.scheme_name,'hi'),s.department,localize(s.department,'hi'),s.description,s.description_hi].join(' ').toLowerCase();
  return hay.includes(query.trim().toLowerCase())&&(!level||s.discovery_levels?.includes(level))&&(!status||s.verification_status===status)&&(!category||s.category===category);
 }),[data,query,level,status,category]);
 async function refresh(){
  setChecking(true);setPortalError(false);
  try{setPortal(await api<PortalCheck>('/portal/refresh','POST'))}catch{setPortalError(true)}finally{setChecking(false)}
 }
 function showAll(){setMode({id:null,level:''});setLevel('');setStatus('');setCategory('');setQuery('');window.history.replaceState(null,'','/schemes')}
 const copy=lang==='hi'?{intro:'छात्रवृत्तियाँ खोजें, फ़िल्टर करें और उनके स्रोत देखें।',search:'योजना या विभाग खोजें',level:'शिक्षा स्तर',status:'सत्यापन स्थिति',all:'सभी',none:'कोई योजना नहीं मिली। फ़िल्टर बदलकर देखें।',matches:'योजनाएँ मिलीं',allMode:'सभी योजनाएँ देखें'}:
  {intro:'Search scholarships, narrow your choices, and explore the sources.',search:'Search schemes or departments',level:'Education level',status:'Verification status',all:'All',none:'No schemes match these filters. Try changing your search.',matches:'schemes found',allMode:'Browse all schemes'};
 return <>
  <div className="page-heading"><span className="section-kicker">{mode?.id?(lang==='hi'?'आपके लिए':'FOR YOU'):(lang==='hi'?'योजना सूची':'SCHEME LIBRARY')}</span><h1>{mode?.id?(lang==='hi'?'आपके लिए योजना सुझाव':'Your scheme matches'):t('schemes')}</h1><p>{mode?.id?(lang==='hi'?'आपकी प्रोफ़ाइल के आधार पर प्रारंभिक सुझाव। आवेदन से पहले पोर्टल पर शर्तें जाँचें।':'Suggestions based on your profile. Confirm current eligibility and application dates on the official portal.'):copy.intro}</p></div>
  {missingProfile&&<div className="notice" role="status">{lang==='hi'?'सहेजी गई प्रोफ़ाइल नहीं मिली।':'Your saved profile could not be found.'} <Link href="/profile">{t('profileLink')}</Link></div>}
  <div className="filter-panel">
   <label className="search-field"><Icon name="search"/><input type="search" placeholder={copy.search} aria-label={copy.search} value={query} onChange={e=>setQuery(e.target.value)}/></label>
   <div className="filter-row">
    <label>{lang==='hi'?'श्रेणी':'Category'}<select value={category} onChange={e=>setCategory(e.target.value)}><option value="">{copy.all}</option><option value="education">{lang==='hi'?'शिक्षा':'Education'}</option><option value="agriculture">{lang==='hi'?'कृषि':'Agriculture'}</option><option value="business">{lang==='hi'?'व्यवसाय':'Business'}</option></select></label>
    <label>{copy.level}<select value={level} onChange={e=>{setLevel(e.target.value)}}><option value="">{copy.all}</option>{levels.map(l=><option key={l} value={l}>{t(l as Key)}</option>)}</select></label>
    <label>{copy.status}<select value={status} onChange={e=>setStatus(e.target.value)}><option value="">{copy.all}</option><option value="verified">{t('verified')}</option><option value="pending">{t('pending')}</option></select></label>
   </div>
  </div>
  <div className="section-heading results-heading"><p aria-live="polite">{filtered.length} {copy.matches}</p><div className="row"><Link className="text-link" href="/profile">{t('profileLink')}</Link>{(mode?.id||level||status||category||query)&&<button className="chip" onClick={showAll}>{lang==='hi'?'फ़िल्टर हटाएं':'Clear filters'}</button>}</div></div>
  <div className="compare-bar"><div><strong>{lang==='hi'?'योजनाओं की तुलना':'Compare schemes'}</strong><p>{lang==='hi'?'तुलना के लिए अधिकतम 3 योजनाएँ चुनें।':'Select up to 3 schemes to compare their details.'}</p></div><Link className={'btn '+(!selected.length?'secondary':'')} href="/compare">{lang==='hi'?'तुलना देखें':'View comparison'} · {selected.length}/3</Link></div>
  {error||data===null?<LoadState error={error}/>:filtered.length?<div className="grid">{filtered.map(s=><div className="scheme-result" key={s.id}><SchemeCard scheme={s}/><button className="compare-select" aria-pressed={selected.includes(s.id)} disabled={selected.length>=3&&!selected.includes(s.id)} onClick={()=>toggleCompare(s.id)}>{selected.includes(s.id)?(lang==='hi'?'✓ चुना गया':'✓ Selected'):(lang==='hi'?'+ तुलना में जोड़ें':'+ Add to comparison')}</button>{portal?.listed_scheme_ids.includes(s.id)&&<p>{t('portalChecked')} · NSP</p>}</div>)}</div>:<div className="notice"><p>{mode?.id?t('noMatches'):copy.none}</p><button className="btn secondary" onClick={showAll}>{copy.allMode}</button> {mode?.id&&<Link className="text-link" href="/profile">{t('profileLink')}</Link>}</div>}
  <div className="notice portal-panel"><button className="btn secondary" onClick={refresh} disabled={checking}>{checking?t('loading'):t('refreshPortal')}</button><p>{t('portalNote')}</p>{portal&&<p role="status">{t('portalChecked')} · {new Date(portal.checked_at).toLocaleString()} · <a href={portal.url} target="_blank" rel="noopener noreferrer">{t('portal')}</a></p>}{portalError&&<p role="alert">{t('portalUnavailable')}</p>}</div>
  <Disclaimer/>
 </>;
}
