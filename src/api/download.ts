import { http } from './client';
import { fileNameFrom } from '../lib/fileName';

/** A plain link would not send the token, so the file is fetched as a blob and then given to the browser. */
export async function downloadFile(url: string, fallbackName: string): Promise<string> {
  const response = await http.get<Blob>(url, { responseType: 'blob', timeout: 120_000 });
  const name = fileNameFrom(response.headers['content-disposition'] as string | undefined) ?? fallbackName;
  const address = URL.createObjectURL(response.data);
  const link = document.createElement('a');
  link.href = address;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(address), 10_000);
  return name;
}
