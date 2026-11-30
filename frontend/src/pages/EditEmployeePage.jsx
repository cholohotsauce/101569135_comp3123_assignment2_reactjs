import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useParams } from 'react-router-dom';
import { useSnackbar } from 'notistack';
import EmployeeForm from '../components/EmployeeForm';
import PageHeader from '../components/PageHeader';
import AccessProblem from '../components/AccessProblem';
import { LoadingState } from '../components/StateViews';
import { getEmployee, updateEmployee } from '../api/employees';
import { fullName } from '../utils/format';

export default function EditEmployeePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { enqueueSnackbar } = useSnackbar();
  const query = useQuery({ queryKey: ['employee', id], queryFn: () => getEmployee(id) });
  const mutation = useMutation({ mutationFn: updateEmployee });

  if (query.isPending) return <LoadingState label="Loading employee…" />;
  if (query.isError) return <AccessProblem error={query.error} onRetry={query.refetch} />;

  const handleSubmit = async ({ values, file, removePicture }) => {
    const data = await mutation.mutateAsync({ id, values, file, removePicture });
    queryClient.setQueryData(['employee', id], data.employee);
    queryClient.invalidateQueries({ queryKey: ['employees'] });
    enqueueSnackbar(`${fullName(data.employee)} was updated.`, { variant: 'success' });
    navigate(`/employees/${id}`, { replace: true });
  };

  return (
    <>
      <PageHeader title="Update employee" subtitle={fullName(query.data)} />
      <EmployeeForm
        key={query.data.updated_at}
        initialEmployee={query.data}
        submitLabel="Save changes"
        onSubmit={handleSubmit}
        onCancel={() => navigate(`/employees/${id}`)}
      />
    </>
  );
}
