import type { DatabaseSync } from 'node:sqlite';

export interface Employee {
  id: number;
  fullName: string;
  position: string;
  department: string;
}

export type EmployeeInput = Omit<Employee, 'id'>;

interface EmployeeFilters {
  search: string;
  department: string;
}

export function getDirectory(database: DatabaseSync, filters: EmployeeFilters) {
  const { search, department } = filters;

  const employees = database
    .prepare(
      `
    SELECT id, full_name AS fullName, position, department
    FROM employees
    WHERE (? = '' OR instr(casefold(full_name), casefold(?)) > 0)
      AND (? = '' OR department = ?)
    ORDER BY id DESC
  `,
    )
    .all(search, search, department, department) as unknown as Employee[];

  const departmentRows = database
    .prepare(
      `
    SELECT DISTINCT department
    FROM employees
    ORDER BY department
  `,
    )
    .all();

  const departments = departmentRows.map((row) => String(row.department));
  const employeeCount = database.prepare('SELECT COUNT(*) AS count FROM employees').get()!;
  const total = Number(employeeCount.count);

  return { employees, departments, total };
}

export function addEmployee(database: DatabaseSync, employee: EmployeeInput): Employee {
  const result = database
    .prepare(
      `
    INSERT INTO employees (full_name, position, department)
    VALUES (?, ?, ?)
  `,
    )
    .run(employee.fullName, employee.position, employee.department);

  return { id: Number(result.lastInsertRowid), ...employee };
}
