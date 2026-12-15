/* eslint-disable react/no-unescaped-entities */
/* eslint-disable react-hooks/exhaustive-deps */
/* eslint-disable @next/next/no-img-element */
/* eslint-disable react-hooks/rules-of-hooks */

import { useSession } from '../../components/SupabaseProvider';
import { useRouter } from 'next/router';
import { createSupabaseServerClient } from '../../functions/supabaseClient';
import { createSupabaseServiceRoleClient } from '../../functions/supabaseServiceClient';
import type { Session } from '@supabase/supabase-js';
import { useEffect, useState } from 'react';
import { Reorder } from 'framer-motion';
import { apiGet, apiPost } from '../../functions/api';
import { Item } from '../../components/List_item';
import { ToastContainer, toast } from 'react-toastify';
import Nav from '../../components/Nav';
import { MediaImage } from '../../components/MediaImage';
import { getAvatarName } from '../../functions/getAvatarName';
import { tmdb } from '../../functions/tmdb';

const baseimg = "https://image.tmdb.org/t/p/w500";

export const getServerSideProps = async (ctx: any) => {
    // Create authenticated Supabase Client
    const supabase = createSupabaseServerClient(ctx);
    const type = "multi";

    // Lists are shareable by URL, including to logged-out visitors, but
    // listcontent is owner-only under RLS for PostgREST access. Read the
    // shared row server-side with the service role; editing is still gated
    // owner-only by the SaveList API route and its RLS update policy.
    const serviceClient = createSupabaseServiceRoleClient();

    // The list row, session and trending fallback are independent requests.
    const [{ data: { session } }, { data }, movie] = await Promise.all([
        supabase.auth.getSession(),
        serviceClient
            .from('listcontent')
            .select('userid, created, name, summary, item_imgs, item_names')
            .eq('listid', ctx.query.listid),
        tmdb("trending/movie/week"),
    ]);

    let UserData = await getAvatarName(session, supabase);
    // @ts-ignore
    let username = UserData.username;
    // @ts-ignore
    let avatar = UserData.avatar;

    if (data == null) {
        return {
            redirect: {
              permanent: false,
              destination: "/list"
            }
          }
    } else if (!session) {
        return {
            props: {
                listcontent: data,
                loggedin: false,
                // @ts-ignore
                serveruser: data[0].userid,
                movie: movie,
                mediatype: type,
                listid: ctx.query.listid,
                username,
                avatar
            },
        } 
    } else {
        return {
            props: {
                listcontent: data,
                loggedin: true,
                // @ts-ignore
                serveruser: data[0].userid,
                movie: movie,
                mediatype: type,
                listid: ctx.query.listid,
                username,
                avatar
            },
        } 
    }
}

