import { NextApiRequest, NextApiResponse } from "next";
import { ITEM_TYPES, requireMutation, stringParam } from "../../functions/apiAuth";

export default async function DeleteRating(req: NextApiRequest, res: NextApiResponse<any>) {
    const auth = await requireMutation(req, res);
    if (!auth) return;

    const itemid = stringParam(req.query.itemid, 64);
    const type = stringParam(req.query.type, 16);

    if (!itemid || !type || !ITEM_TYPES.has(type)) {
        res.status(400).json({ message: "Invalid rating payload" });
        return;
    }

    const { error } = await auth.supabase
        .from("rating")
        .delete()
        .eq("userid", auth.userId)
        .eq("itemid", itemid)
        .eq("type", type);

    if (error) {
        console.error("DeleteRating failed", error.message);
        res.status(500).json({ message: "Failed to delete rating" });
        return;
    }

    res.status(200).json({ message: "Deleted rating!" });
}
