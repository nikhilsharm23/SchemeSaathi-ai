 "use client";
import Link from 'next/link';
import {useLanguage,useLoad,SchemeCard,LoadState} from '../components/UI';
import StudyIllustration from '../components/StudyIllustration';
import {Icon,IconName} from '../components/Icons';
import {api} from '../lib/api';
import {Scheme} from '../lib/types';

const copy={
 en:{
  eyebrow:'Uttar Pradesh citizen guide',title:'Find schemes and jobs that fit your needs.',
  intro:'Explore government schemes, read job notices and save useful information. Add your profile for suggestions based on your details.',
  start:'Find my schemes',browse:'Explore all schemes',note:'Free to explore · Hindi and English',
  art:'Student resources',browseTitle:'Explore by education level',browseText:'Find scholarship guidance for your stage of study.',
  levels:['Class 10','Class 12','Undergraduate','Postgraduate'],
  featured:'Explore the scheme library',featuredText:'A starting point for scholarship research. Open a scheme to see its source and verification status.',viewAll:'View all schemes',
  how:'Your scholarship journey',howText:'A few simple steps to make the process easier.',
  steps:[['Create your profile','Share your study level and income range to get relevant suggestions.'],['Review your matches','See preliminary requirements and the information still needed.'],['Get application-ready','Track documents and visit the official portal when you are ready.']],
  tools:'Helpful tools for students',toolsText:'Keep your research and preparation in one place.',
  toolItems:[['Scholarship assistant','Ask questions about the schemes in the local library.'],['Saved schemes','Return to the schemes you want to follow.'],['Document checklist','Track your preparation on each scheme page.']],
  ask:'Open assistant',saved:'Go to saved schemes',checklist:'Browse checklists',
  faq:'Common questions',questions:[['Is this an official government website?','SchemeSaathi is an independent guidance tool. The relevant government department makes the final eligibility decision.'],['Can I use this in Hindi?','Yes. Switch between Hindi and English using the language control at the top of the page.'],['Does a match guarantee a scholarship?','A match is preliminary. Check the current official guidelines and application portal before applying.']],
  closing:'Ready to explore?',closingText:'Start with your profile and take the next step at your own pace.',
 },
 hi:{
  eyebrow:'उत्तर प्रदेश नागरिक मार्गदर्शिका',title:'अपनी ज़रूरत के अनुसार योजनाएँ और नौकरियाँ खोजें।',
  intro:'सरकारी योजनाएँ, नौकरी की सूचनाएँ और सहेजी गई जानकारी एक जगह देखें। अपनी प्रोफ़ाइल से संबंधित सुझाव पाएँ।',
  start:'मेरी योजनाएँ खोजें',browse:'सभी योजनाएँ देखें',note:'निःशुल्क उपयोग · हिंदी और अंग्रेज़ी',
  art:'विद्यार्थी संसाधन',browseTitle:'शिक्षा स्तर के अनुसार खोजें',browseText:'अपनी शिक्षा के स्तर से संबंधित छात्रवृत्ति की जानकारी देखें।',
  levels:['कक्षा 10','कक्षा 12','स्नातक','स्नातकोत्तर'],
  featured:'योजना सूची देखें',featuredText:'छात्रवृत्ति की जानकारी यहाँ से शुरू करें। स्रोत और सत्यापन की स्थिति के लिए योजना खोलें।',viewAll:'सभी योजनाएँ देखें',
  how:'छात्रवृत्ति की आपकी यात्रा',howText:'कुछ आसान चरणों में आवेदन की तैयारी करें।',
  steps:[['प्रोफ़ाइल बनाएँ','सुझाव पाने के लिए शिक्षा और आय की जानकारी दें।'],['योजनाएँ जाँचें','प्रारंभिक शर्तें और ज़रूरी जानकारी देखें।'],['आवेदन की तैयारी करें','दस्तावेज़ जाँचें और तैयार होने पर आधिकारिक पोर्टल खोलें।']],
  tools:'विद्यार्थियों के लिए उपयोगी साधन',toolsText:'अपनी खोज और तैयारी एक जगह रखें।',
  toolItems:[['छात्रवृत्ति सहायक','सूची में उपलब्ध योजनाओं के बारे में सवाल पूछें।'],['सहेजी गई योजनाएँ','अपनी पसंद की योजनाएँ फिर देखें।'],['दस्तावेज़ सूची','हर योजना के दस्तावेज़ों की तैयारी दर्ज करें।']],
  ask:'सहायक खोलें',saved:'सहेजी गई योजनाएँ देखें',checklist:'दस्तावेज़ सूचियाँ देखें',
  faq:'आम सवाल',questions:[['क्या यह सरकारी वेबसाइट है?','SchemeSaathi एक स्वतंत्र मार्गदर्शन उपकरण है। अंतिम पात्रता संबंधित सरकारी विभाग तय करता है।'],['क्या इसे हिंदी में इस्तेमाल कर सकते हैं?','हाँ। ऊपर भाषा के विकल्प से हिंदी या अंग्रेज़ी चुनें।'],['क्या सुझाव मिलने से छात्रवृत्ति पक्की है?','यह प्रारंभिक सुझाव है। आवेदन से पहले आधिकारिक नियम और पोर्टल देखें।']],
  closing:'खोज शुरू करें?',closingText:'अपनी प्रोफ़ाइल से शुरुआत करें और अपनी गति से आगे बढ़ें।',
 }
};
const levels=['class_10','class_12','undergraduate','postgraduate'];
const levelIcons:IconName[]=['book','layers','graduation','school'];
const toolIcons:IconName[]=['chat','bookmark','check'];
export default function Home(){
 const {lang}=useLanguage();const c=copy[lang];const hi=lang==='hi';
 const {data,error}=useLoad(()=>api<Scheme[]>('/schemes'),[]);
 const quick:{href:string;icon:IconName;title:string;description:string}[]=[
  {href:'/schemes',icon:'folder',title:hi?'योजना सूची':'Scheme library',description:hi?'शर्तें और आवेदन पोर्टल देखें।':'Browse schemes, requirements and application links.'},
  {href:'/student-jobs',icon:'briefcase',title:hi?'विद्यार्थियों के लिए सरकारी नौकरियाँ':'Student government jobs',description:hi?'अपनी शिक्षा के अनुसार भर्ती और आवेदन पोर्टल देखें।':'Find upcoming deadlines by education and open application portals.'},
  {href:'/dashboard',icon:'bookmark',title:hi?'सहेजी गई योजनाएँ':'Saved schemes',description:hi?'अपनी चुनी हुई योजनाएँ फिर खोलें।':'Return to the schemes you have saved.'}
 ];
 return <>
  <section className="home-hero">
   <div className="hero-copy"><div className="hero-kicker"><span className="kicker-dot"/>{c.eyebrow}</div>
    <h1>{c.title}</h1><p>{c.intro}</p>
    <div className="hero-actions"><Link className="btn" href="/discover">{hi?'नौकरियाँ और सुविधाएँ खोजें':'Discover jobs and benefits'} <Icon name="arrow" size={19}/></Link><Link className="text-link" href="/profile">{hi?'मेरी प्रोफ़ाइल बनाएँ':'Set up my profile'} <span>↗</span></Link></div>
    <div className="hero-note"><Icon name="check" size={17}/> {c.note}</div>
   </div>
   <div className="hero-art"><StudyIllustration/><span>{c.art}</span></div>
  </section>
  <section className="home-section quick-section">
   <div className="section-heading"><div><span className="section-kicker">{hi?'त्वरित पहुँच':'QUICK ACCESS'}</span><h2>{hi?'यहाँ से शुरू करें':'Start here'}</h2></div></div>
   <div className="quick-grid">{quick.map((item,i)=><Link className={'quick-card quick-'+i} key={item.href} href={item.href}>
    <span className="quick-icon"><Icon name={item.icon} size={23}/></span><span className="quick-arrow" aria-hidden="true">↗</span>
    <strong>{item.title}</strong><span className="quick-description">{item.description}</span>
   </Link>)}</div>
  </section>
  <section className="home-section"><div className="section-heading"><div><span className="section-kicker">{lang==='hi'?'शिक्षा':'EDUCATION'}</span><h2>{c.browseTitle}</h2><p>{c.browseText}</p></div></div>
   <div className="level-grid">{levels.map((v,i)=><Link className="level-card" key={v} href={'/schemes?level='+v}><span className={'icon-tile tone-'+i}><Icon name={levelIcons[i]}/></span><strong>{c.levels[i]}</strong><span className="level-arrow">↗</span></Link>)}</div>
  </section>
  <section className="home-section"><div className="section-heading"><div><span className="section-kicker">{lang==='hi'?'योजना सूची':'LIBRARY'}</span><h2>{c.featured}</h2><p>{c.featuredText}</p></div><Link className="text-link" href="/schemes">{c.viewAll} ↗</Link></div>
   {data?<div className="grid">{data.slice(0,3).map(s=><SchemeCard key={s.id} scheme={s}/>)}</div>:<LoadState error={error}/>}
  </section>
  <section className="journey home-section"><span className="section-kicker">{lang==='hi'?'चरण':'GUIDE'}</span><h2>{c.how}</h2><p>{c.howText}</p>
   <div className="journey-grid">{c.steps.map(([title,desc],i)=><article key={title}><span className="step-number">0{i+1}</span><h3>{title}</h3><p>{desc}</p></article>)}</div>
  </section>
  <section className="home-section"><div className="section-heading"><div><span className="section-kicker">{lang==='hi'?'साधन':'TOOLS'}</span><h2>{c.tools}</h2><p>{c.toolsText}</p></div></div>
   <div className="grid">{c.toolItems.map(([title,desc],i)=><article className="card tool-card" key={title}><span className={'icon-tile tone-'+i}><Icon name={toolIcons[i]}/></span><h3>{title}</h3><p>{desc}</p><Link className="text-link" href={['/assistant','/dashboard','/schemes'][i]}>{[c.ask,c.saved,c.checklist][i]} ↗</Link></article>)}</div>
  </section>
  <section className="home-section faq"><h2>{c.faq}</h2>{c.questions.map(([q,a])=><details key={q}><summary>{q}</summary><p>{a}</p></details>)}</section>
  <section className="closing"><div><h2>{c.closing}</h2><p>{c.closingText}</p></div><Link className="btn" href="/profile">{c.start} <Icon name="arrow" size={19}/></Link></section>
 </>;
}
