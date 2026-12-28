"use client";
import {useParams} from 'next/navigation';
import {useState} from 'react';
import Link from 'next/link';
import {useLanguage,useLoad,LoadState,SourceBadge,DocumentChecklist,Disclaimer,EligibilityCard} from '../../../components/UI';
import {api} from '../../../lib/api';
import {profileId} from '../../../lib/session';
import {Key} from '../../../lib/i18n';
import {localize,localizeError} from '../../../lib/localize';
import {Scheme,Checklist,Result} from '../../../lib/types';
const stepKeys:Record<string,Key>={'Open the official portal.':'stepOpen','Register on the portal.':'stepRegister','Fill in the application with your details.':'stepFill','Prepare and upload the required documents.':'stepUpload','Submit the application.':'stepSubmit','Check the application status on the portal.':'stepCheck'};
const ruleLabels:Record<string,Key>={class12_percentile:'percentile',regular_degree:'regular',recognized_institution:'recognized',other_scholarship:'otherScholar',gap_after_class12:'gap',first_year:'first'};
export default function Detail(){
 const {id}=useParams<{id:string}>();const {t,lang}=useLanguage();
 const {data,error}=useLoad(async()=>({s:await api<Scheme>('/schemes/'+id),c:await api<Checklist>('/application/checklist','POST',{scheme_id:id})}),[id]);
 const [message,setMessage]=useState('');const [result,setResult]=useState<Result|null>(null);
 async function save(){try{await api('/saved-schemes','POST',{scheme_id:id});setMessage(lang==='hi'?'योजना सहेज ली गई।':'Scheme saved to your dashboard.')}catch(e){setMessage(localizeError(String(e),lang))}}
 async function check(){
  const p=profileId();if(!p){setMessage(lang==='hi'?'पहले अपनी प्रोफ़ाइल बनाएँ।':'Create a profile to check this scheme.');return}
  try{const r=await api<Result[]>('/eligibility/check','POST',{profile_id:p,scheme_id:id});setResult(r[0]);setMessage('')}catch(e){setMessage(localizeError(String(e),lang))}
 }
 if(!data||error)return <LoadState error={error}/>;
 const {s,c}=data;const limit=s.eligibility_rules.max_family_income_annual;
 return <>
  <div className="page-heading"><Link className="text-link" href="/schemes">← {t('schemes')}</Link><h1>{lang==='hi'?(s.scheme_name_hi||localize(s.scheme_name,lang)):s.scheme_name}</h1><p>{lang==='hi'?(s.description_hi||localize(s.description,lang)):s.description}</p></div>
  <div className="detail-layout"><div>
   <section className="card"><h2>{t('rules')}</h2>
    {typeof limit==='number'&&<p>{t('incomeLimit')}: ₹{limit.toLocaleString('en-IN')}</p>}
    <p>{t('manualReview')}</p>
    <ul>{Object.entries(s.additional_rules||{}).map(([k,v])=><li key={k}>{ruleLabels[k]?t(ruleLabels[k]):localize(k,lang)} · {typeof v==='number'?t('requiredAbove')+' '+v:t(v?'requiredYes':'requiredNo')}</li>)}</ul>
    <button className="btn secondary" onClick={check}>{t('check')}</button>
    {result&&<EligibilityCard result={result}/>}
   </section>
   <section className="card"><h2>{t('documents')}</h2><DocumentChecklist documents={c.documents} schemeId={id}/></section>
   <section className="card"><h2>{t('steps')}</h2><ol>{c.steps.map((x,i)=><li key={i}>{stepKeys[x]?t(stepKeys[x]):localize(x,lang)}</li>)}</ol></section>
  </div><aside><div className="card"><h3>{t('portal')}</h3><p>{lang==='hi'?'आवेदन और वर्तमान तारीखें आधिकारिक पोर्टल पर देखें।':'Check current dates and apply on the official portal.'}</p>
   <div className="row"><a className="btn" href={s.application_url||s.official_url} target="_blank" rel="noopener noreferrer">{t('portal')} ↗</a><button className="btn secondary" onClick={save}>{t('saveScheme')}</button></div>
   {s.portal_home_url&&s.portal_home_url!==(s.application_url||s.official_url)&&<p><a className="portal-link" href={s.portal_home_url} target="_blank" rel="noopener noreferrer">{lang==='hi'?'पोर्टल होम':'Portal home'} ↗</a></p>}
   <p role="status">{message}</p><Link href="/profile" className="text-link">{t('profileLink')}</Link></div>
   <SourceBadge source={c.source}/>{s.reference_url&&<a href={s.reference_url} target="_blank" rel="noopener noreferrer">{t('reference')} ↗</a>}
  </aside></div><Disclaimer/>
 </>;
}
