import {
  Box, IconButton, Paper, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Tooltip, Typography,
} from '@mui/material';
import VisibilityIcon from '@mui/icons-material/Visibility';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import { Link as RouterLink } from 'react-router-dom';
import EmployeeAvatar from './EmployeeAvatar';
import { formatDate, formatSalary, fullName } from '../utils/format';

// Columns hidden on small screens keep the table readable on mobile.
const hideOnMobile = { display: { xs: 'none', md: 'table-cell' } };

export default function EmployeeTable({ employees, onDelete, caption }) {
  return (
    <TableContainer component={Paper}>
      <Table aria-label={caption || 'Employees'} size="medium">
        <TableHead>
          <TableRow sx={{ '& th': { fontWeight: 700, bgcolor: 'grey.50' } }}>
            <TableCell>Employee</TableCell>
            <TableCell sx={{ display: { xs: 'none', sm: 'table-cell' } }}>Position</TableCell>
            <TableCell sx={{ display: { xs: 'none', sm: 'table-cell' } }}>Department</TableCell>
            <TableCell sx={hideOnMobile} align="right">
              Salary
            </TableCell>
            <TableCell sx={hideOnMobile}>Joined</TableCell>
            <TableCell align="right">Actions</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {employees.map((e) => (
            <TableRow key={e._id} hover>
              <TableCell>
                <Stack direction="row" spacing={1.5} alignItems="center">
                  <EmployeeAvatar employee={e} />
                  <Box sx={{ minWidth: 0 }}>
                    <Typography fontWeight={600} noWrap>
                      {fullName(e)}
                    </Typography>
                    <Typography variant="body2" color="text.secondary" noWrap sx={{ display: { xs: 'none', sm: 'block' } }}>
                      {e.email}
                    </Typography>
                    {/* On phones the position/department columns are hidden, so show them here */}
                    <Typography variant="body2" color="text.secondary" sx={{ display: { xs: 'block', sm: 'none' } }}>
                      {e.position} · {e.department}
                    </Typography>
                  </Box>
                </Stack>
              </TableCell>
              <TableCell sx={{ display: { xs: 'none', sm: 'table-cell' } }}>{e.position}</TableCell>
              <TableCell sx={{ display: { xs: 'none', sm: 'table-cell' } }}>{e.department}</TableCell>
              <TableCell sx={hideOnMobile} align="right">
                {formatSalary(e.salary)}
              </TableCell>
              <TableCell sx={hideOnMobile}>{formatDate(e.date_of_joining)}</TableCell>
              <TableCell align="right" sx={{ whiteSpace: 'nowrap', px: { xs: 0.5, sm: 2 }, '& .MuiIconButton-root': { p: { xs: 0.75, sm: 1 } } }}>
                <Tooltip title="View">
                  <IconButton component={RouterLink} to={`/employees/${e._id}`} aria-label={`View ${fullName(e)}`} color="primary">
                    <VisibilityIcon />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Update">
                  <IconButton component={RouterLink} to={`/employees/${e._id}/edit`} aria-label={`Update ${fullName(e)}`} color="secondary">
                    <EditIcon />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Delete">
                  <IconButton onClick={() => onDelete(e)} aria-label={`Delete ${fullName(e)}`} color="error">
                    <DeleteIcon />
                  </IconButton>
                </Tooltip>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
