import './globals.css';
import './design.css';
import {Provider,Navbar,Footer} from '../components/UI';
import type {Metadata} from 'next';
export const metadata:Metadata={title:'SchemeSaathi | Citizen guide',description:'Explore government schemes and job notices for Uttar Pradesh.'};
export default function Layout({children}:{children:React.ReactNode}){return <html lang="en"><body><Provider><a className="skip-link" href="#main-content">Skip to content</a><Navbar/><main id="main-content" className="wrap">{children}</main><Footer/></Provider></body></html>}
