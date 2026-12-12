import { TextField, type TextFieldProps } from '@mui/material';
import { useController, type Control, type FieldValues, type Path, type UseFormSetError } from 'react-hook-form';
import { ApiError, errorMessage } from '../api/client';

type Props<T extends FieldValues> = { name: Path<T>; control: Control<T> } & Omit<TextFieldProps, 'name' | 'defaultValue'>;

export function FormField<T extends FieldValues>({ name, control, helperText, ...props }: Props<T>) {
  const { field: { ref, ...field }, fieldState: { error } } = useController({ name, control });
  return <TextField {...props} {...field} inputRef={ref} error={!!error} helperText={error?.message ?? helperText} />;
}

/** Puts errors of the backend next to their fields. Returns the text to show above the form, if any is left. */
export function showFieldErrors<T extends FieldValues>(error: unknown, setError: UseFormSetError<T>, names: Path<T>[]): string {
  const known = error instanceof ApiError ? names.filter((name) => error.fields[name]) : [];
  known.forEach((name) => setError(name, { message: (error as ApiError).fields[name] }));
  return known.length > 0 ? '' : errorMessage(error);
}
