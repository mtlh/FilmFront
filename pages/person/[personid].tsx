/* eslint-disable react/no-unescaped-entities */
/* eslint-disable @next/next/no-img-element */

import { useAutoAnimate } from "@formkit/auto-animate/react";
import { createSupabaseServerClient } from '../../functions/supabaseClient';
import { GetServerSidePropsContext } from "next";
import router from "next/router";
import { useEffect, useState } from "react";
import Link from "next/link";
import Nav from "../../components/Nav";
import { MediaImage } from "../../components/MediaImage";
import { getAvatarName } from "../../functions/getAvatarName";
import { tmdb } from "../../functions/tmdb";
import { setPublicCacheHeaders } from "../../functions/publicCache";
import { slimPersonProps } from "../../functions/slimTmdb";
import { useWatchlistRating } from "../../components/useWatchlistRating";
import { useSession } from '../../components/SupabaseProvider';
import { apiPost } from '../../functions/api';
import { toast, ToastContainer } from 'react-toastify';

export async function getServerSideProps(ctx: GetServerSidePropsContext) {
    const personid = ctx.query.personid;
    const supabase = createSupabaseServerClient(ctx);

    const [main, credits, { data: { session } }] = await Promise.all([
        tmdb(`person/${personid}`),
        tmdb(`person/${personid}/combined_credits`),
        supabase.auth.getSession(),
    ]);

    const [UserData, is_watchlist, is_rating] = await Promise.all([
        getAvatarName(session, supabase),
        supabase.from('watchlist').select().eq("itemid", main.id).eq("userid", session?.user.id.toString()).eq("type", "person"),
        supabase.from('rating').select().eq("itemid", main.id).eq("userid", session?.user.id.toString()).eq("type", "person"),
    ]);

    // @ts-ignore
    let username = UserData.username;
    // @ts-ignore
    let avatar = UserData.avatar;
    
    let isloggedin = false;
    if (session) {
        isloggedin = true;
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
    return { props: { ...slimPersonProps(main, credits), isloggedin, username, avatar, watchlist_bool, rating_bool} }
}

export default function DisplayPerson( { main, credits, isloggedin, username, avatar, watchlist_bool: initialWatchlist, rating_bool: initialRating} : any) {
    const { watchlist_bool, rating_bool } = useWatchlistRating(main.id, "person", initialWatchlist, initialRating);
    const baseimg = "https://image.tmdb.org/t/p/w500";
    const poster_img = baseimg + main.profile_path;
    const imdblink = "https://www.imdb.com/name/" + main.imdb_id;
    const tag = main.birthday + " / " + main.place_of_birth;

    const [parent] = useAutoAnimate<HTMLDivElement>();
    const [parent2] = useAutoAnimate<HTMLDivElement>();
    const [parent3] = useAutoAnimate<HTMLDivElement>();

    const castarr: (string | number)[][] = [];
    var counter = 0;
    credits.cast.forEach((movie: { name: string; character: string; title: string; popularity: number; poster_path: string; job: string; id: number}) => {
        var imgurl = "";
        if (movie.poster_path == null){
            imgurl = "https://eu.ui-avatars.com/api/?name=" + movie.name;
        } else {
            imgurl = baseimg + movie.poster_path;
        }
        if (movie.title == undefined) {
            castarr.push([movie.name, movie.popularity, imgurl, movie.character, movie.id, counter, "/tv/" + movie.id])
        } else {
            castarr.push([movie.title, movie.popularity, imgurl, movie.character, movie.id, counter, "/movie/" + movie.id])
        }
        counter++;
    });
    castarr.sort(compareSecondColumn);

    const [castpage, setCastPage] = useState(1);
    const [castperpage] = useState(6);
    const indexoflast = castpage * castperpage;
    const indexoffirst = indexoflast - castperpage;
    const currentcast = castarr.slice(indexoffirst, indexoflast)
    const pageNumbers = [];
    for (let i = 1; i <= Math.ceil(castarr.length / castperpage); i++) {
        pageNumbers.push(i);
    }
    const paginate = (number: number) => {
        if (number >= 1 && number <= Math.ceil(castarr.length / castperpage)) {
            setCastPage(number);
        }
    };

    const [movie_loading, setMovieLoading] = useState("test");
    const display_cast = currentcast.map((movie: any) =>
        <div key={movie[5]} className="group cursor-pointer relative inline-block text-center">
            {movie_loading.toString() == movie[4].toString() ?
                <>
                    <MediaImage src={movie[2].toString()} alt={movie[0].toString()} width={240} height={360} className="rounded-3xl w-60 p-2 h-auto grayscale" />
                    <div role="status" className="absolute z-10 left-1/3 right-1/3 top-1/3 bottom-1/3 m-auto">
                        <svg aria-hidden="true" className="inline w-14 h-14 mr-2 text-gray-200 animate-spin dark:text-gray-600 fill-blue-500" viewBox="0 0 100 101" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path d="M100 50.5908C100 78.2051 77.6142 100.591 50 100.591C22.3858 100.591 0 78.2051 0 50.5908C0 22.9766 22.3858 0.59082 50 0.59082C77.6142 0.59082 100 22.9766 100 50.5908ZM9.08144 50.5908C9.08144 73.1895 27.4013 91.5094 50 91.5094C72.5987 91.5094 90.9186 73.1895 90.9186 50.5908C90.9186 27.9921 72.5987 9.67226 50 9.67226C27.4013 9.67226 9.08144 27.9921 9.08144 50.5908Z" fill="currentColor"/>
                            <path d="M93.9676 39.0409C96.393 38.4038 97.8624 35.9116 97.0079 33.5539C95.2932 28.8227 92.871 24.3692 89.8167 20.348C85.8452 15.1192 80.8826 10.7238 75.2124 7.41289C69.5422 4.10194 63.2754 1.94025 56.7698 1.05124C51.7666 0.367541 46.6976 0.446843 41.7345 1.27873C39.2613 1.69328 37.813 4.19778 38.4501 6.62326C39.0873 9.04874 41.5694 10.4717 44.0505 10.1071C47.8511 9.54855 51.7191 9.52689 55.5402 10.0491C60.8642 10.7766 65.9928 12.5457 70.6331 15.2552C75.2735 17.9648 79.3347 21.5619 82.5849 25.841C84.9175 28.9121 86.7997 32.2913 88.1811 35.8758C89.083 38.2158 91.5421 39.6781 93.9676 39.0409Z" fill="currentFill"/>
                        </svg>
                        <span className="sr-only">Loading...</span>
                    </div>
                </>
                :
                <>
                    <Link href={movie[6].toString()} onClick={() => setMovieLoading(movie[4].toString())}>
                        <MediaImage src={movie[2].toString()} alt={movie[0].toString()} width={240} height={360} className="rounded-3xl w-60 p-2 h-auto" />
                        <div className="absolute bottom-0 flex-col items-center hidden mb-6 group-hover:flex">
                            <span className="z-10 p-3 text-md leading-none rounded-lg text-white whitespace-nowrap bg-linear-to-r from-blue-700 to-red-700 shadow-lg">
                                {movie[0]}
                            </span>
                        </div>
                    </Link>
                </>
            }
        </div>
    );

    const crewarr: (string | number)[][] = [];
    var counter = 0;
    credits.crew.forEach((movie: { name: string; character: string; title: string; popularity: number; poster_path: string; job: string; id: number}) => {
        var imgurl = "";
        if (movie.poster_path == null){
            imgurl = "https://eu.ui-avatars.com/api/?name=" + movie.name;
        } else {
            imgurl = baseimg + movie.poster_path;
        }
        if (movie.title == undefined) {
            crewarr.push([movie.name, movie.popularity, imgurl, movie.character, movie.id, counter, "/tv/" + movie.id])
        } else {
            crewarr.push([movie.title, movie.popularity, imgurl, movie.character, movie.id, counter, "/movie/" + movie.id])
        }
        counter++;
    });
    crewarr.sort(compareSecondColumn);

    const [crewpage, setCrewPage] = useState(1);
    const [crewperpage] = useState(6);
    const indexofcrewlast = crewpage * crewperpage;
    const indexofcrewfirst = indexofcrewlast - crewperpage;
    const currentcrew = crewarr.slice(indexofcrewfirst, indexofcrewlast)
    const crewPageNumbers = [];
    for (let i = 1; i <= Math.ceil(crewarr.length / crewperpage); i++) {
        crewPageNumbers.push(i);
    }
    const crewpaginate = (number: number) => {
        if (number >= 1 && number <= Math.ceil(crewarr.length / crewperpage)) {
            setCrewPage(number);
        }
    };
    const display_crew = currentcrew.map((movie: any) =>
        <div key={movie[5]} className="group cursor-pointer relative inline-block text-center">
            {movie_loading.toString() == movie[4].toString() ?
                <>
                    <MediaImage src={movie[2].toString()} alt={movie[0].toString()} width={240} height={360} className="rounded-3xl w-60 p-2 h-auto grayscale" />
                    <div role="status" className="absolute z-10 left-1/3 right-1/3 top-1/3 bottom-1/3 m-auto">
                        <svg aria-hidden="true" className="inline w-14 h-14 mr-2 text-gray-200 animate-spin dark:text-gray-600 fill-blue-500" viewBox="0 0 100 101" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path d="M100 50.5908C100 78.2051 77.6142 100.591 50 100.591C22.3858 100.591 0 78.2051 0 50.5908C0 22.9766 22.3858 0.59082 50 0.59082C77.6142 0.59082 100 22.9766 100 50.5908ZM9.08144 50.5908C9.08144 73.1895 27.4013 91.5094 50 91.5094C72.5987 91.5094 90.9186 73.1895 90.9186 50.5908C90.9186 27.9921 72.5987 9.67226 50 9.67226C27.4013 9.67226 9.08144 27.9921 9.08144 50.5908Z" fill="currentColor"/>
                            <path d="M93.9676 39.0409C96.393 38.4038 97.8624 35.9116 97.0079 33.5539C95.2932 28.8227 92.871 24.3692 89.8167 20.348C85.8452 15.1192 80.8826 10.7238 75.2124 7.41289C69.5422 4.10194 63.2754 1.94025 56.7698 1.05124C51.7666 0.367541 46.6976 0.446843 41.7345 1.27873C39.2613 1.69328 37.813 4.19778 38.4501 6.62326C39.0873 9.04874 41.5694 10.4717 44.0505 10.1071C47.8511 9.54855 51.7191 9.52689 55.5402 10.0491C60.8642 10.7766 65.9928 12.5457 70.6331 15.2552C75.2735 17.9648 79.3347 21.5619 82.5849 25.841C84.9175 28.9121 86.7997 32.2913 88.1811 35.8758C89.083 38.2158 91.5421 39.6781 93.9676 39.0409Z" fill="currentFill"/>
                        </svg>
                        <span className="sr-only">Loading...</span>
                    </div>
                </>
                :
                <>
                    <Link href={movie[6].toString()} onClick={() => setMovieLoading(movie[4].toString())}>
                        <MediaImage src={movie[2].toString()} alt={movie[0].toString()} width={240} height={360} className="rounded-3xl w-60 p-2 h-auto" />
                        <div className="absolute bottom-0 flex-col items-center hidden mb-6 group-hover:flex">
                            <span className="z-10 p-3 text-md leading-none rounded-lg text-white whitespace-nowrap bg-linear-to-r from-blue-700 to-red-700 shadow-lg">
                                {movie[0]}
                            </span>
                        </div>
                    </Link>
                </>
            }
        </div>
    );

    let sentence_split = main.biography.split('.');
    let short_overview = "";
    for (var se in sentence_split ) {
        if (short_overview.length < 400) {
            short_overview = short_overview + sentence_split[se] + ". "
        }
    }

    const allarr = crewarr.concat(castarr);

    const session = useSession();

    const AddWatchlistToast = () => toast.success('Added to watchlist', {position: "bottom-right",autoClose: 2000,hideProgressBar: false,closeOnClick: true,pauseOnHover: true,draggable: true,progress: undefined,theme: "dark",});
    async function AddWatchlist(userid: string, itemid: any, itemname: any, image: any, type: any) { 
        AddWatchlistToast();
        const getResult = await apiPost("api/AddWatchlist", {itemid: itemid, itemname: itemname, type: type, image: image});
        router.push({
            pathname: router.pathname,
            query: { ...router.query },
        }, undefined, { scroll: false });
    }
    const RemoveWatchlistToast = () => toast.success('Removed from watchlist', {position: "bottom-right",autoClose: 2000,hideProgressBar: false,closeOnClick: true,pauseOnHover: true,draggable: true,progress: undefined,theme: "dark",});
    async function RemoveWatchlist(userid: string, itemid: any, type: any) { 
        RemoveWatchlistToast();
        const getResult = await apiPost("api/RemoveWatchlist", {itemid: itemid, type: type});
        router.push({
            pathname: router.pathname,
            query: { ...router.query },
        }, undefined, { scroll: false });
    }

    const AddRatingToast = () => toast.success('Added rating', {position: "bottom-right",autoClose: 2000,hideProgressBar: false,closeOnClick: true,pauseOnHover: true,draggable: true,progress: undefined,theme: "dark",});
    async function AddRating(userid: string, itemid: any, itemname: any, image: any, type: any, comment: any, rating: any) { 
        AddRatingToast();
        const getResult = await apiPost("api/AddRating", {itemid: itemid, itemname: itemname, type: type, image: image, comment: comment, rating: rating});
        router.push({
            pathname: router.pathname,
            query: { ...router.query },
        }, undefined, { scroll: false });
    }
    const DeleteRatingToast = () => toast.success('Deleted rating', {position: "bottom-right",autoClose: 2000,hideProgressBar: false,closeOnClick: true,pauseOnHover: true,draggable: true,progress: undefined,theme: "dark",});
    async function DeleteRating(userid: string, itemid: any, itemname: any, image: any, type: any, comment: any, rating: any) { 
        DeleteRatingToast();
        setInput("");
        setRatingRange(5);
        const getResult = await apiPost("api/DeleteRating", {itemid: itemid, type: type});
        router.push({
            pathname: router.pathname,
            query: { ...router.query },
        }, undefined, { scroll: false });
    }
    
    const [currentinput, setInput] = useState(rating_bool.comment);
    const InputChange = (value: any) => {
        setInput(value);
    }
    const [ratingRange, setRatingRange] = useState(rating_bool.rating);
    const RatingChange = (value: any) => {
        setRatingRange(value);
    }
    // Sync the inputs when the client-side fetch resolves a rating that a
    // CDN-cached anonymous render did not have.
    useEffect(() => {
        if (rating_bool && rating_bool !== false) {
            setInput(rating_bool.comment ?? "");
            setRatingRange(rating_bool.rating);
        }
    }, [rating_bool]);

    return (
        <>
            <Nav isloggedin={isloggedin} username={username} avatar={avatar} />
            <main>
                <div className="bg-linear-to-br from-blue-400 to-red-500 relative px-6 lg:px-8 backdrop-brightness-50 bg-scroll lg:bg-fixed bg-center bg-cover bg-no-repeat h-screen">
                <div className="grid grid-cols-6 mx-auto max-w-6xl pt-2 pb-32 md:pt-10 sm:pb-40 items-stretch">
                        <MediaImage src={poster_img} alt={main.name?.toString()} width={500} height={750} className="w-auto h-auto invisible md:visible md:rounded-l-3xl md:col-span-2" />
                        <div className="bg-white/75 shadow-md rounded-3xl md:rounded-r-3xl md:rounded-none col-span-6 md:col-span-4 pl-6 p-4">
                            <div className="hidden sm:flex py-4">
                                <div className="relative overflow-hidden rounded-full py-1.5 px-4 text-lg leading-6 ring-1 ring-gray-900/50 hover:ring-gray-900/5">
                                    <span className="text-gray-600">
                                        {tag}
                                    </span>
                                </div>
                            </div>
                            <div className="">
                                <h1 className="text-4xl text-black font-bold tracking-tight sm:text-6xl drop-shadow-xs">
                                    {main.name}
                                </h1>
                                <div className="text-xl leading-8 font-normal mt-6 text-black">
                                    Known for {main.known_for_department}
                                </div>
                                <p className="mt-6 text-lg leading-8 text-black hidden md:flex">
                                    {short_overview}
                                </p>
                                <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-4 m-auto">
                                    <a
                                        href={imdblink}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="text-center inline-block rounded-lg bg-yellow-600 px-4 py-1.5 text-base font-semibold leading-7 text-black shadow-md hover:bg-orange-500 hover:text-white hover:scale-110 ease-in-out transition"
                                    >
                                        IMDb
                                    </a>
                                    {session && 
                                        <>
                                            <input type="checkbox" id="my-modal" className="modal-toggle" />
                                            <div className="modal">
                                                <div className="modal-box m-auto max-w-2xl text-left">
                                                    <p className='pb-4 font-bold text-xl text-black'>Rate '{main.name}'</p>
                                                    <p className='pb-4 font-normal text-md text-black'>Score: {ratingRange}</p>
                                                    <input type="range" min="0" max="10" aria-label="Rating out of 10" className="range range-primary p-4 ring-1 ring-slate-700 mb-4 " step="0.1" value={ratingRange} onChange={(e) => RatingChange(e.target.value)} />
                                                    <p className='pb-4 font-normal text-md text-black'>Your comment:</p>
                                                    <div className="mb-3 text-left m-auto w-full">
                                                        <div className="items-stretch w-full mb-6">
                                                            <textarea value={currentinput} onChange={(e) => InputChange(e.target.value)}
                                                                className="textarea textarea-bordered textarea-md w-full text-black" 
                                                                placeholder="Rating Comment" aria-label="Text" aria-describedby="button-addon2"
                                                             />
                                                        </div>
                                                    </div>
                                                    <div className="modal-action gap-2">
                                                        {session && rating_bool != false ?
                                                            <button
                                                                onClick={() => AddRating(session.user.id, main.id, main.name, poster_img, "person", currentinput, ratingRange)}
                                                                className="inline-block rounded-lg px-4 py-1.5 text-base font-semibold leading-7 bg-green-700 text-white shadow-md hover:scale-110 hover:text-black hover:bg-green-300 ease-in-out transition"
                                                            >
                                                                Update Rating
                                                            </button>
                                                            :
                                                            <button
                                                                onClick={() => AddRating(session.user.id, main.id, main.name, poster_img, "person", currentinput, ratingRange)}
                                                                className="inline-block rounded-lg px-4 py-1.5 text-base font-semibold leading-7 bg-green-700 text-white shadow-md hover:scale-110 hover:text-black hover:bg-green-300 ease-in-out transition"
                                                            >
                                                                Create Rating
                                                            </button>
                                                        }
                                                        {session && rating_bool != false &&
                                                            <button
                                                                onClick={() => DeleteRating(session.user.id, main.id, main.name, poster_img, "person", currentinput, ratingRange)}
                                                                className="inline-block rounded-lg px-4 py-1.5 text-base font-semibold leading-7 bg-red-700 text-white shadow-md hover:scale-110 hover:text-black hover:bg-red-300 ease-in-out transition"
                                                            >
                                                                Delete Existing Rating
                                                            </button>
                                                        }
                                                        <label htmlFor="my-modal" className="inline-block rounded-lg bg-slate-600 px-4 py-1.5 text-lg font-semibold leading-7 text-white shadow-md hover:bg-slate-500 hover:text-white hover:scale-110 ease-in-out transition">Close</label>
                                                    </div>
                                                </div>
                                            </div>
                                        </>
                                    }
                                    {session && watchlist_bool == false &&
                                        <button
                                            onClick={() => AddWatchlist(session.user.id, main.id, main.name, poster_img, "person")}
                                            className="text-center inline-block rounded-lg px-4 py-1.5 text-base font-semibold leading-7 bg-green-700 text-white shadow-md hover:scale-110 hover:text-black hover:bg-green-300 ease-in-out transition"
                                        >
                                            Watchlist+
                                        </button>
                                    }
                                    {session && watchlist_bool == true &&
                                        <button
                                            onClick={() => RemoveWatchlist(session.user.id, main.id, "person")}
                                            className="text-center inline-block rounded-lg px-4 py-1.5 text-base font-semibold leading-7 bg-red-700 text-white shadow-md hover:scale-110 hover:text-black hover:bg-red-300 ease-in-out transition"
                                        >
                                            Watchlist-
                                        </button>
                                    }
                                    {session && rating_bool != false &&
                                        <label htmlFor="my-modal" className="text-center inline-block rounded-lg px-4 py-1.5 text-base font-semibold leading-7 bg-red-700 text-white shadow-md hover:scale-110 hover:text-black hover:bg-red-300 ease-in-out transition">
                                            Rating-
                                        </label>
                                    }
                                    {session && rating_bool == false &&
                                        <label htmlFor="my-modal" className="text-center inline-block rounded-lg px-4 py-1.5 text-base font-semibold leading-7 bg-green-700 text-white shadow-md hover:scale-110 hover:text-black hover:bg-green-300 ease-in-out transition">
                                            Rating+
                                        </label>
                                    }
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            <div className="grid sm:grid-cols-1 md:grid-cols-1 max-w-6xl m-auto mt-6 pb-40">
                <div className="" ref={parent}>
                    <div className="group cursor-pointer relative p-2 grid grid-cols-1 text-left items-stretch mt-6">
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-3">
                            <div className="grid grid-flow-col">
                                {Math.ceil(castarr.length / castperpage) > 0 && 
                                    <span className="text-3xl leading-8 font-bold pr-4">In Cast: </span>
                                }
                                {Math.ceil(castarr.length / castperpage) > 1 && 
                                    <>
                                        <button onClick={() => paginate(castpage-1)} className="inline-block rounded-lg bg-blue-400 px-4 py-1.5 text-base font-semibold leading-7 text-black shadow-md hover:bg-blue-500 hover:text-white hover:scale-110 ease-in-out transition">Prev</button>
                                        <span className="font-normal text-sm m-auto"> {castpage + " / " + Math.ceil(castarr.length / castperpage)} </span>
                                        <button onClick={() => paginate(castpage+1)} className="inline-block rounded-lg bg-blue-400 px-4 py-1.5 text-base font-semibold leading-7 text-black shadow-md hover:bg-blue-500 hover:text-white hover:scale-110 ease-in-out transition">Next</button>
                                    </>
                                }
                            </div>
                        </div>
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 xl:grid-cols-6" ref={parent2}>
                        {display_cast}
                    </div>
                    <div className="group cursor-pointer relative p-2 grid grid-cols-1 text-left items-stretch mt-6">
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-3">
                            <div className="grid grid-flow-col">
                                {Math.ceil(crewarr.length / crewperpage) > 0 && 
                                    <span className="text-3xl leading-8 font-bold pr-4">In Crew: </span>
                                }
                                {Math.ceil(crewarr.length / crewperpage) > 1 && 
                                    <>
                                        <button onClick={() => crewpaginate(crewpage-1)} className="inline-block rounded-lg bg-blue-400 px-4 py-1.5 text-base font-semibold leading-7 text-black shadow-md hover:bg-blue-500 hover:text-white hover:scale-110 ease-in-out transition">Prev</button>
                                        <span className="font-normal text-sm m-auto"> {crewpage + " / " + Math.ceil(crewarr.length / crewperpage)} </span>
                                        <button onClick={() => crewpaginate(crewpage+1)} className="inline-block rounded-lg bg-blue-400 px-4 py-1.5 text-base font-semibold leading-7 text-black shadow-md hover:bg-blue-500 hover:text-white hover:scale-110 ease-in-out transition">Next</button>
                                    </>
                                }
                            </div>
                        </div>
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 xl:grid-cols-6" ref={parent3}>
                        {display_crew}
                    </div>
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
    );
}


function compareSecondColumn(a: any, b: any) {
    if (a[1] === b[1]) {
        return 0;
    }
    else {
        return (b[1] < a[1]) ? -1 : 1;
    }
}