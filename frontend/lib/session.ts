export function session(){
 let id=localStorage.getItem('session');
 if(!id){
  // getRandomValues also works on local-network HTTP origins.
  const bytes=new Uint8Array(16);
  crypto.getRandomValues(bytes);
  id=Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
  localStorage.setItem('session',id);
 }
 return id;
}
export function profileId(){return localStorage.getItem('profile_id')}
