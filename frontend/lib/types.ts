export type Scheme={portal_home_url?:string;application_url?:string;match_status?:string;match_missing?:string[];discovery_levels?:string[];id:string;scheme_name:string;scheme_name_hi?:string;description:string;government_level:string;state:string;category:string;department:string;official_url:string;last_verified_at:string|null;verification_status:string;eligibility_rules:Record<string,unknown>;required_documents:Doc[];application_steps:string[];description_hi?:string;manual_checks?:string[];source_url?:string;source_name?:string;source_checked_at?:string|null;additional_rules?:Record<string,number|boolean>;reference_url?:string};
export type Doc={name:string;purpose:string;mandatory:boolean};
// Education levels used by the scheme library filters.
export type DiscoveryLevel='class_10'|'class_12'|'undergraduate'|'postgraduate';
export type Source={name:string;department:string;url:string;last_verified_at:string|null;verification_status:string};
export type Result={scheme_id:string;scheme_name?:string;status:string;passed_rules:string[];failed_rules:string[];missing_fields:string[];explanation:string;disclaimer:string;source:Source};
export type Checklist={documents:Doc[];steps:string[];source:Source};
export type Saved={scheme:Scheme;eligibility:Result|null;checklist:Checklist};
export type Chat={answer:string;citations:Source[]};
