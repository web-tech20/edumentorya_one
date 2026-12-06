import { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'EDUMENTORYA ONE',
    short_name: 'Edumentorya',
    description: 'Votre Mentor IA Académique au Bénin.',
    start_url: '/',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#015F67',
    icons: [
      {
        src: '/assets/logo.svg',
        sizes: 'any',
        type: 'image/svg+xml',
      },
    ],
  };
}