export default function Lists({listcontent, loggedin, serveruser, movie, mediatype, listid, username, avatar}: any) {
    const router = useRouter();
    const session = useSession();

    let popped = "";
    let itemarr = [];
    let item_img_arr = [];
    let finalitems: any[] = [];
    try{
        itemarr = listcontent[0].item_names.split("$%$");
        item_img_arr = listcontent[0].item_imgs.split("$%$");
        popped = itemarr.pop();
        popped = item_img_arr.pop();
        for (var count in itemarr) {
            finalitems.push([itemarr[count], item_img_arr[count]]);
        }
    } catch{
        listcontent = "";
    }
    const [editbool, setEdit] = useState<Boolean>(false);
    if (serveruser == session?.user.id && editbool == false) {
        setEdit(true);
    }
    const [title, setTitle] = useState(listcontent[0].name);
    const titleChange = (value: any) => {
        setTitle(value);
    }
    const [summary, setSummary] = useState(listcontent[0].summary);
    const SummaryChange = (value: any) => {
        setSummary(value);
    }
    const [items, setItems] = useState(finalitems);

    if (session != undefined && loggedin == false) {
        router.push({
            pathname: '/list',
            query: {},
        })
    }

    const [currentdata, setData] = useState(movie);
    const [query, setQuery] = useState("");

    const [currentinput, setInput] = useState("");
    const InputChange = (value: any) => {
        setInput(value);
    }

    useEffect(() => {
        const fetchData = async () => {
            const result = await apiGet<{ result: any }>("api/getSearchResult", {searchterm: query, type: mediatype});
            if (result?.result) setData(result.result);
        }
        if (query != "") {
            fetchData();
        }
    }, [query]);
    
    const movie_arr: (string | number)[][] = [];
    var counter = 0;
    currentdata.results.forEach((movie: { media_type: string, name: string, title: string; popularity: number; poster_path: string; profile_path: string, job: string; id: number}) => {
        if (movie.media_type == "movie") {
            var imgurl = "";
            if (movie.poster_path == null){
                imgurl = "https://eu.ui-avatars.com/api/?name=" + movie.title;
            } else {
                imgurl = baseimg + movie.poster_path;
            }
            movie_arr.push([movie.title, movie.popularity, imgurl, movie.job, movie.id, counter])
        } else if (movie.media_type == "tv"){
            var imgurl = "";
            if (movie.poster_path == null){
                imgurl = "https://eu.ui-avatars.com/api/?name=" + movie.name;
            } else {
                imgurl = baseimg + movie.poster_path;
            }
            movie_arr.push([movie.name, movie.popularity, imgurl, movie.job, movie.id, counter])
        } else {
            var imgurl = "";
            if (movie.profile_path == null){
                imgurl = "https://eu.ui-avatars.com/api/?name=" + movie.name;
            } else {
                imgurl = baseimg + movie.profile_path;
            }
            movie_arr.push([movie.name, movie.popularity, imgurl, movie.job, movie.id, counter])

        }
        counter+= 1
    });
    
    const [castpage, setCastPage] = useState(1);
    const [castperpage] = useState(8);
    const indexoflast = castpage * castperpage;
    const indexoffirst = indexoflast - castperpage;
    const currentcast = movie_arr.slice(indexoffirst, indexoflast)
    const pageNumbers = [];
    for (let i = 1; i <= Math.ceil(movie_arr.length / castperpage); i++) {
        pageNumbers.push(i);
    }
    const display_movies = currentcast.map((movie) =>
        <div key={movie[5]} className="group cursor-pointer relative inline-block text-center">
            <label htmlFor="my-modal" onClick={()=> addToItems(movie)}>
                <MediaImage src={movie[2].toString()} alt={movie[0].toString()} width={240} height={360} className="rounded-3xl w-60 p-2 h-auto" />
                <div className="absolute bottom-0 flex-col items-center hidden mb-6 group-hover:flex">
                    <span className="z-10 p-3 text-md leading-none rounded-lg text-white whitespace-nowrap bg-linear-to-r from-blue-700 to-red-700 shadow-lg">
                        {movie[0]}
                    </span>
                </div>
            </label>
        </div>
    );

    const save_list = () => toast.success('Saved List', {
        position: "bottom-right",
        autoClose: 2000,
        hideProgressBar: false,
        closeOnClick: true,
        pauseOnHover: true,
        draggable: true,
        progress: undefined,
        theme: "dark",
    });
    const add_list = () => toast.success('Added Item', {
        position: "bottom-right",
        autoClose: 2000,
        hideProgressBar: false,
        closeOnClick: true,
        pauseOnHover: true,
        draggable: true,
        progress: undefined,
        theme: "dark",
    });

    async function addToItems(movie: any) {
        setItems((items: any) => [...items, [movie[0].toString(), movie[2].toString(), movie[4].toString()]]);
        add_list();
    }
    async function SaveItemsToList(items: any[], title: string, summary: string, listid: number) {
        save_list();
        SaveContent(items, title, summary, listid);
    }

    return (
        <>
            <Nav isloggedin={loggedin} username={username} avatar={avatar} />
            <main>
            <div className='grid p-2 sm:grid-cols-1 md:grid-cols-1 mt-6 m-auto justify-center max-w-6xl'>
                {editbool == false &&
                    <>
                        <div className='justify-center m-auto text-center grid p-2 sm:grid-cols-1 md:grid-cols-1'>
                            <p className='p-2 text-center font-semibold text-5xl'>{title}</p>
                            <br />
                            <p className='p-2 text-center font-medium text-sm'>{summary}</p>
                        </div>
                        <Reorder.Group axis="y" values={items} onReorder={setItems} className="grid grid-cols-1">
                            {items.map((item: any) => (
                                <Item item={item} key={item[0]} />
                            ))}
                        </Reorder.Group>
                    </>
                }
                {editbool == true &&
                    <>
                        <div className='justify-center m-auto text-center grid p-2 sm:grid-cols-1 md:grid-cols-1'>
                            <input className='p-2 text-center font-semibold text-5xl text-black' placeholder={listcontent[0].name} value={title} onChange={(e) => titleChange(e.target.value)} />
                            <br />
                            <input className='p-2 text-center font-medium text-sm text-black' placeholder={listcontent[0].summary} value={summary} onChange={(e) => SummaryChange(e.target.value)} />
                        </div>
                        <input type="checkbox" id="my-modal" className="modal-toggle" />
                        <div className="modal">
                            <div className="modal-box m-auto max-w-2xl">
                                <div className="mb-3 justify-center flex text-center m-auto max-w-6xl">
                                    <div className="grid items-stretch w-full mb-4 grid-cols-6">
                                        <input value={currentinput} onChange={(e) => InputChange(e.target.value)} type="search" className="col-span-5 relative flex-auto min-w-0 block w-full px-3 py-1.5 text-lg font-normal text-gray-700 bg-white bg-clip-padding border border-solid border-gray-300 rounded-l-lg transition ease-in-out m-0 focus:text-gray-700 focus:bg-white focus:border-blue-600 focus:outline-none" placeholder="Search Movie/Tv/Person" aria-label="Search" />
                                        <button onClick={()=> setQuery(currentinput)} aria-label="Search" className="inline-block rounded-lg bg-blue-600 px-6 py-2.5 text-xl font-semibold leading-7 text-white shadow-md hover:bg-blue-500 ease-in-out transition" type="button" id="button-addon2">
                                            <svg aria-hidden="true" focusable="false" data-prefix="fas" data-icon="search" className="w-4" role="img" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
                                                <path fill="currentColor" d="M505 442.7L405.3 343c-4.5-4.5-10.6-7-17-7H372c27.6-35.3 44-79.7 44-128C416 93.1 322.9 0 208 0S0 93.1 0 208s93.1 208 208 208c48.3 0 92.7-16.4 128-44v16.3c0 6.4 2.5 12.5 7 17l99.7 99.7c9.4 9.4 24.6 9.4 33.9 0l28.3-28.3c9.4-9.4 9.4-24.6.1-34zM208 336c-70.7 0-128-57.2-128-128 0-70.7 57.2-128 128-128 70.7 0 128 57.2 128 128 0 70.7-57.2 128-128 128z"></path>
                                            </svg>
                                        </button>
                                    </div>
                                </div>
                                <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-4">
                                    {display_movies}
                                </div>
                                <div className="modal-action">
                                    <label htmlFor="my-modal" className="inline-block rounded-lg bg-slate-600 px-4 py-1.5 text-lg font-semibold leading-7 text-white shadow-md hover:bg-slate-500 hover:text-white hover:scale-110 ease-in-out transition">Close</label>
                                </div>
                            </div>
                        </div>
                        <Reorder.Group axis="y" values={items} onReorder={setItems} className="grid grid-cols-1">
                            {items.map((item: any) => (
                                <Item item={item} key={item[0]} />
                            ))}
                        </Reorder.Group>
                        <div className='grid grid-cols-2 m-auto py-4 gap-2'>
                            <label htmlFor="my-modal" className="inline-block rounded-lg bg-blue-600 px-6 py-2.5 text-xl font-semibold leading-7 text-white shadow-md hover:bg-blue-500 hover:scale-110 ease-in-out transition">Add</label>
                            <button onClick={()=> SaveItemsToList(items, title, summary, listid)} 
                                className="inline-block rounded-lg bg-blue-600 px-6 py-2.5 text-xl font-semibold leading-7 text-white shadow-md hover:bg-blue-500 hover:scale-110 ease-in-out transition">
                                Save
                            </button>
                        </div>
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
                }
            </div>
            </main>
        </>
    )
}

async function SaveContent(items: any[], title: string, summary: string, listid: number){
    let itemstr = ""
    let itemimgstr = ""
    for (let count in items){
        itemstr+= items[count][0] + "$%$";
        itemimgstr+= items[count][1] + "$%$";
    }
    const response = await apiPost("api/SaveList", {listid: listid, title: title, summary: summary, items: itemstr, item_imgs: itemimgstr});
}