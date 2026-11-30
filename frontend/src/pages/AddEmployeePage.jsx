import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { useSnackbar } from 'notistack';
import EmployeeForm from '../components/EmployeeForm';
import PageHeader from '../components/PageHeader';
import { createEmployee } from '../api/employees';

export default function AddEmployeePage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { enqueueSnackbar } = useSnackbar();
  const mutation = useMutation({ mutationFn: createEmployee });

  const handleSubmit = async ({ values, file }) => {
    const data = await mutation.mutateAsync({ values, file }); // errors are shown by EmployeeForm
    queryClient.invalidateQueries({ queryKey: ['employees'] });
    enqueueSnackbar(`${data.employee.first_name} ${data.employee.last_name} was added.`, { variant: 'success' });
    navigate(`/employees/${data.employee_id}`, { replace: true });
  };

  return (
    <>
      <PageHeader title="Add employee" subtitle="Fill in the details and optionally add a profile picture." />
      <EmployeeForm submitLabel="Add employee" onSubmit={handleSubmit} onCancel={() => navigate('/employees')} />
    </>
  );
}
