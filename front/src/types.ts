export interface User {
  id: number;
  email: string;
}
export interface Employee {
  id: number;
  fullName: string;
  position: string;
  department: string;
}
export interface Directory {
  employees: Employee[];
  departments: string[];
  total: number;
}
export type EmployeeInput = Omit<Employee, 'id'>;
