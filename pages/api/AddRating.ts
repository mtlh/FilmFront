import { NextApiRequest, NextApiResponse } from "next";
import { isHttpUrl, numberParam, requireMutation, stringParam, textParam } from "../../functions/apiAuth";

const TYPES = /^[a-z]{3,16}$/;

export default async function AddRating(req: NextApiRequest, res: NextApiResponse<any>) {
    const auth = await requireMutation(req, res);
    if (!auth) return;

    const itemid = stringParam(req.query.itemid, 64);
    const itemname = stringParam(req.query.itemname, 200);
    const image = stringParam(req.query.image, 500);
    const type = stringParam(req.query.type, 16);
    const rating = numberParam(req.query.rating, 0, 10);
    const comment = textParam(req.query.comment, 2000);

    if (!itemid || !itemname || !type || !TYPES.test(type) || !image || !isHttpUrl(image) || rating === null) {
        res.status(400).json({ message: "Invalid rating payload" });
        return;
    }

    const added = new Date().toLocaleDateString("en-GB");
    const { error } = await auth.supabase.from("rating").upsert({
        userid: auth.userId,
        itemid: itemid,
        type: type,
        itemname: itemname,
        image: image,
        added: added,
        rating: rating.toString(),
        comment: comment,
    });

    if (error) {
        console.error("AddRating failed", error.message);
        res.status(500).json({ message: "Failed to save rating" });
        return;
    }

    res.status(200).json({ message: "Added to ratings!" });
}
