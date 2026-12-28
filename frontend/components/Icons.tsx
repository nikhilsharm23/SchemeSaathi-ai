type IconName='book'|'search'|'check'|'folder'|'spark'|'arrow'|'user'|'graduation'|'chat'|'layers'|'school'|'bookmark'|'briefcase'|'file';
const paths:Record<IconName,React.ReactNode>={
 book:<><path d="M12 6c-3-2-6-2-9-1v13c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1Z"/><path d="M12 6v13"/></>,
 search:<><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15 15 5 5"/></>,
 check:<><circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/></>,
 folder:<path d="M3 7V5h7l3 3h8v11H3V7Z"/>,
 spark:<><path d="m12 2 2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5Z"/></>,
 arrow:<><path d="M4 12h15m-6-6 6 6-6 6"/></>,
 user:<><circle cx="12" cy="8" r="4"/><path d="M4 21c0-5 3-8 8-8s8 3 8 8"/></>,
 graduation:<><path d="m2 9 10-5 10 5-10 5L2 9Zm4 3v5c4 4 8 4 12 0v-5m4-3v7"/></>,
 chat:<path d="M4 4h16v12H9l-5 4V4Z"/>,
 layers:<><path d="m12 3 10 5-10 5L2 8l10-5Zm-10 9 10 5 10-5M2 16l10 5 10-5"/></>,
 school:<><path d="M3 21h18M5 21V9l7-6 7 6v12M9 21v-6h6v6"/><circle cx="12" cy="9" r="1.5"/></>,
 bookmark:<path d="M6 3h12v18l-6-4-6 4V3Z"/>,
 briefcase:<><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18m-11 0v3h4v-3"/></>,
 file:<><path d="M6 3h8l5 5v13H6Z"/><path d="M14 3v6h5M9 13h7m-7 4h7"/></>
};
export function Icon({name,size=22}:{name:IconName;size?:number}){return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>}
export type {IconName};
