import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useSnackbar } from 'notistack';
import { deleteEmployee } from '../api/employees';
import { getErrorMessage } from '../utils/errors';

export default function useDeleteEmployee({ onSuccess } = {}) {
  const queryClient = useQueryClient();
  const { enqueueSnackbar } = useSnackbar();
  return useMutation({
    mutationFn: (employee) => deleteEmployee(employee._id),
    onSuccess: (_data, employee) => {
      queryClient.invalidateQueries({ queryKey: ['employees'] });
      queryClient.removeQueries({ queryKey: ['employee', employee._id] });
      enqueueSnackbar(`${employee.first_name} ${employee.last_name} was deleted.`, { variant: 'success' });
      onSuccess?.(employee);
    },
    onError: (error) => {
      if (error.response?.status !== 401) enqueueSnackbar(getErrorMessage(error), { variant: 'error' });
    },
  });
}
