import '../styles/globals.css';
import 'react-toastify/dist/ReactToastify.css';
import type { AppProps } from 'next/app';

import { QueryClient, QueryClientProvider} from '@tanstack/react-query';
import Head from 'next/head';
import { createPagesBrowserClient } from '@supabase/auth-helpers-nextjs';
import { SessionContextProvider, Session } from '@supabase/auth-helpers-react';
import { useState } from 'react';


const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Catalogue data changes slowly; avoid re-fetching on every mount.
      staleTime: 60_000,
      refetchOnWindowFocus: false,
    },
  },
});

export default function App({Component, pageProps }: AppProps<{ initialSession: Session}>) {
  const [supabaseClient] = useState(() => createPagesBrowserClient())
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
          <meta name="twitter:card" content="summary_large_image" />
          <link rel="icon" href="/movie.png" />
          <link rel="apple-touch-icon" href="/movie.png" />
      </Head>
      <SessionContextProvider
        supabaseClient={supabaseClient}
        initialSession={pageProps.initialSession}
      >
        <QueryClientProvider client={queryClient}>
          <div className='bg-black w-full text-white min-h-screen'>
            <Component {...pageProps} />
          </div>
        </QueryClientProvider>
      </SessionContextProvider>
    </>
  )
}
