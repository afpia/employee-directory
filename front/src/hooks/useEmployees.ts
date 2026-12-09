import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError, getErrorMessage } from '../api';
import { getEmployees } from '../services/employeesApi';
import type { Directory, EmployeeFilters } from '../types';

interface DirectoryState {
  data: Directory;
  isLoading: boolean;
  errorMessage: string;
}

const initialDirectory: DirectoryState = {
  data: { employees: [], departments: [], total: 0 },
  isLoading: true,
  errorMessage: '',
};

export function useEmployees(filters: EmployeeFilters, onSessionExpired: () => void) {
  const [directory, setDirectory] = useState(initialDirectory);
  const activeRequest = useRef<AbortController | null>(null);

  const refreshEmployees = useCallback(async () => {
    activeRequest.current?.abort();

    const controller = new AbortController();
    activeRequest.current = controller;

    setDirectory((current) => ({ ...current, isLoading: true, errorMessage: '' }));

    try {
      const data = await getEmployees(
        { search: filters.search, department: filters.department },
        controller.signal,
      );

      if (!controller.signal.aborted) {
        setDirectory({ data, isLoading: false, errorMessage: '' });
      }
    } catch (error) {
      if (controller.signal.aborted) {
        return;
      }

      if (error instanceof ApiError && error.status === 401) {
        onSessionExpired();
        return;
      }

      setDirectory((current) => ({
        ...current,
        isLoading: false,
        errorMessage: getErrorMessage(error),
      }));
    }
  }, [filters.search, filters.department, onSessionExpired]);

  useEffect(() => {
    setDirectory((current) => ({ ...current, isLoading: true, errorMessage: '' }));

    const delay = filters.search ? 250 : 0;
    const timeout = window.setTimeout(() => void refreshEmployees(), delay);

    return () => {
      window.clearTimeout(timeout);
      activeRequest.current?.abort();
    };
  }, [filters.search, refreshEmployees]);

  return { ...directory, refreshEmployees };
}
