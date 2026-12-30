/* eslint-disable react-hooks/exhaustive-deps */
/* eslint-disable react/no-unescaped-entities */
/* eslint-disable @next/next/no-img-element */

import dynamic from 'next/dynamic';
import { useAutoAnimate } from '@formkit/auto-animate/react';
import Topcast from "../../components/Topcast";
import Topcrew from "../../components/Topcrew";
import Recommended from "../../components/Recommend";

const Videos = dynamic(
    () => import("../../components/Videos").then((mod) => mod.Videos),
    {
        ssr: false,
        loading: () => <div className="h-72 animate-pulse rounded-xl bg-zinc-800" aria-hidden="true" />,
    }
);
import { createSupabaseServerClient } from '../../functions/supabaseClient';
import { createSupabaseServiceRoleClient } from '../../functions/supabaseServiceClient';
import Nav from '../../components/Nav';
import { getAvatarName } from '../../functions/getAvatarName';
import { ToastContainer } from 'react-toastify';
import { Collection } from '../../components/Collection';
import { Hero } from '../../components/Hero';
import { compareSecondColumn } from '../../functions/SortSecond';
import { baseimg } from '../../functions/baseimg';
import { tmdb } from '../../functions/tmdb';
import { setPublicCacheHeaders } from '../../functions/publicCache';
import { slimMovieTvProps } from '../../functions/slimTmdb';

export const getServerSideProps = async (ctx: any) => {
    const supabase = createSupabaseServerClient(ctx);
    // store_api is a server-side cache with no anon/authenticated RLS
    // policies; access it with the service role, not the visitor session.
    // (The old itemresponse DB cache was removed: it grew without bound —
    // one full TMDB payload row per title ever crawled — past the plan's
    // database-size quota. Detail payloads now rely on the Next.js data
    // cache in tmdb() plus the CDN cache headers below.)
    const cacheClient = createSupabaseServiceRoleClient();
    const movieid = ctx.query.movieid;

    // Session and language table are independent.
    const [{ data: { session } }, langquery] = await Promise.all([
        supabase.auth.getSession(),
        cacheClient.from('store_api').select().eq("created_at", new Date().toDateString()),
    ]);

    const [UserData, is_watchlist, is_rating] = await Promise.all([
        getAvatarName(session, supabase),
        supabase.from('watchlist').select().eq("itemid", movieid).eq("userid", session?.user.id.toString()).eq("type", "movie"),
        supabase.from('rating').select().eq("itemid", movieid).eq("userid", session?.user.id.toString()).eq("type", "movie"),
    ]);

    // @ts-ignore
    let username = UserData.username;
    // @ts-ignore
    let avatar = UserData.avatar;

    let isloggedin = false;
    if (session) {
        isloggedin = true;
    }

    let already_exists = false;
    let response: any = "";
    // @ts-ignore
    try {already_exists = langquery.data[0].created_at == new Date().toDateString(); response = langquery.data[0];} catch {already_exists = false;}
    if (already_exists == false) {
        response = await tmdb("configuration/languages", { language: "en-US" }, 86400);
        await cacheClient.from('store_api').upsert({ id: 1, created_at: new Date().toDateString(), content: response}).eq("id", 1)
    }

    // 5 days matches the freshness window of the removed itemresponse DB
    // cache, but lives in the Next.js data cache instead of Supabase disk.
    const DETAIL_REVALIDATE = 60 * 60 * 24 * 5;
    const [main, credits, recommend, videos] = await Promise.all([
        tmdb(`movie/${movieid}`, {}, DETAIL_REVALIDATE),
        tmdb(`movie/${movieid}/credits`, {}, DETAIL_REVALIDATE),
        tmdb(`movie/${movieid}/recommendations`, {}, DETAIL_REVALIDATE),
        tmdb(`movie/${movieid}/videos`, {}, DETAIL_REVALIDATE),
    ]);

    let watchlist_bool = false;
    // @ts-ignore
    if (is_watchlist.data?.length > 0) {
        watchlist_bool = true;
    }

    let rating_bool: any = false;
    // @ts-ignore
    if (is_rating.data?.length > 0) {rating_bool = is_rating.data[0];};

    setPublicCacheHeaders(ctx, session);
    // Pass data to the page via props
    return { props: { ...slimMovieTvProps(main, credits, recommend, videos, response), isloggedin, username, avatar, watchlist_bool, rating_bool} }
}

export default function DisplayMovie( { main, credits, recommend, videos, response, isloggedin, username, avatar, watchlist_bool, rating_bool} : any) {
    const [parent] = useAutoAnimate<HTMLDivElement>();

    const castarr: (string | number)[][] = [];
    credits.cast.forEach((person: { original_name: string; popularity: number; profile_path: string; character: string; id: number}) => {
        var imgurl = "";
        if (person.profile_path == null){
            imgurl = "https://eu.ui-avatars.com/api/?name=" + person.original_name;
        } else {
            imgurl = baseimg + person.profile_path;
        }
        castarr.push([person.original_name, person.popularity, imgurl, person.character, person.id])
    });
    castarr.sort(compareSecondColumn);

    const crewarr: (string | number)[][] = [];
    const namesarr: (string)[] = [];
    var counter = 0;
    credits.crew.forEach((person: { original_name: string; popularity: number; profile_path: string; job: string; id: number}) => {
        if (namesarr.indexOf(person.original_name) > -1){
            crewarr[namesarr.indexOf(person.original_name)][3] = crewarr[namesarr.indexOf(person.original_name)][3] + " / " + person.job;
        } else {
            var imgurl = "";
            if (person.profile_path == null){
                imgurl = "https://eu.ui-avatars.com/api/?name=" + person.original_name;
            } else {
                imgurl = baseimg + person.profile_path;
            }
            namesarr.push(person.original_name);
            crewarr.push([person.original_name, person.popularity, imgurl, person.job, person.id, counter])
        }
        counter++;
    });
    crewarr.sort(compareSecondColumn);

    return (
        <>
            <Nav isloggedin={isloggedin} username={username} avatar={avatar} />
            <main>
            <Hero main={main} response={response} watchlist_bool={watchlist_bool} rating_bool={rating_bool} type={"movie"} />
            <p className="mt-6 text-lg leading-8 text-white flex md:hidden max-w-xl m-auto p-6">
                {main.overview}
            </p>
            <div className="grid p-2 grid-cols-1 max-w-6xl m-auto pb-40">
                <div className="" ref={parent}>
                    <Topcast castcredit={castarr} />
                    <Topcrew crewcredit={crewarr} />
                    <Videos videos={videos} />
                    <Recommended recommend={recommend} type="movie" />
                    <Collection collection={main.belongs_to_collection}  />
                </div>
            </div>
            </main>
            <ToastContainer
                position="bottom-right"
                autoClose={2000}
                hideProgressBar={false}
                newestOnTop={false}
                closeOnClick
                rtl={false}
                pauseOnFocusLoss
                draggable
                pauseOnHover
                theme="dark"
            />
        </>
    )
}