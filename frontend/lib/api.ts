import {session} from './session';
export class ApiError extends Error {
 constructor(message:string,public status:number){super(message);this.name='ApiError'}
}
export async function api<T>(path:string,method='GET',body?:unknown):Promise<T>{
 let r:Response;
 try{
  r=await fetch('/backend-api'+path,{
   method,headers:{'Content-Type':'application/json','X-Session-Id':session()},
   body:body===undefined?undefined:JSON.stringify(body),cache:'no-store'
  });
 }catch{
  throw new Error('Cannot connect to the app server. Start both servers with start.ps1 and try again.');
 }
 const v=await r.json().catch(()=>null);
 if(!r.ok||!v||v.error)throw new ApiError(v?.error?.message||(r.status>=500?'The app server is unavailable. Check the server logs and try again.':'Request failed. Please try again.'),r.status);
 return v.data as T;
}
