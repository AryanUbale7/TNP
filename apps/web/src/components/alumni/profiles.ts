export interface AlumniProfile {
  id: string;
  name: string;
  designation: string;
  company: string;
  batch: string;
  portrait?: string;
  companyLogo?: string;
  placeholder?: boolean;
}

export const placeholders: AlumniProfile[] = Array.from({ length: 8 }, (_, i) => ({
  id: 'preview-' + i,
  name: 'Alumni Name',
  designation: 'Job Designation',
  company: 'Company Name',
  batch: 'YYYY',
  placeholder: true,
}));
