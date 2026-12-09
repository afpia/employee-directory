export interface User {
  id: number;
  email: string;
}

export interface Credentials {
  email: string;
  password: string;
}

export type AuthMode = 'login' | 'register';

export interface Employee {
  id: number;
  fullName: string;
  position: string;
  department: string;
}

export type EmployeeInput = Omit<Employee, 'id'>;

export interface EmployeeFilters {
  search: string;
  department: string;
}

export interface Directory {
  employees: Employee[];
  departments: string[];
  total: number;
}

export interface FormSubmission {
  isSubmitting: boolean;
  errorMessage: string;
  fieldErrors: Record<string, string>;
}
