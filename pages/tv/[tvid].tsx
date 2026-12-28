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
import { Hero } from '../../components/Hero';
import { MediaImage } from '../../components/MediaImage';
import Link from 'next/link';
import { compareSecondColumn } from '../../functions/SortSecond';
import { isDateWithin5Days } from '../../functions/checkDate';
import { tmdb } from '../../functions/tmdb';
import { setPublicCacheHeaders } from '../../functions/publicCache';
import { slimMovieTvProps } from '../../functions/slimTmdb';

const baseimg = "https://image.tmdb.org/t/p/w500";

export const getServerSideProps = async (ctx: any) => {
    const supabase = createSupabaseServerClient(ctx);
    // store_api/itemresponse are server-side caches with no anon/authenticated
    // RLS policies; access them with the service role, not the visitor session.
    const cacheClient = createSupabaseServiceRoleClient();
    const tvid = ctx.query.tvid;

    const [{ data: { session } }, langquery, itemresponse] = await Promise.all([
        supabase.auth.getSession(),
        cacheClient.from('store_api').select().eq("created_at", new Date().toDateString()),
        cacheClient.from('itemresponse').select().eq("id", tvid).eq("type", "tv"),
    ]);

    const [UserData, is_watchlist, is_rating] = await Promise.all([
        getAvatarName(session, supabase),
        supabase.from('watchlist').select().eq("itemid", tvid).eq("userid", session?.user.id.toString()).eq("type", "tv"),
        supabase.from('rating').select().eq("itemid", tvid).eq("userid", session?.user.id.toString()).eq("type", "tv"),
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
    try {already_exists = (langquery.data[0].created_at == new Date().toDateString()); response = langquery.data[0];} catch {already_exists = false;}
    if (already_exists == false) {
        response = await tmdb("configuration/languages", { language: "en-US" }, 86400);
        await cacheClient.from('store_api').upsert({ id: 1, created_at: new Date().toDateString(), content: response}).eq("id", 1)
    }

    let main: any = null;
    let videos: any = null;
    let recommend: any = null;
    let credits: any = null;
    const cached = itemresponse.data?.[0];
    if (itemresponse.data?.toString() != "[]" && cached?.lastupdate && isDateWithin5Days(new Date(cached.lastupdate)))
    {
        main = cached.main; 
        credits = cached.credits; 
        recommend = cached.recommend; 
        videos = cached.videos;
    } 
    else 
    {
        [main, credits, recommend, videos] = await Promise.all([
            tmdb(`tv/${tvid}`),
            tmdb(`tv/${tvid}/credits`),
            tmdb(`tv/${tvid}/recommendations`),
            tmdb(`tv/${tvid}/videos`),
        ]);
        await cacheClient.from('itemresponse').upsert({ id: tvid, type: "tv", main: main, credits: credits, recommend: recommend, videos: videos, lastupdate: new Date()})
    }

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

export default function DisplayTv( { main, credits, recommend, videos, response, isloggedin, username, avatar, watchlist_bool, rating_bool} : any) {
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
            <Hero main={main} response={response} watchlist_bool={watchlist_bool} rating_bool={rating_bool} type={"tv"} />
            <div className="grid p-2 grid-cols-1 max-w-6xl m-auto pb-40">
                <div className="" ref={parent}>
                    <Topcast castcredit={castarr} />
                    <Topcrew crewcredit={crewarr} />
                    <Videos videos={videos} />
                    <Recommended recommend={recommend} type="tv" />
                </div>
                <div>
                    {main.belongs_to_collection != null &&
                        <div key={main.belongs_to_collection} className="group cursor-pointer relative inline-block text-center">
                            <Link href={"/collection/" + main.belongs_to_collection.id}>
                                <MediaImage src={baseimg + main.belongs_to_collection.poster_path.toString()} alt={main.belongs_to_collection.name.toString()} width={500} height={750} className="rounded-3xl p-2" />
                            </Link>
                        </div>
                    }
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