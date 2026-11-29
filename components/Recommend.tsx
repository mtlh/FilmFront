/* eslint-disable @next/next/no-img-element */
import { useRouter } from "next/router";
import Link from "next/link";
import {compareSecondColumn} from "../functions/SortSecond";
import { useState } from "react";
import { MediaImage } from "./MediaImage";

const baseimg = "https://image.tmdb.org/t/p/w500";

export default function Recommended ({ recommend, type } : any) {

    const router = useRouter();
    const rec_arr: (string | number)[][] = [];
    var counter = 0;
    if (type == "movie") {
        recommend.results.forEach((movie: { title: string; popularity: number; poster_path: string; job: string; id: number, media_type: string}) => {
            var imgurl = "";
            if (movie.poster_path == null){
                imgurl = "https://eu.ui-avatars.com/api/?name=" + movie.title;
            } else {
                imgurl = baseimg + movie.poster_path;
            }
            var hrefrec = "";
            if (movie.media_type == "tv") {
                hrefrec = "/tv/" + movie.id;
            } else {
                hrefrec = "/movie/" + movie.id;
            }
            rec_arr.push([movie.title, movie.popularity, imgurl, movie.job, movie.id, counter, hrefrec])
            counter++;
        });
    } else {
        recommend.results.forEach((movie: { name: string; popularity: number; poster_path: string; job: string; id: number, media_type: string}) => {
            var imgurl = "";
            if (movie.poster_path == null){
                imgurl = "https://eu.ui-avatars.com/api/?name=" + movie.name;
            } else {
                imgurl = baseimg + movie.poster_path;
            }
            var hrefrec = "";
            if (movie.media_type == "tv") {
                hrefrec = "/tv/" + movie.id;
            } else {
                hrefrec = "/movie/" + movie.id;
            }
            rec_arr.push([movie.name, movie.popularity, imgurl, movie.job, movie.id, counter, hrefrec])
            counter++;
        });
    }
    rec_arr.sort(compareSecondColumn);
    rec_arr.length = 6;

    const [movie_loading, setMovieLoading] = useState("test");
    const rec_result = rec_arr.map((movie : any) =>
        <div key={movie[5]} className="group cursor-pointer relative inline-block text-center">
            {movie_loading.toString() == movie[4].toString() ?
                <>
                    <MediaImage src={movie[2].toString()} alt={movie[0].toString()} width={240} height={360} className="rounded-3xl w-60 p-2 h-70 grayscale" />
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
                        <MediaImage src={movie[2].toString()} alt={movie[0].toString()} width={240} height={360} className="rounded-3xl w-60 p-2 h-70" />
                        <div className="absolute bottom-0 flex-col items-center hidden mb-6 group-hover:flex">
                            <span className="z-10 p-3 text-md leading-none rounded-lg text-white whitespace-no-wrap bg-gradient-to-r from-blue-700 to-red-700 shadow-lg">
                                {movie[0]}
                            </span>
                        </div>
                    </Link>
                </>
            }
        </div>
    );
    return (
        <>
            <div className="group cursor-pointer relative p-2 grid grid-cols-1 text-left items-stretch mt-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-3">
                    <div className="grid grid-flow-col">
                        <span className="text-3xl leading-8 font-bold pr-4">Recommended: </span>
                    </div>
                </div>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 xl:grid-cols-6">
                {rec_result}
            </div>
        </>
    )
}