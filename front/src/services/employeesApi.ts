import { api } from '../api';
import type { Directory, Employee, EmployeeFilters, EmployeeInput } from '../types';

export function getEmployees(filters: EmployeeFilters, signal: AbortSignal): Promise<Directory> {
  const query = new URLSearchParams({
    search: filters.search,
    department: filters.department,
  });

  return api(`/employees?${query}`, { signal });
}

export async function createEmployee(values: EmployeeInput): Promise<Employee> {
  const response = await api<{ employee: Employee }>('/employees', {
    method: 'POST',
    body: JSON.stringify(values),
  });

  return response.employee;
}
