export const WORK_DISTRICTS = ['Agago', 'Amuru', 'Gulu', 'Kitgum', 'Lamwo', 'Nwoya', 'Omoro', 'Pader'] as const;
export const JOB_TYPES = ['Full-time', 'Part-time', 'Contract', 'Temporary', 'Internship'] as const;
export const PAY_PERIODS = ['hour', 'day', 'week', 'month', 'year', 'project'] as const;
export interface WorkProfile {
  role: string; skills: string[]; available: boolean; lookingForWork: boolean;
  preferredDistricts: string[]; fictionalCv: boolean;
}
/** Public recruitment fields never include the private fictional CV marker. */
export interface Professional {
  id: string; displayName: string; role: string; skills: string[]; available: boolean;
  lookingForWork: boolean; preferredDistricts: string[];
}
export interface AdvertInput {
  title: string; employer: string; businessId: string | null; district: string;
  jobType: string; closingDate: string; schedule: string; description: string;
  responsibilities: string; qualifications: string; howToApply: string;
  pay: number | null; payPeriod: string;
}
export interface Advert extends AdvertInput { id: string; status: 'open' | 'closed'; canClose: boolean }
export interface WorkCounts {
  region: { adverts: number; seekers: number };
  districts: { district: string; adverts: number; seekers: number }[];
}
