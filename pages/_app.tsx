import '../styles/globals.css';
import 'react-toastify/dist/ReactToastify.css';
import type { AppProps } from 'next/app';

import Head from 'next/head';
import type { Session } from '@supabase/supabase-js';
import { SupabaseProvider } from '../components/SupabaseProvider';


export default function App({Component, pageProps }: AppProps<{ initialSession: Session}>) {
  return (
    <>
      <Head>
          <title>FilmFront</title>
          <meta name="description" content="Discover new movies and TV shows, rate what you've watched, build a watchlist and play trivia. All in one place." />
          <meta name="keywords" content="movies, tvshows, actors, actresses, lists, mymovies, trivia, watchlist, ratings" />
          <meta name="robots" content="index, follow" />
          <meta name="author" content="Matthew Harvey" />
          <meta name="viewport" content="width=device-width, initial-scale=1" />
          <meta property="og:type" content="website" />
          <meta property="og:site_name" content="FilmFront" />
          <meta property="og:title" content="FilmFront" />
          <meta property="og:description" content="Discover new movies and TV shows, rate what you've watched, build a watchlist and play trivia." />
          <meta name="twitter:card" content="summary" />
          <link rel="icon" href="/movie.png" />
          <link rel="apple-touch-icon" href="/movie.png" />
      </Head>
      <SupabaseProvider initialSession={pageProps.initialSession}>
        <div className='bg-black w-full text-white min-h-screen'>
          <Component {...pageProps} />
        </div>
      </SupabaseProvider>
    </>
  )
}
