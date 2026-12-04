import { beforeEach, describe, expect, it, vi } from 'vitest';

const faux = vi.hoisted(() => ({ prendre: vi.fn(), refresh: vi.fn() }));
vi.mock('../../../lib/cartes/gratuite/actions', () => ({ prendreCarteGratuite: faux.prendre }));
vi.mock('next/cache', () => ({ refresh: faux.refresh }));

import { tirer } from './actions';

beforeEach(() => {
  faux.prendre.mockReset();
  faux.refresh.mockReset();
});

describe('tirer : la carte est donnée avant la mise à jour de la page', () => {
  it('annonce la carte gagnée même si la page ne se met pas à jour, et le note dans les logs', async () => {
    const journal = vi.spyOn(console, 'error').mockImplementation(() => {});
    faux.prendre.mockResolvedValue('vaccins-arnm');
    faux.refresh.mockImplementation(() => {
      throw new TypeError('hors action serveur');
    });

    const message = await tirer();
    const notes = journal.mock.calls.map(([ligne]) => String(ligne));
    journal.mockRestore();

    expect(message).toMatch(/^Nouvelle carte : .+ \(Légendaire\)\.$/);
    expect(notes).toEqual([expect.stringContaining('TypeError')]);
  });

  it('met la page à jour une fois la carte donnée', async () => {
    faux.prendre.mockResolvedValue('vaccins-arnm');

    expect(await tirer()).toContain('Nouvelle carte');
    expect(faux.refresh).toHaveBeenCalledTimes(1);
  });

  it('ne met pas la page à jour quand le tirage est refusé', async () => {
    faux.prendre.mockRejectedValue(new Error('trop_tot'));

    expect(await tirer()).toBe('Ta prochaine carte n’est pas encore prête.');
    expect(faux.refresh).not.toHaveBeenCalled();
  });
});
