export interface AcademicYear {
  id: string;
  name: string;
  start_date: string;
  end_date: string;
  is_active: boolean;
  created_at: string;
}

export interface Subject {
  id: string;
  code: string;
  name: string;
  semester: number;
  academic_year_id: string;
  department: string;
  credits: number;
  created_at: string;
}

