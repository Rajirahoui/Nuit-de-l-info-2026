import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { trouverInvention } from '../lib/donnees/inventions';
import { CarteTCG, numeroDe } from './carte-tcg';

const carte = (id: string, quantite?: number) => {
  const invention = trouverInvention(id);
  if (!invention) throw new Error(`invention inconnue : ${id}`);
  return renderToStaticMarkup(<CarteTCG invention={invention} quantite={quantite} />);
};

describe('carte TCG du casino (#136)', () => {
  it('numérote les cartes dans l’ordre du musée', () => {
    expect(numeroDe('crispr-cas9')).toBe('01/30');
    expect(numeroDe('ecole-ouverte')).toBe('30/30');
  });

  it('montre nom, photo, salle, année, rareté, puissance et numéro, et mène à la fiche', () => {
    const html = carte('alphafold');
    expect(html).toContain('class="tcg tcg-epique" href="/inventions/alphafold"');
    expect(html).toContain('<img src="/musee3d/photos/alphafold.jpg" alt=""');
    expect(html).toContain('Santé · 2020');
    expect(html).toContain('<span class="tcg-grade">Épique</span>');
    expect(html).toContain('<span class="sr-only">Puissance 3 sur 4</span>');
    expect(html).toContain('★★★☆');
    expect(html).toContain('04/30');
    expect(html).not.toContain('tcg-exemplaires');
  });

  it('donne à une Mythique sans photo un emblème, une puissance hors échelle et son reflet', () => {
    const html = carte('claude');
    expect(html).toContain('class="tcg tcg-mythique"');
    expect(html).not.toContain('<img');
    expect(html).toContain('<span class="tcg-embleme" aria-hidden="true">✨</span>');
    expect(html).toContain('Puissance hors échelle');
  });

  it('affiche les exemplaires en double', () => {
    expect(carte('velo-libre-service', 3)).toContain('×3<span class="sr-only"> exemplaires</span>');
  });
});
