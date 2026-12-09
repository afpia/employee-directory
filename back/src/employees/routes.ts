import { Router, type Request, type Response } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import { requireAuthenticatedUser } from '../auth/sessions.js';
import { employeeSchema, filterSchema } from '../validation.js';
import { addEmployee, getDirectory } from './repository.js';

export function createEmployeesRouter(database: DatabaseSync) {
  const router = Router();

  function listEmployees(request: Request, response: Response) {
    const filters = filterSchema.parse(request.query);
    const directory = getDirectory(database, filters);

    response.json(directory);
  }

  function createEmployee(request: Request, response: Response) {
    const values = employeeSchema.parse(request.body);
    const employee = addEmployee(database, values);

    response.status(201).json({ employee });
  }

  router.use(requireAuthenticatedUser(database));
  router.get('/', listEmployees);
  router.post('/', createEmployee);

  return router;
}
