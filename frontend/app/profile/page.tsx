"use client";
import {useEffect,useState} from 'react';
import {useRouter} from 'next/navigation';
import Link from 'next/link';
import {useLanguage,Disclaimer} from '../../components/UI';
import {api,ApiError} from '../../lib/api';
import {Key} from '../../lib/i18n';
import {profileId} from '../../lib/session';
import {localize,localizeError} from '../../lib/localize';

const education=['class_9','class_10','class_11','class_12','undergraduate','postgraduate','other'];
const income=['below_1_lakh','1_to_2_lakh','2_to_5_lakh','above_5_lakh'];
const extraFields:[string,Key][]=[['regular_degree','regular'],['recognized_institution','recognized'],['other_scholarship','otherScholar'],['gap_after_class12','gap'],['first_year','first']];
const extraKeys=['application_stage','class12_percentile','cultivable_land','new_enterprise','highest_qualification','study_stream',...extraFields.map(([k])=>k)];
const defaults={state:'Uttar Pradesh',age:'',education_level:'',occupation:'student',family_income_range:'',annual_income:'',purpose:'education_scholarship',preferred_language:'en',name:''};
export default function Profile(){
 const {t,lang,setLang}=useLanguage();
 const router=useRouter();
 const [form,setForm]=useState<Record<string,string>>({...defaults,preferred_language:lang});
 const [extra,setExtra]=useState<Record<string,string>>({});
 const [existingId,setExistingId]=useState<string|null>(null);
 const [loading,setLoading]=useState(true);
 const [busy,setBusy]=useState(false);
 const [err,setErr]=useState('');
 const [loadFailed,setLoadFailed]=useState(false);
 const hi=lang==='hi';
 useEffect(()=>{
  let active=true;
  const id=profileId();
  if(!id){setLoading(false);return}
  api<Record<string,unknown>>('/profile/'+id).then(p=>{
   if(!active)return;
   setForm(Object.fromEntries(Object.keys(defaults).map(k=>[k,p[k]==null?'':String(p[k])])));
   setExtra(Object.fromEntries(extraKeys.map(k=>[k,p[k]==null?'':typeof p[k]==='boolean'?(p[k]?'yes':'no'):String(p[k])])));
   setExistingId(id);
  }).catch(e=>{
   if(!active)return;
   if(e instanceof ApiError&&e.status===404){
    if(localStorage.getItem('profile_id')===id)localStorage.removeItem('profile_id');
    setErr(localizeError('saved profile was not found',lang));
   }else{setErr(localizeError(String(e),lang));setLoadFailed(true)}
  }).finally(()=>{if(active)setLoading(false)});
  return()=>{active=false};
 },[]);
 const change=(k:string,v:string)=>setForm(f=>({...f,[k]:v,...(k==='family_income_range'?{annual_income:''}:{})}));
 function startNew(){setExistingId(null);setForm({...defaults,preferred_language:lang});setExtra({});setErr('');setLoadFailed(false)}
 async function submit(e:React.FormEvent){
  e.preventDefault();setErr('');setBusy(true);
  const higher=['undergraduate','postgraduate'].includes(form.education_level);
  try{
   const payload={...form,education_level:form.education_level||'other',age:Number(form.age),annual_income:form.annual_income!==''?Number(form.annual_income):null,
    highest_qualification:extra.highest_qualification||null,study_stream:extra.study_stream||null,
    cultivable_land:form.purpose==='agriculture_support'&&extra.cultivable_land?extra.cultivable_land==='yes':null,
    new_enterprise:form.purpose==='business_support'&&extra.new_enterprise?extra.new_enterprise==='yes':null,
    application_stage:higher?extra.application_stage||null:null,
    class12_percentile:higher&&extra.class12_percentile!==''&&extra.class12_percentile!=null?Number(extra.class12_percentile):null,
    ...Object.fromEntries(extraFields.map(([k])=>[k,higher&&extra[k]==='yes'?true:higher&&extra[k]==='no'?false:null]))};
   const p=await api<{id:string}>(existingId?'/profile/'+existingId:'/profile',existingId?'PUT':'POST',payload);
   localStorage.setItem('profile_id',p.id);
   setLang(form.preferred_language==='hi'?'hi':'en');
   router.push('/schemes?for=me');
  }catch(e){setErr(localizeError(String(e),lang))}finally{setBusy(false)}
 }
 const select=(key:string,label:string,options:string[],translated=true)=><label>{label}<select required value={form[key]||''} onChange={e=>change(key,e.target.value)}><option value="" disabled>—</option>{options.map(o=><option key={o} value={o}>{translated?t(o as Key):localize(o,lang)}</option>)}</select></label>;
 if(loading)return <p role="status">{t('loading')}</p>;
 return <div className="profile-layout">
  <div className="page-heading"><span className="section-kicker">{hi?'आपकी जानकारी':'YOUR PROFILE'}</span><h1>{hi?'अपनी जानकारी बताएँ':'Tell us about yourself'}</h1><p>{hi?'अपनी ज़रूरत और जानकारी दें। हम आपके लिए संबंधित योजनाओं के सुझाव दिखाएँगे।':'Share your needs and a few details to explore relevant government scheme suggestions.'}</p></div>
  <div className="profile-grid">
   <form className="card profile-form" onSubmit={submit}>
    <section><h2>{hi?'01 · बुनियादी जानकारी':'01 · About you'}</h2>
     <div className="form-grid">
      <label>{t('name')}<input maxLength={60} value={form.name} onChange={e=>change('name',e.target.value)} autoComplete="off"/></label>
      <label>{t('age')}<input type="number" min="10" max="60" required value={form.age} onChange={e=>change('age',e.target.value)}/></label>
      {select('state',t('state'),['Uttar Pradesh','Delhi','Bihar','Maharashtra','Other'],false)}
      {form.state!=='Uttar Pradesh'&&<p className="notice">{hi?'व्यक्तिगत योजना सुझाव अभी उत्तर प्रदेश के लिए उपलब्ध हैं। नौकरी के स्रोत अवसर पेज पर देखें।':'Personalized scheme suggestions currently cover Uttar Pradesh. Job sources are available on the Opportunities page.'}</p>}
      {select('preferred_language',t('language'),['en','hi'])}
     </div>
    </section>
    <section><h2>{hi?'02 · ज़रूरत और आय':'02 · Your needs and income'}</h2>
     <div className="form-grid">
      {form.purpose==='education_scholarship'&&select('education_level',t('education'),[...education])}
      {select('occupation',t('occupation'),['student','farmer','job_seeker','entrepreneur','other'])}
      <label>{t('exactIncome')}<input type="number" min="0" step="1" value={form.annual_income} onChange={e=>{const v=e.target.value;setForm(f=>({...f,annual_income:v,...(v!==''?{family_income_range:+v<=100000?'below_1_lakh':+v<=200000?'1_to_2_lakh':+v<=500000?'2_to_5_lakh':'above_5_lakh'}:{})}))}}/></label>
      {select('family_income_range',t('income'),[...income])}
      {select('purpose',t('purpose'),['education_scholarship','agriculture_support','business_support','skill_development','other'])}
      {(['agriculture_support','business_support'].includes(form.purpose))&&(()=>{
       const key=form.purpose==='agriculture_support'?'cultivable_land':'new_enterprise';
       return <label>{t(key==='cultivable_land'?'land':'enterprise')}<select value={extra[key]||''} onChange={e=>setExtra(v=>({...v,[key]:e.target.value}))}><option value="">{t('unsure')}</option><option value="yes">{t('yes')}</option><option value="no">{t('no')}</option></select></label>;
      })()}
     </div>
    </section>
    <section><details><summary>{hi?'03 · सरकारी नौकरी के लिए योग्यता':'03 · Qualifications for job updates'}</summary>
     <div className="form-grid">
      <label>{t('highestQualification')}<select value={extra.highest_qualification||''} onChange={e=>setExtra(v=>({...v,highest_qualification:e.target.value}))}>
       <option value="">{t('unsure')}</option>
       {(['class_10','class_12','graduate','postgraduate','diploma','other'] as const).map(v=><option key={v} value={v}>{v==='graduate'?(hi?'स्नातक':'Graduate'):v==='diploma'?'Diploma':t(v)}</option>)}
      </select></label>
      <label>{t('studyStream')}<select value={extra.study_stream||''} onChange={e=>setExtra(v=>({...v,study_stream:e.target.value}))}>
       <option value="">{t('unsure')}</option>
       {(['general','engineering','law','medical','other'] as const).map(v=><option key={v} value={v}>{({general:hi?'सामान्य':'General',engineering:hi?'इंजीनियरिंग':'Engineering',law:hi?'कानून':'Law',medical:hi?'चिकित्सा':'Medical',other:t('other')})[v]}</option>)}
      </select></label>
     </div>
    </details></section>
    {['undergraduate','postgraduate'].includes(form.education_level)&&<section><details><summary>{t('extraQuestions')}</summary>
     <div className="form-grid">
      <label>{t('stage')}<select value={extra.application_stage||''} onChange={e=>setExtra(v=>({...v,application_stage:e.target.value}))}><option value="">{t('unsure')}</option><option value="fresh">{t('fresh')}</option><option value="renewal">{t('renewal')}</option></select></label>
      <label>{t('percentile')}<input type="number" min="0" max="100" step="any" value={extra.class12_percentile||''} onChange={e=>setExtra(v=>({...v,class12_percentile:e.target.value}))}/></label>
      {extraFields.map(([k,label])=><label key={k}>{t(label)}<select value={extra[k]||''} onChange={e=>setExtra(v=>({...v,[k]:e.target.value}))}><option value="">{t('unsure')}</option><option value="yes">{t('yes')}</option><option value="no">{t('no')}</option></select></label>)}
     </div>
    </details></section>}
    {err&&<p className="form-error" role="alert">{err}</p>}
    {loadFailed?<button type="button" className="btn secondary" onClick={startNew}>{hi?'नई प्रोफ़ाइल बनाएँ':'Create a new profile'}</button>:<button className="btn" disabled={busy}>{busy?t('loading'):(hi?'सहेजें और योजनाएँ देखें':'Save and find schemes')} →</button>}
   </form>
   <aside className="profile-aside"><div className="notice"><h3>{hi?'आपकी खोज कैसे काम करेगी':'How your search works'}</h3><p>{hi?'हम आपकी ज़रूरत और जानकारी के आधार पर सुझाव देंगे। कुछ शर्तों की पुष्टि पोर्टल पर करनी होगी।':'We use your purpose and profile details to suggest schemes. Some requirements still need confirmation on the official portal.'}</p><p>{t('coming')}</p></div><p>{t('sensitive')}</p><Link className="text-link" href="/schemes">{t('allSchemes')} ↗</Link></aside>
  </div>
  <Disclaimer/>
 </div>
}
