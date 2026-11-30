import { Avatar } from '@mui/material';
import { PLACEHOLDER_AVATAR, fullName, pictureUrl } from '../utils/format';

// Shows the stored profile picture, or the placeholder image when there is none (or it fails to load).
export default function EmployeeAvatar({ employee, size = 44, sx }) {
  return (
    <Avatar
      src={pictureUrl(employee.profile_picture)}
      alt={employee.profile_picture ? `Profile picture of ${fullName(employee)}` : 'No profile picture'}
      sx={{ width: size, height: size, bgcolor: 'grey.200', ...sx }}
      imgProps={{
        loading: 'lazy',
        onError: (e) => {
          e.currentTarget.src = PLACEHOLDER_AVATAR;
        },
      }}
    />
  );
}
