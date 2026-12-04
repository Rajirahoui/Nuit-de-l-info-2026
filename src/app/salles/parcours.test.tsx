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

it('la liste compte les inventions de chaque salle', () => {
  expect(renderToStaticMarkup(<Salles />).match(/<p class="puce[^"]*">5 inventions<\/p>/g)).toHaveLength(6);
});

it('la salle se situe par son fil d’Ariane : un lien vers les salles, puis son nom comme page en cours', async () => {
  const html = renderToStaticMarkup(await PageSalle(params('sante')));
  expect(html).toContain('<a class="underline" href="/salles">Salles</a> / <span aria-current="page">Santé</span></nav>');
});

it('chaque salle mène à toutes ses inventions', async () => {
  expect(salles()).toHaveLength(6);
  for (const { id } of salles()) {
    const html = renderToStaticMarkup(await PageSalle(params(id)));
    for (const i of inventionsDeSalle(id)) expect(html).toContain(`href="/inventions/${i.id}"`);
    expect(html).toContain('href="/casino"');
  }
});

it('chaque carte d’invention garde le liseré de son grade et l’affiche en pastille de couleur', async () => {
  const html = renderToStaticMarkup(await PageSalle(params('sante')));
  expect(html).toMatch(/<a class="carte carte-lien border-2 border-amber-500" href="\/inventions\/vaccins-arnm">/);
  expect(html).toMatch(/href="\/inventions\/vaccins-arnm">[\s\S]*?<span class="rounded-full px-3 py-0.5 text-xs font-bold bg-\[#FEF3C7\] text-\[#92400E\]">Légendaire<\/span>/);
});

it('chaque fiche montre l’invention et ramène à sa salle', async () => {
  expect(fiches()).toHaveLength(30);
  const html = renderToStaticMarkup(await FicheInvention(params('vaccins-arnm')));
  for (const texte of ['2020', '4 sur 4', 'Légendaire', 'href="/salles/sante"', 'href="/casino/course"', 'Jouer cette carte']) expect(html).toContain(texte);
});

it('l’onglet porte le nom de la salle ou de l’invention, et la fiche se décrit par son texte', async () => {
  expect((await titreSalle(params('sante'))).title).toBe('Salle Santé');
  const fiche = await titreInvention(params('vaccins-arnm'));
  expect(fiche.title).toBe('Les vaccins à ARN messager');
  expect(fiche.description).toContain('Le vaccin apprend au corps à reconnaître un virus.');
});

it('une adresse inconnue donne une page introuvable', async () => {
  await expect(PageSalle(params('cuisine'))).rejects.toThrow('NEXT_HTTP_ERROR_FALLBACK;404');
  await expect(FicheInvention(params('inconnue'))).rejects.toThrow('NEXT_HTTP_ERROR_FALLBACK;404');
  expect((await titreSalle(params('cuisine'))).title).toContain('introuvable');
  expect((await titreInvention(params('inconnue'))).title).toContain('introuvable');
});
