 "use client";
import Link from 'next/link';
import {useEffect,useState} from 'react';
import {useLanguage,useLoad,LoadState,EligibilityCard,Disclaimer} from '../../components/UI';
import {api} from '../../lib/api';
import {profileId} from '../../lib/session';
import {Result} from '../../lib/types';
export default function Eligibility(){const {t}=useLanguage();const [id,setId]=useState<string|null|undefined>(undefined);useEffect(()=>setId(profileId()),[]);const {data,error}=useLoad(()=>id?api<Result[]>('/eligibility/check','POST',{profile_id:id}):Promise.resolve([]),[id]);return <><h1>{t('results')}</h1>{error||data===null?<LoadState error={error}/>:data.length?<div className="grid">{data.map(r=><EligibilityCard key={r.scheme_id} result={r}/>)}</div>:<Link href="/profile">{t('profileLink')}</Link>}<Disclaimer/></>}
