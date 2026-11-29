import Link from "next/link";
import { useState } from "react";
import { MediaImage } from "./MediaImage";

const ITEM_ROUTES: Record<string, string> = {
    movie: "/movie/",
    tv: "/tv/",
    person: "/person/",
    collection: "/collection/",
};

function safeImageUrl(value: unknown): string | undefined {
    return typeof value === "string" && /^https?:\/\/[^\s"'()\\]+$/i.test(value) ? value : undefined;
}

export function RatingWatchCard ({type, itemdata, height} : any) {
    const [movie_loading, setMovieLoading] = useState("test");
    const image = itemdata ? safeImageUrl(itemdata.image) : undefined;
    const typeKey = itemdata ? String(itemdata.type) : "";
    const hasRoute = Object.prototype.hasOwnProperty.call(ITEM_ROUTES, typeKey);
    const href = hasRoute ? ITEM_ROUTES[typeKey] + encodeURIComponent(String(itemdata.itemid)) : "/";
    const openItem = () => {
        if (!hasRoute) return;
        setMovieLoading(itemdata.itemname);
    };
    return (
        <>
            <div className={"relative flex flex-col p-2 break-words shadow-soft-xl rounded-2xl bg-clip-border min-w-full" + height}>
                <Link href={href} className="relative block h-40 w-full overflow-hidden rounded-xl hover:scale-105 transition"
                    onClick={openItem}>
                    <MediaImage src={image} alt="" fill sizes="(max-width: 768px) 100vw, 33vw" className="object-cover object-center" />
                    <span className="absolute top-0 left-0 w-full h-full bg-gradient-to-tl from-gray-900 to-slate-800 opacity-80"></span>
                    {movie_loading == itemdata.itemname.toString() ?
                        <>
                            <div role="status" className="block z-10 m-auto my-14">
                                <svg aria-hidden="true" className="inline w-14 h-14 mr-2 text-gray-200 animate-spin dark:text-gray-600 fill-blue-500" viewBox="0 0 100 101" fill="none" xmlns="http://www.w3.org/2000/svg">
                                    <path d="M100 50.5908C100 78.2051 77.6142 100.591 50 100.591C22.3858 100.591 0 78.2051 0 50.5908C0 22.9766 22.3858 0.59082 50 0.59082C77.6142 0.59082 100 22.9766 100 50.5908ZM9.08144 50.5908C9.08144 73.1895 27.4013 91.5094 50 91.5094C72.5987 91.5094 90.9186 73.1895 90.9186 50.5908C90.9186 27.9921 72.5987 9.67226 50 9.67226C27.4013 9.67226 9.08144 27.9921 9.08144 50.5908Z" fill="currentColor"/>
                                    <path d="M93.9676 39.0409C96.393 38.4038 97.8624 35.9116 97.0079 33.5539C95.2932 28.8227 92.871 24.3692 89.8167 20.348C85.8452 15.1192 80.8826 10.7238 75.2124 7.41289C69.5422 4.10194 63.2754 1.94025 56.7698 1.05124C51.7666 0.367541 46.6976 0.446843 41.7345 1.27873C39.2613 1.69328 37.813 4.19778 38.4501 6.62326C39.0873 9.04874 41.5694 10.4717 44.0505 10.1071C47.8511 9.54855 51.7191 9.52689 55.5402 10.0491C60.8642 10.7766 65.9928 12.5457 70.6331 15.2552C75.2735 17.9648 79.3347 21.5619 82.5849 25.841C84.9175 28.9121 86.7997 32.2913 88.1811 35.8758C89.083 38.2158 91.5421 39.6781 93.9676 39.0409Z" fill="currentFill"/>
                                </svg>
                                <span className="sr-only">Loading...</span>
                            </div>
                        </>
                        :
                        <>
                            <div className="relative z-10 flex flex-col flex-auto h-full p-4">
                                <p className="pt-2 font-bold text-white">{itemdata.itemname}</p>
                                <p className="pt-2 mb-4 font-base text-white">{itemdata.comment}</p>
                                {type == "rating" && 
                                    <p className="mt-auto mb-0 font-semibold leading-normal text-white group text-sm">
                                        {itemdata.rating}/10
                                    </p>
                                }
                                <p className="mt-auto pb-4 font-semibold leading-normal text-white group text-sm">{itemdata.added}</p>
                            </div>
                        </>
                    }
                </Link>
            </div>
        </>
    );
};
