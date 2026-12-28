 "use client";
import {ChatInterface,useLanguage} from '../../components/UI';
export default function Assistant(){const {t}=useLanguage();return <><h1>{t('assistant')}</h1><ChatInterface/></>}
