import { NextApiRequest, NextApiResponse } from "next";
import { isHttpUrl, requireMutation, stringParam } from "../../functions/apiAuth";

const TYPES = /^[a-z]{3,16}$/;

export default async function AddWatchlist(req: NextApiRequest, res: NextApiResponse<any>) {
    const auth = await requireMutation(req, res);
    if (!auth) return;

    const itemid = stringParam(req.query.itemid, 64);
    const itemname = stringParam(req.query.itemname, 200);
    const image = stringParam(req.query.image, 500);
    const type = stringParam(req.query.type, 16);

    if (!itemid || !itemname || !type || !TYPES.test(type) || !image || !isHttpUrl(image)) {
        res.status(400).json({ message: "Invalid watchlist payload" });
        return;
    }

    const added = new Date().toLocaleDateString("en-GB");
    const { error } = await auth.supabase.from("watchlist").insert({
        userid: auth.userId,
        itemid: itemid,
        type: type,
        itemname: itemname,
        image: image,
        added: added,
    });

    if (error) {
        console.error("AddWatchlist failed", error.message);
        res.status(500).json({ message: "Failed to save watchlist item" });
        return;
    }

    res.status(200).json({ message: "Added to watchlist!" });
}
