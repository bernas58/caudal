import { rota } from '../lib/rotas';
const icone = (nome: string, lado: number, purpose = 'any') => ({ src: `${rota('/')}icones/${nome}.png`, sizes: `${lado}x${lado}`, type: 'image/png', purpose });
export const GET = () => new Response(JSON.stringify({
  id: rota('/'), start_url: rota('/'), scope: rota('/'), name: 'Caudal', short_name: 'Caudal', lang: 'pt-PT', display: 'standalone',
  description: 'Aprende finanças, economia e gestão, do zero ao avançado.', background_color: '#e4edf0', theme_color: '#e4edf0', categories: ['education', 'finance'],
  icons: [icone('icone-192', 192), icone('icone-512', 512), icone('icone-recorte-512', 512, 'maskable')],
  shortcuts: [['Rever', '/rever'], ['Gerir', '/gerir']].map(([name, c]) => ({ name, url: rota(c!) })),
}), { headers: { 'content-type': 'application/manifest+json' } });
