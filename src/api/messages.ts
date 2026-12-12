// The backend answers in English. Known messages are shown in Polish, unknown ones as they came.
const KNOWN: Record<string, string> = {
  'Invalid credentials': 'Nieprawidłowy login lub hasło albo konto jest nieaktywne.',
  'Too many failed login attempts.': 'Zbyt wiele nieudanych prób.',
  'You have to log in.': 'Musisz się zalogować.',
  'You are not allowed to do this.': 'Nie masz uprawnień do tej operacji.',
  'Not found.': 'Nie znaleziono danych.',
  'Unexpected server error.': 'Nieoczekiwany błąd serwera. Spróbuj ponownie później.',
  'Request failed.': 'Nie udało się wykonać operacji.',
  'Someone else is changing this data, please try again.': 'Ktoś inny właśnie zmienia te dane. Spróbuj ponownie.',
  'The change conflicts with existing data.': 'Zmiana jest sprzeczna z istniejącymi danymi.',
  'The request body is missing or has a wrong format.': 'Wysłane dane mają nieprawidłowy format.',
  'A parameter has a wrong value.': 'Nieprawidłowa wartość parametru.',
  'The value has a wrong format.': 'Nieprawidłowy format.',

  'Login is already taken.': 'Ten login jest już zajęty.',
  'Login is not allowed.': 'Login: od 3 do 100 znaków (litery, cyfry oraz . _ @ + -), inny niż nazwy zastrzeżone.',
  'Email is already taken.': 'Ten adres email jest już zajęty.',
  'Email is not valid.': 'Nieprawidłowy adres email.',
  'Password is required.': 'Podaj hasło.',
  'Password is too long.': 'Hasło jest za długie.',
  'Current password is required.': 'Podaj obecne hasło.',
  'Current password is wrong.': 'Obecne hasło jest nieprawidłowe.',
  'Account was not found.': 'Nie znaleziono konta.',
  'The account is inactive.': 'To konto jest nieaktywne.',
  'Administrators cannot deactivate themselves.': 'Administrator nie może dezaktywować własnego konta.',
  'Administrators cannot revoke their own role.': 'Administrator nie może odebrać sobie roli administratora.',
  'Currency must be a valid ISO 4217 code.': 'Nieprawidłowy kod waluty.',

  'Amount is required.': 'Podaj kwotę.',
  'Amount must be positive.': 'Kwota musi być większa od zera.',
  'Amount cannot be zero.': 'Kwota nie może być zerem.',
  'Insufficient balance.': 'Na koncie nie ma wystarczających środków.',
  'Balance cannot drop below zero.': 'Saldo nie może spaść poniżej zera.',
  'Receiver is required.': 'Wybierz odbiorcę.',
  'Receiver is inactive.': 'Konto odbiorcy jest nieaktywne.',
  'Sender is inactive.': 'Twoje konto jest nieaktywne.',
  'Sender and receiver must be different accounts.': 'Nie możesz wysłać przelewu na własne konto.',
  'Transfer currency must match the currency of both accounts.': 'Oba konta muszą mieć tę samą walutę co przelew.',
  'This Idempotency-Key was already used for a different transfer.': 'Ten przelew został już wysłany z innymi danymi.',
  'Transfer was not found.': 'Nie znaleziono przelewu.',
  'Title is required.': 'Podaj tytuł.',
  'Title is too long.': 'Tytuł może mieć najwyżej 255 znaków.',

  'House was not found.': 'Nie znaleziono domu.',
  'The house has reservations, so it cannot be deleted.': 'Dom ma rezerwacje, więc nie można go usunąć.',
  'The house has no valid price, so it cannot be reserved.': 'Dom nie ma ustalonej ceny, więc nie można go zarezerwować.',
  'The house is already reserved on these dates.': 'Dom jest już zarezerwowany w tym terminie.',
  'Start date is required.': 'Podaj datę przyjazdu.',
  'End date is required.': 'Podaj datę wyjazdu.',
  'Start date cannot be in the past.': 'Data przyjazdu nie może być w przeszłości.',
  'End date must be later than start date.': 'Wyjazd musi być później niż przyjazd.',
  'End date is too late.': 'Data wyjazdu jest zbyt odległa.',
  'The total price is too large.': 'Łączna cena jest zbyt wysoka.',
  'Price is required.': 'Podaj cenę.',

  'Image was not found.': 'Nie znaleziono zdjęcia.',
  'XML file was not found.': 'Nie znaleziono pliku XML.',
  'The file is empty.': 'Plik jest pusty.',
  'The file is too large.': 'Plik jest za duży. Limit to 5 MB.',
  'The file cannot exceed 5 MB.': 'Plik jest za duży. Limit to 5 MB.',
  'Only JPEG, PNG and GIF images are accepted.': 'Dozwolone są tylko zdjęcia JPEG, PNG i GIF.',
  'The image dimensions are too large.': 'Zdjęcie ma zbyt duże wymiary.',
  'The image is damaged or not supported.': 'Zdjęcie jest uszkodzone albo nieobsługiwane.',
  'XML with DOCTYPE is not accepted.': 'Pliki XML z DOCTYPE nie są przyjmowane.',
  'XML is nested too deeply.': 'Plik XML ma zbyt wiele zagnieżdżeń.',
  'The file is not a well-formed XML document.': 'To nie jest poprawny plik XML.',
};

const LABELS: Record<string, string> = {
  'First name': 'Imię',
  'Last name': 'Nazwisko',
  City: 'Miasto',
  Name: 'Nazwa',
  Description: 'Opis',
  Price: 'Cena',
  Area: 'Powierzchnia',
};

export function translate(message: string): string {
  if (KNOWN[message]) return KNOWN[message];

  const field = /^(.+?) (is required|is too long|contains a forbidden character|must be a whole number, zero or more)\.$/.exec(message);
  if (field && LABELS[field[1]]) {
    const problem = {
      'is required': 'pole jest wymagane',
      'is too long': 'tekst jest za długi',
      'contains a forbidden character': 'tekst zawiera niedozwolony znak',
      'must be a whole number, zero or more': 'podaj liczbę całkowitą, zero lub więcej',
    }[field[2]];
    return `${LABELS[field[1]]}: ${problem}.`;
  }
  const password = /^Password must have at least (\d+) characters\.$/.exec(message);
  if (password) return `Hasło musi mieć co najmniej ${password[1]} znaków.`;
  if (message.startsWith('Amount is too large or has more than')) return 'Kwota jest za duża albo ma za dużo miejsc po przecinku.';
  return message;
}
