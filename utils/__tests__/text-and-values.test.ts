import { formatCurrency, parseCurrencyInput, parseQuantityInput } from '@/utils/format';
import { buildChecklistShareText } from '@/utils/share-checklist';
import { normalizeSearchText } from '@/utils/text';

/** O Intl separa "R$" do valor com espaço não separável. */
const plain = (text: string) => text.replace(/\u00a0/g, ' ');

it('normaliza acentos, maiúsculas e espaços nas pontas', () => {
  expect(normalizeSearchText('  Pão de AÇÚCAR ')).toBe('pao de acucar');
});

it('formata valores em reais', () => {
  expect(plain(formatCurrency(1234.5))).toBe('R$ 1.234,50');
});

it.each([
  ['1.234,56', 1234.56],
  ['7,9', 7.9],
  ['', null],
  ['abc', null],
])('interpreta o preço "%s"', (input, expected) => {
  expect(parseCurrencyInput(input)).toBe(expected);
});

it.each([
  ['3', 3],
  ['0', null],
  ['', null],
])('interpreta a quantidade "%s"', (input, expected) => {
  expect(parseQuantityInput(input)).toBe(expected);
});

describe('buildChecklistShareText', () => {
  const base = { description: null, completed: false, quantity: 1, price: null };

  it('no mercado, põe pendentes primeiro e soma o total', () => {
    const text = buildChecklistShareText({
      title: 'Feira',
      icon: '🛒',
      type: 'shopping',
      items: [
        { ...base, title: 'Leite', completed: true, price: 5 },
        { ...base, title: 'Arroz', quantity: 2, price: 25 },
        { ...base, title: 'Ovos', quantity: 12 },
      ],
    });

    expect(plain(text)).toBe(
      '🛒 Feira\n\n☐ Arroz: 2x R$ 25,00 = R$ 50,00\n☐ Ovos: 12x\n☑ Leite: R$ 5,00\n\nTotal estimado: R$ 55,00',
    );
  });

  it('no dia a dia, usa a descrição e não mostra valores', () => {
    const text = buildChecklistShareText({
      title: 'Estudos',
      type: 'task',
      items: [{ ...base, title: 'Ler', description: ' Capítulo 3 ', price: 10 }],
    });

    expect(text).toBe('Estudos\n\n☐ Ler: Capítulo 3');
  });
});
