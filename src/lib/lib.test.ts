import assert from 'node:assert/strict';
import { test } from 'node:test';
import { translate } from '../api/messages.ts';
import { parseAmount } from './amount.ts';
import { fileNameFrom } from './fileName.ts';
import { isNightTaken, stayProblem, withoutOwn } from './stay.ts';

test('amounts typed by a person', () => {
  assert.equal(parseAmount('1 234,50', 'PLN'), '1234.50');
  assert.equal(parseAmount('10', 'PLN'), '10');
  assert.equal(parseAmount('-5,5', 'PLN', true), '-5.5');
  for (const wrong of ['', 'abc', '0', '0,00', '-5', '1,234', '1.2.3', '1e5', 'NaN']) {
    assert.equal(parseAmount(wrong, 'PLN'), null, wrong);
  }
  assert.equal(parseAmount('10,5', 'JPY'), null);
});

test('file name from the header', () => {
  assert.equal(fileNameFrom('attachment; filename="accounts-1.xlsx"'), 'accounts-1.xlsx');
  assert.equal(fileNameFrom("attachment; filename=\"x\"; filename*=UTF-8''za%C5%BC%C3%B3%C5%82%C4%87.xml"), 'zażółć.xml');
  assert.equal(fileNameFrom(undefined), null);
});

test('messages of the backend', () => {
  assert.equal(translate('Insufficient balance.'), 'Na koncie nie ma wystarczających środków.');
  assert.equal(translate('First name is required.'), 'Imię: pole jest wymagane.');
  assert.equal(translate('Password must have at least 8 characters.'), 'Hasło musi mieć co najmniej 8 znaków.');
  assert.equal(translate('Something new.'), 'Something new.');
});

test('free and taken dates', () => {
  const taken = [{ startDate: '2027-07-05', endDate: '2027-07-08' }];
  assert.equal(stayProblem({ startDate: '2027-07-01', endDate: '2027-07-05' }, taken), null);
  assert.equal(stayProblem({ startDate: '2027-07-08', endDate: '2027-07-09' }, taken), null);
  assert.match(stayProblem({ startDate: '2027-07-07', endDate: '2027-07-09' }, taken)!, /zarezerwowany/);
  assert.match(stayProblem({ startDate: '2027-07-01', endDate: '2027-07-01' }, taken)!, /później/);
  assert.equal(isNightTaken('2027-07-08', taken), false);
  assert.equal(withoutOwn(taken, taken[0]).length, 0);
});
