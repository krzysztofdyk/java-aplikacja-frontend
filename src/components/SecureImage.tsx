import { Avatar, type AvatarProps } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { imagesApi } from '../api/endpoints';

/** <img src> sends no token, so the photo is fetched as a blob. Null until it is ready or when it is not an image. */
export function useSecureImage(imageId: number | null | undefined): string | null {
  const { data } = useQuery({
    queryKey: ['image', imageId],
    queryFn: () => imagesApi.content(imageId!),
    enabled: !!imageId,
    staleTime: Infinity,
  });
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!data || !/^image\/(jpeg|png|gif)$/.test(data.type)) return;
    const address = URL.createObjectURL(data);
    setUrl(address);
    return () => { setUrl(null); URL.revokeObjectURL(address); };
  }, [data]);
  return url;
}

interface Props extends AvatarProps {
  /** Pass it only for photos the user may see: own ones, or any for an administrator. */
  imageId?: number | null;
  person: { firstName: string; lastName: string };
  size?: number;
}

export function PersonAvatar({ imageId, person, size = 40, sx, ...props }: Props) {
  const url = useSecureImage(imageId);
  return (
    <Avatar {...props} src={url ?? undefined} alt={`${person.firstName} ${person.lastName}`}
      sx={{ width: size, height: size, fontSize: size * 0.38, fontWeight: 700, bgcolor: '#d5ebe8', color: 'primary.dark', ...sx }}>
      {url ? null : `${person.firstName.charAt(0)}${person.lastName.charAt(0)}`.toUpperCase()}
    </Avatar>
  );
}
