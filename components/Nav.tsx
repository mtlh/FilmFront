/* eslint-disable @next/next/no-img-element */

import { useSession, useSupabaseClient } from './SupabaseProvider';
import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import router from "next/router";

const NAV_LINKS = [
    { href: "/trending", label: "Trending" },
    { href: "/movies", label: "Movies" },
    { href: "/tvshows", label: "TV Shows" },
    { href: "/people", label: "People" },
];

const USER_LINKS = [
    { href: "/watchlist", label: "Watchlist" },
    { href: "/rating", label: "Rating" },
    { href: "/trivia", label: "Trivia" },
    { href: "/list", label: "Lists" },
];

export default function Nav({isloggedin, username, avatar} : any) {
    const supabase = useSupabaseClient();
    const session = useSession();
    // Public pages may be served from the CDN cache with logged-out server
    // props; if the client session says otherwise, load this user's
    // nickname/avatar so the nav still reflects the signed-in state.
    const [clientUser, setClientUser] = useState<{ username: string; avatar: string } | null>(null);
    const userid = session?.user?.id;
    useEffect(() => {
        if (isloggedin || !userid) return;
        let active = true;
        supabase
            .from('user_nicknames')
            .select('nickname, avatar')
            .eq('userid', userid)
            .maybeSingle()
            .then(({ data }) => {
                if (active) setClientUser({ username: data?.nickname ?? '', avatar: data?.avatar ?? '' });
            });
        return () => { active = false; };
    }, [isloggedin, userid, supabase]);
    const effectiveLoggedin = isloggedin || clientUser !== null;
    const effectiveUsername = clientUser?.username || username;
    const effectiveAvatar = clientUser?.avatar || avatar;
    async function SignOut(){
        await supabase.auth.signOut();
        router.replace(router.asPath);
    }
    async function SignIn(){
        router.push({pathname: '/login', query: { callback: router.asPath}});
    }
    return (
        <header className="w-full bg-zinc-900 z-50 sticky top-0">
        <nav className="navbar max-w-6xl m-auto" aria-label="Main">
            <div className="navbar-start">
                <div className="dropdown dropdown-hover">
                    <label tabIndex={0} className="btn btn-ghost lg:hidden" aria-label="Open menu">
                        <svg xmlns="http://www.w3.org/2000/svg" color="white" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h8m-8 6h16" /></svg>
                    </label>
                    <ul tabIndex={0} className="menu menu-sm dropdown-content px-1 py-4 shadow rounded-box w-52 bg-zinc-900">
                        {NAV_LINKS.map((link) => (
                            <li key={link.href} className="cursor-pointer sm:ml-1 lg:ml-4 m-auto text-left text-white">
                                <Link href={link.href} className="m-auto text-left btn btn-ghost text-white hover:bg-zinc-700 text-lg font-normal no-underline normal-case">{link.label}</Link>
                            </li>
                        ))}
                    </ul>
                </div>
                <Link href="/" aria-label="FilmFront home" className="flex items-center">
                    <Image className="cursor-pointer w-9 h-9 sm:w-auto" src="/movie.png" alt="" width={36} height={36} />
                    <p className="ml-2 lg:ml-4 text-3xl font-bold invisible text-white md:visible"><span className="text-blue-500">Film</span>Front</p>
                </Link>
            </div>
            <div className="navbar-center hidden lg:flex">
                <ul className="menu menu-horizontal px-1">
                    {NAV_LINKS.map((link) => (
                        <li key={link.href} className="cursor-pointer sm:ml-1 lg:ml-4 m-auto text-left text-white">
                            <Link href={link.href} className="m-auto text-left btn btn-ghost text-white hover:bg-zinc-700 text-lg font-normal no-underline normal-case">{link.label}</Link>
                        </li>
                    ))}
                </ul>
            </div>
            <div className="navbar-end">
                {!effectiveLoggedin ? (
                    <button type="button" onClick={()=> SignIn()}
                        className="inline-block rounded-lg bg-green-600 px-4 py-1.5 text-base font-semibold leading-7 text-black shadow-md hover:bg-green-500 hover:text-white hover:scale-110 ease-in-out transition">
                        Sign In
                    </button>
                    ) :
                    <>
                        <div className="dropdown dropdown-hover dropdown-bottom dropdown-end">
                            <Link href="/profile" className="btn btn-ghost mt-2">
                                {effectiveUsername}
                                <span className="pl-3">
                                    <svg color="white" fill="#FFFFFF" height="12px" width="12px" version="1.1" id="Layer_1" xmlns="http://www.w3.org/2000/svg" xmlnsXlink="http://www.w3.org/1999/xlink" viewBox="0 0 330 330" xmlSpace="preserve" aria-hidden="true"><g id="SVGRepo_bgCarrier" strokeWidth="0"></g><g id="SVGRepo_tracerCarrier" strokeLinecap="round" strokeLinejoin="round"></g><g id="SVGRepo_iconCarrier"> <path id="XMLID_225_" d="M325.607,79.393c-5.857-5.857-15.355-5.858-21.213,0.001l-139.39,139.393L25.607,79.393 c-5.857-5.857-15.355-5.858-21.213,0.001c-5.858,5.858-5.858,15.355,0,21.213l150.004,150c2.813,2.813,6.628,4.393,10.606,4.393 s7.794-1.581,10.606-4.394l149.996-150C331.465,94.749,331.465,85.251,325.607,79.393z"></path> </g></svg>
                                </span>
                            </Link>
                            <ul tabIndex={0} className="menu menu-sm dropdown-content px-1 py-4 shadow rounded-box w-52 bg-zinc-900">
                                {USER_LINKS.map((link) => (
                                    <li key={link.href} className="cursor-pointer sm:ml-1 lg:ml-4 m-auto text-left text-white">
                                        <Link href={link.href} className="m-auto text-left btn btn-ghost text-white hover:bg-zinc-700 text-lg font-normal no-underline normal-case">{link.label}</Link>
                                    </li>
                                ))}
                                <li className="cursor-pointer sm:ml-1 lg:ml-4 m-auto text-left text-rose-500">
                                    <button type="button" onClick={() => SignOut()} className="m-auto text-left btn btn-ghost text-rose-500 hover:bg-zinc-700 text-lg font-normal normal-case">Sign Out</button>
                                </li>
                            </ul>
                        </div>
                        <Link href="/profile" aria-label="Your profile" className="pr-1 -mb-1 hover:scale-125">
                            <img src={"/avatar" + effectiveAvatar + ".svg"} alt="" width="50px" height="30px" decoding="async" />
                        </Link>
                    </>
                }
            </div>
        </nav>
        </header>
    );
}
