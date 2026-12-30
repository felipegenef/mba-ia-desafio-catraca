// Public fixtures for the local challenge only.
export const partnerKey = 'catraca-demo-local';
export const accounts = [
  { name: 'Organizador A', email: 'a@example.com', role: 'organizer', password: 'Demo-A-2026!' },
  { name: 'Organizador B', email: 'b@example.com', role: 'organizer', password: 'Demo-B-2026!' },
  { name: 'Participante', email: 'p@example.com', role: 'participant', password: 'Demo-P-2026!' },
];

export async function seed(createIfAbsent) {
  for (const account of accounts) await createIfAbsent({ ...account });
}
