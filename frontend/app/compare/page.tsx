 "use client";
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {useLanguage,useLoad,LoadState,VerificationBadge,Disclaimer} from '../../components/UI';
import {api} from '../../lib/api';
import {Scheme} from '../../lib/types';
import {localize} from '../../lib/localize';

export default function Compare(){
 const {lang,t}=useLanguage();
 const [ids,setIds]=useState<string[]|null>(null);
 useEffect(()=>{try{setIds(JSON.parse(localStorage.getItem('compare-schemes')||'[]'))}catch{setIds([])}},[]);
 const {data,error}=useLoad(()=>api<Scheme[]>('/schemes'),[]);
 const hi=lang==='hi';
 function remove(id:string){const next=(ids||[]).filter(v=>v!==id);setIds(next);localStorage.setItem('compare-schemes',JSON.stringify(next))}
 const selected=(data||[]).filter(s=>ids?.includes(s.id));
 return <>
  <div className="page-heading"><span className="section-kicker">{hi?'योजना उपकरण':'STUDENT TOOL'}</span><h1>{hi?'योजनाओं की तुलना':'Compare schemes'}</h1><p>{hi?'स्रोत और मुख्य शर्तें साथ में देखें।':'Review sources and key details side by side.'}</p></div>
  <div className="row"><Link className="btn secondary" href="/schemes">← {t('schemes')}</Link></div>
  {error||!data||ids===null?<LoadState error={error}/>:!selected.length?<div className="notice"><p>{hi?'पहले योजना सूची से योजनाएँ चुनें।':'Choose schemes from the library to start a comparison.'}</p><Link className="text-link" href="/schemes">{hi?'योजना सूची खोलें':'Open scheme library'} →</Link></div>:
   <div className="comparison-grid">{selected.map(s=><article className="card comparison-card" key={s.id}>
    <VerificationBadge status={s.verification_status}/><h3>{localize(s.scheme_name,lang)}</h3><p>{localize(s.department,lang)}</p>
    <dl><div><dt>{t('education')}</dt><dd>{(s.discovery_levels||[]).map(l=>t(l as keyof typeof import('../../lib/i18n').strings.en)).join(', ')||t('pending')}</dd></div>
    <div><dt>{t('incomeLimit')}</dt><dd>{typeof s.eligibility_rules.max_family_income_annual==='number'?'₹'+s.eligibility_rules.max_family_income_annual.toLocaleString('en-IN'):t('pending')}</dd></div>
    <div><dt>{t('documents')}</dt><dd>{s.required_documents.length} {hi?'सूची प्रविष्टियाँ':'listed items'}</dd></div>
    <div><dt>{t('date')}</dt><dd>{s.last_verified_at||t('pending')}</dd></div></dl>
    <div className="row"><Link className="btn" href={'/schemes/'+s.id}>{t('view')}</Link><button className="chip" onClick={()=>remove(s.id)}>{t('remove')}</button></div>
   </article>)}</div>}
  <Disclaimer/>
 </>;
}
