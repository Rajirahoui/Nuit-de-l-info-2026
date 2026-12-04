import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { inventionsDeSalle, listerSalles } from '../../lib/donnees/inventions';
import FicheInvention, { generateMetadata as titreInvention, generateStaticParams as fiches } from '../inventions/[id]/page';
import PageSalle, { generateMetadata as titreSalle, generateStaticParams as salles } from './[id]/page';
import Salles from './page';

const params = (id: string) => ({ params: Promise.resolve({ id }) });

it('la liste mène aux 6 salles', () => {
  const html = renderToStaticMarkup(<Salles />);
  for (const { id } of listerSalles()) expect(html).toContain(`href="/salles/${id}"`);
});

it('chaque salle mène à toutes ses inventions', async () => {
  expect(salles()).toHaveLength(6);
  for (const { id } of salles()) {
    const html = renderToStaticMarkup(await PageSalle(params(id)));
    for (const i of inventionsDeSalle(id)) expect(html).toContain(`href="/inventions/${i.id}"`);
    expect(html).toContain('href="/casino"');
  }
});

it('chaque fiche montre l’invention et ramène à sa salle', async () => {
  expect(fiches()).toHaveLength(30);
  const html = renderToStaticMarkup(await FicheInvention(params('vaccins-arnm')));
  for (const texte of ['2020', '4 sur 4', 'Légendaire', 'href="/salles/sante"', 'href="/casino/course"', 'Jouer cette carte']) expect(html).toContain(texte);
});

it('une adresse inconnue donne une page introuvable', async () => {
  await expect(PageSalle(params('cuisine'))).rejects.toThrow('NEXT_HTTP_ERROR_FALLBACK;404');
  await expect(FicheInvention(params('inconnue'))).rejects.toThrow('NEXT_HTTP_ERROR_FALLBACK;404');
  expect((await titreSalle(params('cuisine'))).title).toContain('introuvable');
  expect((await titreInvention(params('inconnue'))).title).toContain('introuvable');
});
