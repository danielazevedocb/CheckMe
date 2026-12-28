import { BACKUP_VERSION, BackupFormatError, createBackup, getBackupFileName, parseBackup, serializeBackup } from '@/utils/backup';

const item = {
  title: 'Arroz',
  description: null,
  priority: 'MEDIUM' as const,
  completed: false,
  createdAt: 1,
  quantity: 2,
  price: 25,
};
const checklist = { title: 'Mercado', color: '#2563EB', icon: null, type: 'shopping' as const, createdAt: 1, items: [item] };
const { completed: _completed, createdAt: _createdAt, ...purchaseItem } = item;
const purchase = {
  title: 'Mercado',
  color: '#2563EB',
  icon: null,
  purchasedAt: 5,
  checklistIndex: 0,
  items: [purchaseItem],
};

const withChecklist = (changes: object) =>
  JSON.stringify({ ...createBackup({ checklists: [checklist], purchases: [purchase] }, 10), checklists: [{ ...checklist, ...changes }] });
const withPurchases = (purchases: unknown) =>
  JSON.stringify({ ...createBackup({ checklists: [checklist], purchases: [] }, 10), purchases });
const withItem = (changes: object) => withChecklist({ items: [{ ...item, ...changes }] });

describe('parseBackup', () => {
  it('lê o que o app escreve', () => {
    const backup = createBackup({ checklists: [checklist], purchases: [purchase] }, 10);
    expect(parseBackup(serializeBackup(backup))).toEqual(backup);
  });

  it('lê a versão 1, anterior ao histórico de compras', () => {
    const content = JSON.stringify({ app: 'checkme', version: 1, exportedAt: 10, checklists: [checklist] });
    expect(parseBackup(content)).toMatchObject({ checklists: [checklist], purchases: null });
  });

  it.each([
    ['texto comum', 'olá'],
    ['JSON de outro app', '{"app":"outro","version":1}'],
    ['lista solta', '[]'],
  ])('recusa %s', (_name, content) => {
    expect(() => parseBackup(content)).toThrow('não é um backup do CheckMe');
  });

  it('pede para atualizar o app quando o formato é mais novo', () => {
    const content = JSON.stringify({ ...createBackup({ checklists: [], purchases: [] }, 10), version: BACKUP_VERSION + 1 });
    expect(() => parseBackup(content)).toThrow('Atualize o app');
  });

  it.each([
    ['prioridade desconhecida', withItem({ priority: 'URGENTE' })],
    ['título vazio', withItem({ title: ' ' })],
    ['quantidade zero', withItem({ quantity: 0 })],
    ['preço negativo', withItem({ price: -1 })],
    ['preço em texto', withItem({ price: '25' })],
    ['cor inválida', withChecklist({ color: 'red' })],
    ['tipo desconhecido', withChecklist({ type: 'planner' })],
    ['itens ausentes', withChecklist({ items: undefined })],
    ['histórico ausente na versão 2', withPurchases(undefined)],
    ['compra ligada a uma lista inexistente', withPurchases([{ ...purchase, checklistIndex: 1 }])],
    ['duas compras da mesma lista', withPurchases([purchase, { ...purchase, purchasedAt: 6 }])],
  ])('recusa %s', (_name, content) => {
    expect(() => parseBackup(content)).toThrow(BackupFormatError);
  });
});

it('usa a data local no nome do arquivo', () => {
  const lateNight = new Date(2026, 0, 5, 23, 30).getTime();
  expect(getBackupFileName(createBackup({ checklists: [], purchases: [] }, lateNight))).toBe('checkme-backup-2026-01-05.json');
});
